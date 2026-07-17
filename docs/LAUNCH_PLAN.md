# Launch plan

## Product shape

The Blue Canary starts as a web/PWA map plus a WhatsApp community. Native apps and a custom backend are not required for the first public launch.

Current product defaults:

- Language: English.
- City scope: Las Palmas de Gran Canaria.
- Community structure: Announcements, Community Chat, Events first; vertical groups can be added when demand is real.
- Bot posture: reactive, command-friendly, and silent in normal group chatter.
- Data posture: places are versioned in Git and unverified until checked by admins or members.

## What needs a server

No server is needed for the public web/PWA map. GitHub Pages is enough.

A server is needed for the WhatsApp bot because WAHA and the bot must stay online. Recommended minimum:

- Linux VPS, 2 vCPU, 4 GB RAM, 40 GB disk.
- Docker Compose.
- Backups for the WAHA session volume.
- SSH access limited to admins.

Spark is fine for experiments only if it is reachable and stable. Production should use a small VPS.

## What needs APIs

Required for launch:

- No paid map API. The site uses MapLibre and OpenFreeMap.
- No backend API for the map.
- No LLM API unless we want the bot to answer free-text questions.

Optional:

- Anthropic API key for bot answers in DMs.
- A future backend API for event proposals, RSVP persistence, member approval flows and admin review.
- Google Places API only for optional data enrichment, not for core functionality.

## WhatsApp requirements

Before production:

- Dedicated WhatsApp number, not a personal number.
- WhatsApp community created manually.
- Real invite links copied into `services/whatsapp-bot/groups.json` and `apps/web/config.js`.
- `WAHA_API_KEY` and `WEBHOOK_HMAC_KEY` generated as long random secrets.
- QR pairing performed once from the WAHA dashboard.

Operational risk:

- WAHA is an unofficial WhatsApp integration. Numbers can be banned. Keep the bot mostly reactive, avoid bulk sending, and keep community links backed up.

## Launch checklist

- [x] Static map with filters and deep links.
- [x] PWA manifest and service worker.
- [x] Community panel with WhatsApp, Instagram, event and place submission hooks.
- [x] Events JSON copied into GitHub Pages deploy.
- [x] Bot commands and LLM fallback.
- [x] WAHA `group.v2.participants` support for new member welcomes.
- [x] Webhook HMAC verification.
- [x] Send queue with conservative pacing.
- [ ] Real WhatsApp community invite URL.
- [ ] Instagram URL.
- [ ] Dedicated VPS and QR pairing.
- [ ] Admin policy for who can approve events and places.

## Functional decisions needed

These are the only decisions that materially change behavior:

1. Entry model: open invite, or admin approval before members join.
2. First groups: only Announcements/Chat/Events, or add Surf/Sport/Jobs from day one.
3. Events: visible on the web immediately after admin approval, or WhatsApp-only until community has traction.
4. Bot AI: enabled in DMs with cloud LLM, or commands-only until privacy copy is ready.
