#!/usr/bin/env python3
"""Scrape places for The Blue Canary map from OpenStreetMap (Overpass API).

Stdlib only — no dependencies. Writes one GeoJSON FeatureCollection per
category into data/places/, with properties matching
data/schema/places.schema.json. Everything is source=osm, verified=false.

Usage:
    python scraper/overpass.py [--category bar] [--endpoint URL]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

OVERPASS_ENDPOINT = "https://overpass-api.de/api/interpreter"

# Las Palmas de Gran Canaria: Vegueta (S) to La Isleta / El Confital (N)
BBOX = (28.05, -15.48, 28.19, -15.36)  # south, west, north, east

# category -> list of Overpass tag filters (OR-ed together)
CATEGORIES: dict[str, list[str]] = {
    "outdoor_gym": ['["leisure"="fitness_station"]'],
    "bar": ['["amenity"="bar"]'],
    "pub": ['["amenity"="pub"]'],
    "club": ['["amenity"="nightclub"]'],
    "coworking": ['["office"="coworking"]', '["amenity"="coworking_space"]'],
    "beach": ['["natural"="beach"]'],
    "surf_spot": ['["sport"="surfing"]'],
}

# fallback display names for commonly-unnamed OSM features
UNNAMED = {
    "outdoor_gym": "Outdoor gym / calisthenics",
    "surf_spot": "Surf spot",
}

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "data" / "places"


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return text or "unnamed"


def build_query(filters: list[str]) -> str:
    s, w, n, e = BBOX
    parts = []
    for f in filters:
        for kind in ("node", "way", "relation"):
            parts.append(f"{kind}{f}({s},{w},{n},{e});")
    body = "".join(parts)
    return f"[out:json][timeout:90];({body});out center tags;"


def fetch(query: str, endpoint: str) -> dict:
    data = urllib.parse.urlencode({"data": query}).encode()
    req = urllib.request.Request(
        endpoint, data=data, headers={"User-Agent": "the-blue-canary/0.1 (community map scraper)"}
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.load(resp)


def element_coords(el: dict) -> tuple[float, float] | None:
    if "lat" in el and "lon" in el:
        return el["lon"], el["lat"]
    center = el.get("center")
    if center:
        return center["lon"], center["lat"]
    return None


def element_to_feature(el: dict, category: str, seen_ids: set[str]) -> dict | None:
    coords = element_coords(el)
    if coords is None:
        return None
    tags = el.get("tags", {})
    name = tags.get("name") or UNNAMED.get(category)
    if not name:
        return None  # unnamed bar/pub/club: not useful on the map

    slug = f"{slugify(name)}-{el['type'][0]}{el['id']}"
    if slug in seen_ids:
        return None
    seen_ids.add(slug)

    addr_parts = [tags.get("addr:street"), tags.get("addr:housenumber")]
    address = " ".join(p for p in addr_parts if p) or None

    links = {}
    website = tags.get("website") or tags.get("contact:website")
    if website:
        links["website"] = website
    instagram = tags.get("contact:instagram")
    if instagram and instagram.startswith("http"):
        links["instagram"] = instagram

    extra_tags = sorted(
        {
            v
            for k, v in tags.items()
            if k in ("sport", "cuisine", "surface") and v and ";" not in v
        }
    )

    props: dict = {
        "id": slug,
        "name": name,
        "category": category,
        "source": "osm",
        "verified": False,
    }
    if address:
        props["address"] = address
    if links:
        props["links"] = links
    if extra_tags:
        props["tags"] = extra_tags
    if tags.get("description"):
        props["description"] = tags["description"]

    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [round(coords[0], 6), round(coords[1], 6)]},
        "properties": props,
    }


def scrape_category(category: str, filters: list[str], endpoint: str) -> list[dict]:
    raw = fetch(build_query(filters), endpoint)
    seen: set[str] = set()
    features = []
    for el in raw.get("elements", []):
        feat = element_to_feature(el, category, seen)
        if feat:
            features.append(feat)
    features.sort(key=lambda f: f["properties"]["id"])
    return features


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--category", choices=CATEGORIES, help="scrape a single category")
    parser.add_argument("--endpoint", default=OVERPASS_ENDPOINT)
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    targets = {args.category: CATEGORIES[args.category]} if args.category else CATEGORIES

    for i, (category, filters) in enumerate(targets.items()):
        if i:
            time.sleep(2)  # be polite to the public Overpass instance
        print(f"[{category}] querying Overpass ...", flush=True)
        try:
            features = scrape_category(category, filters, args.endpoint)
        except Exception as exc:  # noqa: BLE001 - report and continue with other categories
            print(f"[{category}] FAILED: {exc}", file=sys.stderr)
            continue
        out = OUT_DIR / f"{category}.geojson"
        collection = {
            "type": "FeatureCollection",
            "name": category,
            "features": features,
        }
        out.write_text(json.dumps(collection, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[{category}] {len(features)} places -> {out.relative_to(REPO_ROOT)}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
