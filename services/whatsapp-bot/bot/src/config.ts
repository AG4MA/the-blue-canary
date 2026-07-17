import { readFileSync } from "node:fs";

export interface GroupDef {
  key: string;
  name: string;
  inviteUrl: string;
  description: string;
}

function loadGroups(path: string): GroupDef[] {
  try {
    const raw = JSON.parse(readFileSync(path, "utf-8"));
    return Array.isArray(raw.groups) ? raw.groups : [];
  } catch {
    console.warn(`[config] no groups file at ${path}, starting with empty group list`);
    return [];
  }
}

export const config = {
  wahaUrl: process.env.WAHA_URL ?? "http://localhost:3000",
  wahaApiKey: process.env.WAHA_API_KEY ?? "",
  webhookHmacKey: process.env.WEBHOOK_HMAC_KEY ?? "",
  wahaSession: process.env.WAHA_SESSION ?? "default",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5",
  mapUrl: process.env.MAP_URL ?? "https://ag4ma.github.io/the-blue-canary/",
  port: Number(process.env.BOT_PORT ?? 8080),
  groups: loadGroups(process.env.GROUPS_FILE ?? "/app/groups.json"),
};
