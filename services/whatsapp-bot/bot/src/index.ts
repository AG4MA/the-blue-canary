import express from "express";
import { config } from "./config.js";
import { onGroupJoin, onMessage } from "./handlers.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, groups: config.groups.length, llm: Boolean(config.anthropicApiKey) });
});

app.post("/webhook", (req, res) => {
  // Ack immediately — WAHA retries on slow responses.
  res.sendStatus(200);

  const { event, payload } = req.body ?? {};
  Promise.resolve()
    .then(() => {
      switch (event) {
        case "message":
          return onMessage(payload);
        case "group.v2.join":
          return onGroupJoin(payload);
        default:
          return undefined;
      }
    })
    .catch((err) => console.error(`[webhook] handler for '${event}' failed:`, err));
});

app.listen(config.port, () => {
  console.log(`🐦 Blue Canary bot listening on :${config.port}`);
  console.log(`   WAHA: ${config.wahaUrl} (session '${config.wahaSession}')`);
  console.log(`   LLM: ${config.anthropicApiKey ? config.anthropicModel : "disabled (no API key)"}`);
  console.log(`   Groups configured: ${config.groups.length}`);
});
