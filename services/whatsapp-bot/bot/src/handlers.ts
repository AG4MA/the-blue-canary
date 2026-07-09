import { config } from "./config.js";
import { answer } from "./llm.js";
import { sendText, startTyping } from "./waha.js";

interface MessagePayload {
  id?: string;
  from?: string;
  body?: string;
  fromMe?: boolean;
  participant?: string;
}

const isGroupChat = (chatId: string) => chatId.endsWith("@g.us");

function groupIndexText(): string {
  if (!config.groups.length) return "No groups configured yet — stay tuned! 🐦";
  return config.groups
    .map((g) => `${g.name} — ${g.description}${g.inviteUrl ? `\n   👉 ${g.inviteUrl}` : ""}`)
    .join("\n\n");
}

const HELP = `🐦 *The Blue Canary* — Las Palmas community

*!map* — the community map (gyms, surf, colivings, nightlife…)
*!groups* — our WhatsApp groups
*!help* — this message

Or just ask me anything about life in Las Palmas 🌴`;

const WELCOME = `Welcome to The Blue Canary 🐦🌴

Here's everything you need:
🗺️ The map of Las Palmas (surf, gyms, colivings, nightlife): ${config.mapUrl}
💬 Type *!groups* in a DM to me to see all our groups.

Say hi and tell us where you're staying! 👋`;

export async function onMessage(payload: MessagePayload): Promise<void> {
  if (!payload || payload.fromMe) return;
  const chatId = payload.from ?? "";
  const body = (payload.body ?? "").trim();
  if (!chatId || !body) return;

  const inGroup = isGroupChat(chatId);
  const isCommand = body.startsWith("!");

  // In groups: only react to explicit commands, never to normal chatter.
  if (inGroup && !isCommand) return;

  if (isCommand) {
    const cmd = body.slice(1).split(/\s/)[0].toLowerCase();
    switch (cmd) {
      case "map":
        return sendText(chatId, `🗺️ The community map:\n${config.mapUrl}`);
      case "groups":
        return sendText(chatId, groupIndexText());
      case "help":
        return sendText(chatId, HELP);
      default:
        if (inGroup) return; // unknown command in group: stay silent
        return sendText(chatId, HELP);
    }
  }

  // Direct message, free text → LLM
  await startTyping(chatId);
  const reply = await answer(body);
  if (reply) {
    await sendText(chatId, reply);
  } else {
    await sendText(
      chatId,
      `I'm not fully awake yet 🐦 Try *!map* or *!groups* — or ask a human in the community!`
    );
  }
}

export async function onGroupJoin(payload: { group?: { id?: string } } & Record<string, unknown>): Promise<void> {
  const groupId = payload?.group?.id ?? (payload as { chatId?: string }).chatId;
  if (!groupId) return;
  await sendText(groupId, WELCOME);
}
