# The Blue Canary 🐦

Community platform for the Las Palmas de Gran Canaria co-living / digital nomad scene.

The island is full of people living in co-livings and hostels, but the knowledge of *where things happen* is scattered. The Blue Canary puts it all in one place and connects the people around it.

## The four pillars

1. **The Map** — every relevant spot in Las Palmas (and eventually the rest of Gran Canaria): outdoor gyms / calisthenics parks, surf schools, bars, pubs, clubs, coworkings, beaches — and above all the **co-livings and hostels** where the community actually lives. Web page (later maybe an app), backed by open GeoJSON data in this repo.
2. **The WhatsApp community** — programmatically managed via a self-hosted open-source WhatsApp gateway + an LLM-powered bot (no Meta Business API fees). One community with topical groups: sport, shared meals, surf, nightlife, events. All in English.
3. **Events** — recurring meetups plus flagship events (first one: **Ferragosto, Aug 15**). QR codes distributed around the city (co-livings, hostels, surf schools) to onboard people.
4. **Instagram** — the public face. Everyone tags the page, the page reposts; link-in-bio drives to the map and the WhatsApp community.

## Repo structure

```
the-blue-canary/
├── docs/                  # Architecture, roadmap, decisions
├── data/
│   ├── schema/            # JSON Schema for place data
│   └── places/            # GeoJSON datasets (one file per category)
├── apps/
│   └── web/               # The map web app
├── services/
│   └── whatsapp-bot/      # WhatsApp gateway + LLM bot
├── scraper/               # Scripts to discover & collect places
└── assets/
    └── qr/                # Generated QR codes for onboarding
```

## Status

Pre-arrival phase: defining architecture and building the base so that everything is (almost) ready on day one in Las Palmas. See [docs/ROADMAP.md](docs/ROADMAP.md).
