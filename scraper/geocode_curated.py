#!/usr/bin/env python3
"""Geocode the hand-curated coliving/hostel list via Nominatim (OSM).

Reads scraper/curated.json, geocodes each entry (1 req/sec, per Nominatim
usage policy), writes data/places/coliving.geojson and hostel.geojson.
Entries that can't be geocoded are reported so they can be fixed by hand
(add "coordinates": [lon, lat] in curated.json to skip geocoding).
"""

from __future__ import annotations

import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

NOMINATIM = "https://nominatim.openstreetmap.org/search"
REPO_ROOT = Path(__file__).resolve().parent.parent
CURATED = Path(__file__).resolve().parent / "curated.json"
OUT_DIR = REPO_ROOT / "data" / "places"

# Las Palmas sanity box — reject geocoder hits outside the city
BBOX = (28.03, -15.50, 28.20, -15.35)  # south, west, north, east


def geocode(query: str) -> tuple[float, float] | None:
    params = urllib.parse.urlencode(
        {"q": f"{query}, Las Palmas de Gran Canaria", "format": "json", "limit": 3}
    )
    req = urllib.request.Request(
        f"{NOMINATIM}?{params}",
        headers={"User-Agent": "the-blue-canary/0.1 (community map, manual curation)"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        results = json.load(resp)
    for r in results:
        lat, lon = float(r["lat"]), float(r["lon"])
        if BBOX[0] <= lat <= BBOX[2] and BBOX[1] <= lon <= BBOX[3]:
            return lon, lat
    return None


def main() -> int:
    entries = json.loads(CURATED.read_text(encoding="utf-8"))
    by_category: dict[str, list[dict]] = {}
    missing: list[str] = []

    for entry in entries:
        coords = entry.get("coordinates")
        if not coords:
            for query in entry["geocode_queries"]:
                coords = geocode(query)
                time.sleep(1.1)  # Nominatim policy: max 1 req/sec
                if coords:
                    print(f"[ok] {entry['id']}: '{query}' -> {coords}")
                    break
            else:
                print(f"[MISS] {entry['id']}: no geocoder hit, skipped", file=sys.stderr)
                missing.append(entry["id"])
                continue
        props = {k: v for k, v in entry.items() if k not in ("coordinates", "geocode_queries")}
        props.setdefault("source", "manual")
        props.setdefault("verified", False)
        by_category.setdefault(props["category"], []).append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [round(coords[0], 6), round(coords[1], 6)]},
                "properties": props,
            }
        )

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for category, features in by_category.items():
        features.sort(key=lambda f: f["properties"]["id"])
        # curated- prefix: never clobber the OSM-scraped file for the same category
        out = OUT_DIR / f"curated-{category}.geojson"
        out.write_text(
            json.dumps({"type": "FeatureCollection", "name": category, "features": features},
                       ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"[{category}] {len(features)} places -> {out.relative_to(REPO_ROOT)}")

    if missing:
        print(f"\nStill missing coordinates: {', '.join(missing)}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
