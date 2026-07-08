# WhatsApp bot service

Two containers (Docker Compose):

1. **Gateway** — WAHA or Evolution API (decision pending, see [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md) → Open decisions). Holds the WhatsApp session for a **dedicated number**, exposes REST + webhooks.
2. **Bot** — Node/TypeScript service consuming gateway webhooks. Welcome flow, group routing, LLM-powered FAQ (answers link into the map), event broadcasts, light moderation.

Secrets live in `.env` (gitignored) — see `.env.example` once scaffolded.

⚠️ Unofficial WhatsApp APIs can get numbers banned: dedicated number only, human-like send rates, mostly reactive bot.
