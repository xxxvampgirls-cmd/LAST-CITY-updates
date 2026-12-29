# ART-ARCHITECT-PREMIUM-1810-036 — ARCHITECT-RUIN-02
29 Dec 2026, Classic 181.0 native isolated lab. D034 is the owner's approved intermediate only. This package is one architecture/ground pass at the exact existing second Sakura Garden ruined house (1322.2254839696195,914.641624241664); no other world or production changes.

## Actual problem and chosen approach
D's rectangular slab floats over the sloped mound (native observed gap at E footing up to 25.404 world units). ARCHITECT redesigned stone courses, corrected Japanese roof tile UV directions, shaded aged wood/plaster and beam ends, added fragments, retaining the established house and original atlas. WORLD's native visual bottom-only terrain conformance and localized material blending truly removed the gap. E: 1571 tris, 3304 vertices, native 40 bottom verts, +184 active tris vs D in affected views; no extra draws/textures. **Rejected artistically:** it creates a huge dark retaining wall. Do not propagate E. Its two rejected comparison frames are separately labeled.

F changes the method: removes E's entire 110-triangle enclosing stone skirt, creates a thin broken wooden sill and four separate two-layer faceted stone supports (80 stone +28 sill triangles). All 1461 existing E non-stone triangle attributes byte-identical, preserving house, damaged roof and debris; source geometry built from existing original House1 and Temple1_Ruin, no new external assets. Smaller visual footprint is within original model; original physical radius/height/anchor/rotation remain unchanged. 1569 triangles / 3207 vertices, one primitive; original source budget 1572/4572, D1479/4437. Existing fortress shared trim (one texture); no extra rendered mesh, draw or texture. Candidate GLB SHA256 681941905e3ae080166bd035080465a18d7185db51882727d1e7e7d0c78e814e; privately retained, not standalone public redistribution.

## Technical actual native F
Fresh five real game captures matched cross-run archived D camera, zoom, day/night/time, hero location, lighting and 10 rigs. Runtime geometry 1569 triangles; all 6414 UV entries exact raw delta0, invertY=true, no index changes, finite normals; horizontal delta0, upper-Y delta0 including source peak; only bottom course changes. 48 adjusted vertices, 16 unique points, 3159 upper vertices unchanged; native gap21.034→0 positive, max actual vertex gap −0.65, max drop22.931 under32 cap, no rejects. 20 bottom edges sampled at 108 points; positive max gap0. Actual mesh/sample discrepancy0. Terrain-contact paint 1831 pixels, four disconnected pier ground islands, footprint radius53.814≤72, no new texture/pass/mesh; 186660 B transient CPU scratch, 106.2ms software startup bake on cloud test. Not GPU memory or phone FPS. Four affected captures +180 active triangles (two passes), draw/texture counts unchanged; reverse map frame unchanged. Independent QA PASS (exact 2235 items, F272, village166, first ruin, 11 tower roots and authoritative world/bank); five palette cells changed locally, max sampled distance 46.083. No errors; no CI/full regression/new phone benchmark claims. Original other objects/strategic collision/nav retained; original source preserved.

## Visual review
Actual D→F: Japanese roof material is clearer in neutral trim previews; rectangular artificial slab removed and attached terrain supports are real. This is more convincing than E's continuous wall. However the downhill pillars remain visibly tall and angular in game, so **not yet 8/10 or final artistic acceptance**. Request independent GPT review of actual day and night, overhead and third-person as well as neutral comparisons. Do not treat model-only neutral Blender renders as engine frames. No propagation beyond this target or production release while art review is pending. If further work needed, change approach to genuinely natural stepped rock shape/terrain composition, do not reintroduce E's stretched dark slab.

## Files
- ART-ARCHITECT-PREMIUM-1810-036-DF-neutral-front.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-neutral-reverse.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-day-overhead.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-day-third.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-night-overhead.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-night-third.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-mirror-overhead.jpg
- ART-ARCHITECT-PREMIUM-1810-036-report.md
- rejected E archive: ART-ARCHITECT-PREMIUM-1810-036-DE-overhead-REJECTED.jpg, ART-ARCHITECT-PREMIUM-1810-036-DE-third-REJECTED.jpg, ART-ARCHITECT-PREMIUM-1810-036-DE-rejected-report.md.
