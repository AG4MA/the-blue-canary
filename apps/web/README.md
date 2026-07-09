# Map web app

No-build static site: plain HTML/CSS/JS + [MapLibre GL JS](https://maplibre.org/) (CDN) +
[OpenFreeMap](https://openfreemap.org/) vector tiles (free, no API key).

Live: **https://ag4ma.github.io/the-blue-canary/** (deployed by
[.github/workflows/deploy-pages.yml](../../.github/workflows/deploy-pages.yml) on every push to `main`).

Features:

- Renders every `data/places/*.geojson` listed in `data/places/index.json`
- Category filter chips with counts (bars/pubs off by default — 188 pins is a lot)
- Popups: description, address, website/Instagram, Google Maps directions, copy-link
- Deep links `?place=<id>` (fly-to + popup) — used by the bot to point at spots
- `?src=<slug>` QR tracking (stored in localStorage, shown in the join modal)
- "Join the community" modal: WhatsApp / Instagram / GitHub links from [`config.js`](config.js) — empty string renders as "coming soon"
- Geolocate button, mobile-first dark UI

## Local dev

```sh
# from the repo root
python -m http.server 8000
# open http://localhost:8000/apps/web/
```

## Things to fill in ([`config.js`](config.js))

- `whatsappInviteUrl` — once the community exists
- `instagramUrl` — once the page exists
