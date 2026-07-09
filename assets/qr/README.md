# QR codes

Generated QR codes for onboarding, one per physical location/channel so conversions are trackable.

Each QR points to the landing page with a source tag: `https://<domain>/?src=<location-slug>` (e.g. `?src=hostel-x`, `?src=surfschool-y`).

Generate with [`generate.py`](generate.py) (needs `pip install "qrcode[pil]"`), which reads
[`locations.csv`](locations.csv) — add a row per new location and re-run:

```sh
python assets/qr/generate.py
```
