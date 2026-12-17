# Sakura Citadel assets

The Classic runtime uses the existing GLBs under arena/assets/world at baseline e209ec96. The KIT table in classic-world.mjs lists each path. The revision changes placements and materials. No third-party models, downloads or standalone pack redistribution were added. The workspace has no separate license text for this existing GLB directory. Do not infer CC0 from filenames or from the unrelated packs below.

Reviewed alternatives, unused in this revision

- [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) and [Tower Defense Kit](https://kenney.nl/assets/tower-defense-kit) — CC0.
- [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) — CC0. Existing garden-models.js records the source.
- Local LowPoly Tower Defense Pack license allows use in finished products and restricts standalone redistribution. No trial-pack files copied.
- Wildlife archives, hero meshes and both animation libraries remain unchanged.

Run node tests/citadel-match.cjs from a Playwright workspace with Edge on Windows or Chromium on Linux. Keep the generated photos and JSON outside the source tree when testing. For a touch viewport pass the quoted local URL with ?gpu=0&worldAudit, an output prefix and 844 390.
