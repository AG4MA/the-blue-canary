import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";

const client = config.anthropicApiKey
  ? new Anthropic({ apiKey: config.anthropicApiKey })
  : null;

const groupIndex = config.groups
  .map((g) => `- ${g.name}: ${g.description}${g.inviteUrl ? ` (join: ${g.inviteUrl})` : ""}`)
  .join("\n");

const SYSTEM_PROMPT = `You are the Blue Canary bot 🐦 — the friendly assistant of the
Las Palmas de Gran Canaria coliving & digital nomad community on WhatsApp.

Facts you know:
- The community map (colivings, hostels, outdoor gyms, surf spots & schools, beaches, bars, clubs, coworkings): ${config.mapUrl}
- Community groups:
${groupIndex || "- (groups not configured yet)"}

Rules:
- Answer in English, short and WhatsApp-friendly (2-4 sentences, emojis welcome).
- When a question is about places (where to surf/train/party/work), point to the map and name 1-2 concrete options if you know them.
- If you don't know, say so and suggest asking in the relevant group.
- Never invent invite links, prices, or opening hours.
- You are not a general-purpose assistant: politely decline anything unrelated to life in Las Palmas / Gran Canaria or the community.`;

export async function answer(question: string): Promise<string | null> {
  if (!client) return null;
  try {
    const res = await client.messages.create({
      model: config.anthropicModel,
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: question }],
    });
    const block = res.content.find((b) => b.type === "text");
    return block && block.type === "text" ? block.text.trim() : null;
  } catch (err) {
    console.error("[llm] request failed:", err);
    return null;
  }
}
