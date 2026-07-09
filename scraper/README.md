# Scraper

Python scripts (stdlib only, no venv needed) that produce the GeoJSON in `data/places/`.

## overpass.py — OSM data

```sh
python scraper/overpass.py                    # all categories
python scraper/overpass.py --category bar     # one category
python scraper/overpass.py --endpoint https://maps.mail.ru/osm/tools/overpass/api/interpreter   # if overpass-api.de is overloaded
```

Queries the Overpass API over the Las Palmas bounding box for: outdoor gyms
(`leisure=fitness_station`), bars, pubs, clubs, coworkings, beaches, surf spots
(`sport=surfing`). Writes one `<category>.geojson` per category. Free and legal.

## geocode_curated.py — hand-curated places

Colivings, hostels and surf schools are desk-researched by hand into
[`curated.json`](curated.json) (name, address, links, description), then geocoded via
Nominatim (1 req/sec). Writes `curated-<category>.geojson` — the `curated-` prefix keeps
them from clobbering OSM files of the same category.

```sh
python scraper/geocode_curated.py
```

Entries with a `"coordinates": [lon, lat]` field skip geocoding; add it by hand when
Nominatim can't find an address.

## After changing data

Regenerate the manifest the map loads (also done automatically by the Pages workflow):

```sh
python -c "import json,pathlib; p=pathlib.Path('data/places'); p.joinpath('index.json').write_text(json.dumps(sorted(f.name for f in p.glob('*.geojson')), indent=2)+'\n')"
```

Everything scraped or curated stays `verified: false` until confirmed on the ground (Phase 1).
