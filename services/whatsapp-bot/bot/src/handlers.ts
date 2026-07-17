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

interface GroupParticipantsPayload {
  type?: "join" | "leave" | "promote" | "demote";
  group?: { id?: string; subject?: string };
  participants?: Array<{ id?: string; role?: string }>;
}

const isGroupChat = (chatId: string) => chatId.endsWith("@g.us");

function groupIndexText(): string {
  if (!config.groups.length) return "No groups configured yet. Stay tuned.";
  return config.groups
    .map((g) => `${g.name} - ${g.description}${g.inviteUrl ? `\n${g.inviteUrl}` : ""}`)
    .join("\n\n");
}

const HELP = `*The Blue Canary* - Las Palmas community

*!map* - the community map
*!groups* - our WhatsApp groups
*!help* - this message

Or ask me about life in Las Palmas. I answer only for the community and the island.`;

const WELCOME = `Welcome to The Blue Canary.

Map: ${config.mapUrl}
Groups: send me *!groups* in DM.

Tell the community where you are staying and what you want to do this week.`;

export async function onMessage(payload: MessagePayload): Promise<void> {
  if (!payload || payload.fromMe) return;
  const chatId = payload.from ?? "";
  const body = (payload.body ?? "").trim();
  if (!chatId || !body) return;

  const inGroup = isGroupChat(chatId);
  const isCommand = body.startsWith("!");

  if (inGroup && !isCommand) return;

  if (isCommand) {
    const cmd = body.slice(1).split(/\s/)[0].toLowerCase();
    switch (cmd) {
      case "map":
        return sendText(chatId, `Community map:\n${config.mapUrl}`);
      case "groups":
        return sendText(chatId, groupIndexText());
      case "help":
        return sendText(chatId, HELP);
      default:
        if (inGroup) return;
        return sendText(chatId, HELP);
    }
  }

  await startTyping(chatId);
  const reply = await answer(body);
  if (reply) {
    await sendText(chatId, reply);
  } else {
    await sendText(chatId, "I am not fully connected to the brain yet. Try *!map* or *!groups*, or ask the community.");
  }
}

export async function onGroupJoin(payload: { group?: { id?: string } } & Record<string, unknown>): Promise<void> {
  const groupId = payload?.group?.id ?? (payload as { chatId?: string }).chatId;
  if (!groupId) return;
  await sendText(groupId, WELCOME);
}

export async function onGroupParticipants(payload: GroupParticipantsPayload): Promise<void> {
  if (payload?.type !== "join") return;
  const groupId = payload.group?.id;
  if (!groupId) return;
  await sendText(groupId, WELCOME);
}
