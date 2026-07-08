# Scraper

Python scripts that discover places and produce validated GeoJSON for `data/places/`.

Pipeline: source → raw dump (`raw/`, gitignored) → normalize → validate against `data/schema/places.schema.json` → GeoJSON per category.

Sources:

1. **OSM Overpass API** (first target) — outdoor gyms (`leisure=fitness_station`), bars/pubs/clubs (`amenity=bar|pub|nightclub`), beaches, coworkings. Free and legal.
2. **Google Places API** (optional enrichment) — ratings, opening hours; one-shot within free tier.
3. **Manual research** — co-livings and hostels: curated by hand from websites/Instagram, entered directly as GeoJSON with `source: manual`.

Bounding box: Las Palmas de Gran Canaria first; the rest of the island later.
