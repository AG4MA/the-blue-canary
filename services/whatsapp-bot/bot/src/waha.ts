import { config } from "./config.js";

/**
 * Minimal WAHA REST client. Only what the bot needs — if we ever swap the
 * gateway (e.g. Evolution API), this is the only file that changes.
 */

// Anti-ban throttle: human-like pacing, one send per chat every >=4s,
// max 10 sends per minute globally.
const lastSentPerChat = new Map<string, number>();
let sentTimestamps: number[] = [];

function allowedToSend(chatId: string): boolean {
  const now = Date.now();
  sentTimestamps = sentTimestamps.filter((t) => now - t < 60_000);
  if (sentTimestamps.length >= 10) return false;
  if (now - (lastSentPerChat.get(chatId) ?? 0) < 4_000) return false;
  return true;
}

export async function sendText(chatId: string, text: string): Promise<void> {
  if (!allowedToSend(chatId)) {
    console.warn(`[waha] throttled send to ${chatId}`);
    return;
  }
  lastSentPerChat.set(chatId, Date.now());
  sentTimestamps.push(Date.now());

  const res = await fetch(`${config.wahaUrl}/api/sendText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": config.wahaApiKey,
    },
    body: JSON.stringify({ session: config.wahaSession, chatId, text }),
  });
  if (!res.ok) {
    console.error(`[waha] sendText failed: ${res.status} ${await res.text()}`);
  }
}

export async function startTyping(chatId: string): Promise<void> {
  await fetch(`${config.wahaUrl}/api/startTyping`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Api-Key": config.wahaApiKey },
    body: JSON.stringify({ session: config.wahaSession, chatId }),
  }).catch(() => {});
}
