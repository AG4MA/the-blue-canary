# WhatsApp bot service

Two containers run on the VPS:

1. Gateway: WAHA holds the WhatsApp session for a dedicated number and exposes REST plus webhooks.
2. Bot: Node/TypeScript service consuming gateway webhooks for welcome flows, `!map`, `!groups`, `!help`, and optional LLM-powered DMs.

## Run it on the VPS

```sh
cp .env.example .env
# Fill WAHA_API_KEY, WEBHOOK_HMAC_KEY and optionally ANTHROPIC_API_KEY.
# Edit groups.json with real invite links when the groups exist.
docker compose up -d --build
```

Pair the WhatsApp number through the WAHA dashboard:

```sh
ssh -L 3000:localhost:3000 <vps>
```

Then open `http://localhost:3000/dashboard`, start the `default` session and scan the QR with the dedicated phone.

Health check:

```sh
docker compose exec bot wget -qO- http://localhost:8080/health
```

## Local dev

```sh
cd bot
npm install
GROUPS_FILE=../groups.json npm run dev
npm run typecheck
```

## Bot behavior

- Groups: replies only to `!commands`, never to normal chatter.
- DMs: commands or free-text questions; without `ANTHROPIC_API_KEY`, it falls back to command hints.
- New members: WAHA `group.v2.participants` with `type=join` triggers a group welcome with the map and group index hint.
- Webhook security: set `WEBHOOK_HMAC_KEY`; WAHA signs raw payloads with `X-Webhook-Hmac` using `sha512`, and the bot rejects invalid requests.
- Delivery pacing: sends are serialized with a 4 second per-chat delay and a 10 message/minute global cap.

Unofficial WhatsApp APIs can get numbers banned. Use a dedicated number, keep the bot mostly reactive and keep invite links backed up outside the number.
