# Architecture

Goal: everything self-hosted or free-tier, near-zero running costs, and buildable by one person before arriving in Las Palmas.

```
                        ┌─────────────────────────┐
                        │   Instagram page        │
                        │   (manual + content     │
                        │    from events/map)     │
                        └───────────┬─────────────┘
                                    │ link in bio
                                    ▼
 QR codes ────────────► ┌─────────────────────────┐
 (co-livings, hostels,  │   Landing / Map web app │◄──── data/places/*.geojson
  surf schools, bars)   │   (static, MapLibre)    │      (validated, versioned in Git)
                        └───────────┬─────────────┘
                                    │ invite links
                                    ▼
                        ┌─────────────────────────┐      ┌──────────────────┐
                        │  WhatsApp community     │◄────►│  WA gateway +    │
                        │  (groups: sport, meals, │      │  LLM bot service │
                        │   surf, nightlife, ...) │      │  (self-hosted)   │
                        └─────────────────────────┘      └──────────────────┘
```

## 1. The Map (`apps/web`)

- **Stack:** static SPA — Vite + TypeScript + [MapLibre GL JS](https://maplibre.org/) with OpenStreetMap-based tiles (free). No backend needed for MVP.
- **Data source:** GeoJSON files in `data/places/`, one per category, loaded at runtime. Data lives in Git → every change is reviewed and versioned.
- **Features (MVP):** category filter (co-living, hostel, outdoor gym, surf school, bar, pub, club, coworking, beach), popup with name/links/notes, geolocate-me button, deep links (`?place=...`) so the bot can link directly to a spot.
- **Hosting:** GitHub Pages or Cloudflare Pages (free, zero-ops). A custom domain can be added later.
- **Later:** PWA (offline map for people without data plans), event layer, "verified by the community" badge.

## 2. Places data pipeline (`scraper` + `data/`)

- **Sources, in order of reliability:**
  1. **OpenStreetMap via Overpass API** — free, legal, great coverage for gyms/beaches/bars (`leisure=fitness_station`, `amenity=bar|pub|nightclub`, etc.).
  2. **Google Places API** — optional, free tier is enough for a one-shot enrichment (ratings, opening hours).
  3. **Manual curation** — co-livings and hostels are best collected by hand (their websites, Instagram, and on the ground). This is also the Phase 1 fieldwork.
- **Flow:** scraper scripts (Python) → raw dumps → normalization → GeoJSON validated against `data/schema/places.schema.json` → PR into `data/places/`.
- Every place has `verified: false` until confirmed on the ground.

## 3. WhatsApp community service (`services/whatsapp-bot`)

The requirement: programmatic control of a WhatsApp community (groups, welcome flows, an LLM answering questions) **without** paying for the Meta Business API.

### Gateway options (all open source, all use WhatsApp Web multi-device protocol)

| Option | What it is | Notes |
|---|---|---|
| **[Baileys](https://github.com/WhiskeySockets/Baileys)** | TypeScript library, pure WebSocket, no browser | Lightest, most control, you write everything |
| **[WAHA](https://github.com/devlikeapro/waha)** | HTTP API in Docker (wraps engines incl. a Baileys-based one) | REST + webhooks, language-agnostic, easiest ops |
| **[Evolution API](https://github.com/EvolutionAPI/evolution-api)** | Baileys-based HTTP API, very popular | Rich group management endpoints |
| whatsapp-web.js | Puppeteer-driven WhatsApp Web | Heavier (headless Chrome), avoid |

**Recommendation:** **WAHA or Evolution API in Docker** as the gateway + a separate **bot service (Node/TypeScript)** that consumes webhooks and calls the LLM. Keeping the gateway and the bot separate means the gateway can be swapped without touching bot logic.

### Bot responsibilities

- Welcome new members (DM with map link + group index).
- Route people to topical groups (sport, shared meals, surf, nightlife, events).
- Answer FAQs with LLM ("where can I surf as a beginner?" → answer + deep link into the map).
- Broadcast events; collect RSVPs.
- Light moderation (spam detection, rules reminder).

**LLM:** Claude API (Haiku for routing/FAQ is cheap) or a self-hosted model on the same VPS if costs must be zero. Behind an interface so it's swappable.

### ⚠️ Risk note

Unofficial WhatsApp APIs violate WhatsApp's ToS; numbers can get banned. Mitigations: use a **dedicated number** (not personal), keep send rates human-like, make the bot mostly reactive, and keep group invite links exportable so the community survives a ban. This is the accepted trade-off of the no-Meta-fees constraint.

## 4. Onboarding funnel (`assets/qr`)

QR code → landing page (same static site as the map) → "Join the community" → WhatsApp invite link. One QR **per location/channel** (distinct short URLs, e.g. `?src=surfschool-x`) so we can see which spots actually convert.

## 5. Instagram

Managed manually at first (automation on Instagram gets accounts banned fast — not worth it). The page's job: be taggable. Strategy: story reposts of everyone who tags, event recaps, map screenshots. Link in bio → landing page. Content is fed by events and the map, not the other way around.

## Deployment

- **Map/landing:** GitHub Pages / Cloudflare Pages — free.
- **Gateway + bot:** one small VPS (e.g. Hetzner ~€4/mo) with Docker Compose: `waha` + `bot`. Session state on a volume.
- **Secrets:** `.env` on the VPS only, never in Git.

## Decisions log

- **Gateway: WAHA** (2026-07-09) — simpler ops/docs; the bot talks to it only through `bot/src/waha.ts`, so Evolution API remains a one-file swap if WAHA disappoints.
- **Map: no-build vanilla JS** (2026-07-09) — instead of Vite+TS: zero toolchain, MapLibre from CDN, OpenFreeMap tiles (free, keyless). Revisit only if the app grows real complexity.
- **LLM: Claude Haiku via API** (2026-07-09) — cheap enough for FAQ volume; interface isolated in `bot/src/llm.ts` for a future self-hosted swap.

## Still open

- [ ] Domain name (using https://ag4ma.github.io/the-blue-canary/ meanwhile)
- [ ] WhatsApp "Community" feature vs plain linked groups (Community gives an announcement channel for free)
