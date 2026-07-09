# Roadmap

> ⚠️ **Placeholder** — Alessandro's detailed scaletta will replace/extend this. Structure below reflects what's known so far.

## Phase 0 — Before arrival (now)

The most important phase: **when I land, (almost) everything must be ready.**

- [x] Repo scaffold + architecture
- [x] Map MVP: static site rendering `data/places/*.geojson` with category filters — live at https://ag4ma.github.io/the-blue-canary/
- [x] Seed data: OSM Overpass scrape — 259 places (gyms, bars, pubs, clubs, beaches, surf spots, coworkings)
- [x] Manual list: 10 co-livings + 4 hostels + surf school, desk-researched & geocoded (`verified: false`)
- [x] Gateway decision: **WAHA** (Evolution API as fallback; gateway isolated in `bot/src/waha.ts`)
- [x] Bot MVP: welcome on join + `!map`/`!groups`/`!help` + LLM FAQ (Claude Haiku) + anti-ban throttle — code done, typechecked, needs number + VPS to go live
- [x] Join flow on the map + QR generation script (7 QRs generated with `?src=` tracking)
- [ ] **Dedicated WhatsApp number** (SIM/eSIM — Alessandro)
- [ ] **VPS** (~€4/mo Hetzner) + `docker compose up`, pair the number (Alessandro)
- [ ] **Anthropic API key** in `.env` (Alessandro)
- [ ] Create the real WhatsApp community + groups, paste invite links into `services/whatsapp-bot/groups.json` and `apps/web/config.js`
- [ ] Instagram page created (name, bio, link in bio) — then fill `instagramUrl` in `apps/web/config.js`

## Phase 1 — On the ground: mapping & seeding the community

- [ ] Verify scraped places on the ground (`verified: true` pass)
- [ ] Visit co-livings/hostels, add missing ones, meet the managers
- [ ] Distribute QR codes (co-livings, hostels, surf schools, bars — with per-location tracking)
- [ ] Seed the WhatsApp community: create groups (sport, shared meals, surf, nightlife, events), invite first members personally
- [ ] Instagram: first content, get people tagging

## Phase 2 — Events

- [ ] Run the 2–4 events that are already prepared *(details from Alessandro — TBD)*
- [ ] **Ferragosto event — August 15** *(to be organized; brief from Alessandro — TBD)*
- [ ] Event → content → Instagram → new members loop

## Ongoing

- Keep map data fresh (community submissions?)
- Bot iteration based on what people actually ask
- Track which QR sources convert
