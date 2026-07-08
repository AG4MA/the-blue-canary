# QR codes

Generated QR codes for onboarding, one per physical location/channel so conversions are trackable.

Each QR points to the landing page with a source tag: `https://<domain>/?src=<location-slug>` (e.g. `?src=hostel-x`, `?src=surfschool-y`).

Generation script TBD (Phase 0) — likely a tiny Python script (`qrcode` lib) reading a CSV of location slugs.
