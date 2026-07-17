import { config } from "./config.js";

const lastSentPerChat = new Map<string, number>();
let sentTimestamps: number[] = [];
let sendChain = Promise.resolve();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForSendSlot(chatId: string): Promise<void> {
  while (true) {
    const now = Date.now();
    sentTimestamps = sentTimestamps.filter((t) => now - t < 60_000);
    const chatDelay = Math.max(0, 4_000 - (now - (lastSentPerChat.get(chatId) ?? 0)));
    const globalDelay = sentTimestamps.length >= 10 ? Math.max(1_000, 60_000 - (now - sentTimestamps[0])) : 0;
    const delay = Math.max(chatDelay, globalDelay);
    if (!delay) return;
    await sleep(delay);
  }
}

async function wahaFetch(path: string, body: unknown): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    return await fetch(`${config.wahaUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": config.wahaApiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendText(chatId: string, text: string): Promise<void> {
  sendChain = sendChain.then(async () => {
    await waitForSendSlot(chatId);
    lastSentPerChat.set(chatId, Date.now());
    sentTimestamps.push(Date.now());

    const res = await wahaFetch("/api/sendText", {
      session: config.wahaSession,
      chatId,
      text,
    });
    if (!res.ok) {
      console.error(`[waha] sendText failed: ${res.status} ${await res.text()}`);
    }
  });
  return sendChain;
}

export async function startTyping(chatId: string): Promise<void> {
  await wahaFetch("/api/startTyping", {
    session: config.wahaSession,
    chatId,
  }).catch(() => {});
}
