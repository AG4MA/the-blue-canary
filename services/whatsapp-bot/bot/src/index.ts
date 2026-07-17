import express from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { config } from "./config.js";
import { onGroupJoin, onGroupParticipants, onMessage } from "./handlers.js";
import { enqueue, queueDepth } from "./queue.js";

type RequestWithRawBody = express.Request & { rawBody?: Buffer };

const app = express();
app.use(express.json({
  limit: "1mb",
  verify: (req, _res, buf) => {
    (req as RequestWithRawBody).rawBody = Buffer.from(buf);
  },
}));

function verifyWebhook(req: express.Request): boolean {
  if (!config.webhookHmacKey) return true;
  const signature = req.header("x-webhook-hmac");
  const algorithm = req.header("x-webhook-hmac-algorithm") || "sha512";
  const rawBody = (req as RequestWithRawBody).rawBody;
  if (!signature || !rawBody || algorithm.toLowerCase() !== "sha512") return false;

  const expected = createHmac("sha512", config.webhookHmacKey).update(rawBody).digest("hex");
  const received = Buffer.from(signature, "hex");
  const calculated = Buffer.from(expected, "hex");
  return received.length === calculated.length && timingSafeEqual(received, calculated);
}

function eventId(req: express.Request): string {
  const body = req.body ?? {};
  const payload = body.payload ?? {};
  return req.header("x-webhook-request-id")
    || payload.id
    || `${body.event}:${payload.timestamp ?? Date.now()}:${payload.from ?? payload.group?.id ?? "unknown"}`;
}

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    groups: config.groups.length,
    llm: Boolean(config.anthropicApiKey),
    queueDepth: queueDepth(),
    hmac: Boolean(config.webhookHmacKey),
  });
});

app.post("/webhook", (req, res) => {
  if (!verifyWebhook(req)) {
    res.sendStatus(401);
    return;
  }

  const { event, payload } = req.body ?? {};
  const queued = enqueue(eventId(req), async () => {
    switch (event) {
      case "message":
        return onMessage(payload);
      case "group.v2.join":
        return onGroupJoin(payload);
      case "group.v2.participants":
        return onGroupParticipants(payload);
      default:
        return undefined;
    }
  });

  res.status(queued ? 202 : 200).json({ ok: true, queued });
});

app.listen(config.port, () => {
  console.log(`Blue Canary bot listening on :${config.port}`);
  console.log(`   WAHA: ${config.wahaUrl} (session '${config.wahaSession}')`);
  console.log(`   LLM: ${config.anthropicApiKey ? config.anthropicModel : "disabled (no API key)"}`);
  console.log(`   Groups configured: ${config.groups.length}`);
  console.log(`   Webhook HMAC: ${config.webhookHmacKey ? "enabled" : "disabled"}`);
});
