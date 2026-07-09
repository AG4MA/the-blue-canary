#!/usr/bin/env python3
"""Generate onboarding QR codes, one per physical location/channel.

Reads locations.csv (slug,label) and writes qr-<slug>.png (or .svg if
Pillow is unavailable). Each QR points to the map with ?src=<slug> so we
can tell which spots actually bring people in.

Setup:  pip install "qrcode[pil]"
Usage:  python assets/qr/generate.py [--base-url URL]
"""

from __future__ import annotations

import argparse
import csv
from pathlib import Path

import qrcode

DEFAULT_BASE = "https://ag4ma.github.io/the-blue-canary/"
HERE = Path(__file__).resolve().parent


def make_png(url: str, out: Path) -> bool:
    try:
        img = qrcode.make(url, box_size=12, border=3)
        img.save(out.with_suffix(".png"))
        return True
    except ImportError:
        return False


def make_svg(url: str, out: Path) -> None:
    import qrcode.image.svg

    img = qrcode.make(url, image_factory=qrcode.image.svg.SvgPathImage, box_size=12, border=3)
    img.save(out.with_suffix(".svg"))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=DEFAULT_BASE)
    args = parser.parse_args()
    base = args.base_url.rstrip("/") + "/"

    csv_path = HERE / "locations.csv"
    with csv_path.open(encoding="utf-8") as fh:
        rows = [r for r in csv.DictReader(fh) if r.get("slug")]

    for row in rows:
        slug = row["slug"].strip()
        url = f"{base}?src={slug}"
        out = HERE / f"qr-{slug}"
        if make_png(url, out):
            print(f"[png] {out.name}.png -> {url}")
        else:
            make_svg(url, out)
            print(f"[svg] {out.name}.svg -> {url} (install Pillow for PNG)")


if __name__ == "__main__":
    main()
