# WhatsApp bot service

Two containers (Docker Compose):

1. **Gateway: [WAHA](https://waha.devlike.pro/)** — holds the WhatsApp session for a **dedicated number**, exposes REST + webhooks. Chosen over Evolution API for simpler ops and docs; the bot only talks to it through [`bot/src/waha.ts`](bot/src/waha.ts), so swapping gateway means changing one file.
2. **Bot** — Node/TypeScript service consuming gateway webhooks: welcome message on group join, `!map` / `!groups` / `!help` commands, LLM-powered FAQ in DMs (Claude Haiku, answers link into the map), anti-ban send throttling (≤10 msg/min, ≥4s per chat).

## Run it (on the VPS)

```sh
cp .env.example .env        # fill in WAHA_API_KEY (random string) + ANTHROPIC_API_KEY
# edit groups.json with the real group invite links as you create them
docker compose up -d --build
```

Then pair the WhatsApp number: open the WAHA dashboard via SSH tunnel
(`ssh -L 3000:localhost:3000 <vps>` → http://localhost:3000/dashboard), start the
`default` session and scan the QR **with the dedicated phone**.

Health check: `docker compose exec bot wget -qO- http://localhost:8080/health`

## Local dev (no Docker)

```sh
cd bot && npm install
GROUPS_FILE=../groups.json npm run dev    # bot on :8080, expects WAHA on :3000
npm run typecheck
```

## Bot behavior

- **Groups:** replies only to `!commands`, never to normal chatter (anti-ban + not annoying).
- **DMs:** commands or free-text questions → LLM answer grounded on the map + group index; without `ANTHROPIC_API_KEY` it falls back to command hints.
- **New member in a group:** in-group welcome with map link (no unsolicited DMs — ban risk).

⚠️ Unofficial WhatsApp APIs can get numbers banned: dedicated number only, human-like send rates, mostly reactive bot. Keep group invite links exported so the community survives a ban.
