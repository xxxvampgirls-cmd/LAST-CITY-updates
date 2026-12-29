# WORLD BOT — PREMIUM PRECINCT / 032
Status: isolated implementation ready for native integration. Not a release or art approval.

031 C actual overhead/third-person frames show a barely legible string of small rubble, grassy empty center and a separate line of shrub clumps. Preserve original shrine/ruin geometry, strategic clearance and the accepted-for-interim grove F030. The revision builds a larger coherent, worn ceremonial apron and branching path tree, bounded by safe raster footprint radii. Material/painter determines visual outcome.

## Design and contract
- `planVillagePrecinctPremium(w,v,layout,old)` returns `{decor,stones,routes,groups,groundPatches,focus,moved,version}`.
- Exact shrine/ruin anchor thresholds recovered from existing village plan. 3 route objects with `points`, `samples` of overlapping bounded discs and their maximum diameter `width`. 94 canonical patches, radius 10–26 on walk paths and broader irregular connected apron (hub 1176,864, radius at least 27). Ground patch fields `{x,y,r,rx,ry,angle,kind,seed}`, kind walk/court/bed/moss. Outer feather must fit within r; painter mirrors around map center; do not additionally stroke paths at maximum diameter.
- 28 larger irregular stone slabs `{x,y,r,rx,ry,angle,kind,moss,phase,seed,tile}`. Fully inside hard-ground discs; worn stone should remain distinguishable from loose rock clutter. Kind path/court, tile 0–5.
- Six anchored, layered planting pockets with connecting pigment/understory patches, 83 canonical points and their paired mirrors (166 relocated decor), preserving original species totals and count. All original F integrated markers and donors inside/outside F marked as protected remain untouched; no unmarked donor inside 415-unit grove and mirror region eligible. No hard path footprint conflicts. `groups` fields x/y/angle/points/anchor.
- No new models, no additional engine geometry, no global map edit, no gameplay writes; source A/B 031 route topology reused and F030 real snapshot used for calibration.

## QA
`node --test village-precinct-premium.test.mjs`: 2/2 actual F offline fixture tests, safe both-half full bounds, connected radii, unchanged world/source layouts/paired species, F exact record equality, 6 plant pockets. Offline fixture bank approximated from sampled snapshot; native exact geometry, visual quality/readability, GPU/CPU and physical-device FPS remain separate acceptance gates.
