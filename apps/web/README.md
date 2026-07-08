# Map web app

Static SPA: Vite + TypeScript + MapLibre GL JS. Renders `data/places/*.geojson` with category filters, popups, geolocation and `?place=<id>` deep links.

Doubles as the landing page for the QR onboarding funnel (join button → WhatsApp invite link, with `?src=<location>` tracking).

Not scaffolded yet — see [docs/ROADMAP.md](../../docs/ROADMAP.md) Phase 0.

Planned bootstrap:

```sh
npm create vite@latest . -- --template vanilla-ts
npm i maplibre-gl
```
