# ARCHITECT — ART-ARCH-1811-222 revision + compatible 044 adapter
Read exact owner-authorized GPT art review ART_DIRECTOR_REVIEW.md blob 03ca03fb35271abc2f0555f3b67f5418abda4992; PR222 head a09e073ff36f5eeaffa7cee15db92b08d267626c. Copied only relevant exact generator/build/test/writer and reduced terrain fixture files into this isolated folder, no GitHub write, model export, new lab, Blender/Codex or browser.

## Revised reusable generator (lab only)
Original immutable files preserved. Revised `sakura-architecture-v2.mjs` (SHA256 551aa32d62822d8ad79cd7bf09df76c4be3c064f72e4d7a42213b6a69eb14982), `sakura-architecture-v2-build.mjs` (f39f9628eb7ce4b1468dbae13169e50744f937a8b0ef95cfae1b4db971ef8e14).
- House: side/rear varied solid timber/shoji rhythm, unchanged front door. Actual receding stone foundation courses with edge terrain sampling and worn stair noses.
- Temple: restrained central bracket/lintel hierarchy, reduced bright graphic roof strips, ceramic seams and caps read as construction; same two-tier curved roof. Existing terrain/hero relationship.
- Ruin: deterministic scalar cut intersects actual roof mesh edges/rafter rows instead of dropping entire rectangular cells. Genuine exposed roof thickness, interrupted clay cap/tile tongues with undersides/edges, actual eave-wall or surviving ridge anchored splinter rafters. Directional debris fan of thin clay shards, angular masonry and grounded timber; door/approach clear.
- Existing 512² atlas cell scheme, softer tile/wood/stone contrast and world-unit UV crop; no new texture maps. Same deterministic seed, accepted radius, floor, bays/rows, wall, age, anchors/yaw and door dimensions (hero48, door52).
- Exact PR222 reduced Classic terrain fixture plus original 27 variants: PASS; semantic guards and identical in-memory deterministic GLB generation PASS. Real selected PR fixture counts: house2892→2928, temple6392→6368, ruin3107→2731 (16 clipped roof edges,3 anchored rafters,39 material-specific debris). Source accepted bounds/radius and top height relationship preserved; no actual engine render or art score claim.

**Full PR prototype native replacement explicitly blocked:** existing 044 shrine radius28.503 height79.8, west ruin radius29.619 height43.6208, east ruin radius38.875 height57.2523. Prototype radii house163.887, temple234.294, ruin154.439; actual reduced fixture revised heights141.794,262.517,168.501. Uniform scale needed for the existing footprint makes original door52 only ~6–13 world units vs hero48. No resizing, no moving route/anchors. Build optional `recipe.nativeEnvelope` calls strict fit gate and throws incompatible; house prototype stays lab-only (no compatible house anchor).

## Actual 044 modular adapter
`refine-044-architecture.mjs` final SHA256 7b6115e2306ff5b7af2917940e3cea5d7808b63bbad7c55443f8d7dbeaa0c5f0. Export `refine044Architecture(candidate,source,{kind,site,terrain})`. Candidate is existing successful 044 `createWesternShrine/Ruin` result; source original native shrine, Strong014, or F VertexData. kind shrine/ruin-smart/ruin-architect; site exact {x,z} or {x,y}. Optional terrain callback only reports witnesses, never relocates. If incompatible `ok:false`, retain exact 044 candidate. Root integrates; no runtime edit here.
- Shrine uses existing original 044 upper geometry: subtle aged brass roof trims, structural lintel/cedar hierarchy; no extra vertex or triangle.
- Strong/F ruins use exact existing source cut-cap and rafter/debris triangle ranges, preserve all other source geometry and all foundation/stair triangle attributes. Real existing broken roof cap thickness preserved with attached interrupted clay tongues. Existing smooth/arbitrary loose roof beams replaced by cap-rooted, floor-supported splintered timbers. Existing low debris rebuilt as thin clay shards, angular masonry, low timber based on source component footprints. Two east loose timber source footprints rejected by existing WORLD path/donor guard and omitted, never moved into another route.
- Same exact candidate matrix, floor, strategic metadata, collision/nav, no envelope expansion, no new draw/material/texture. No new hero-scale doorway claims; original 044 doorway/scale remains unchanged.

| Exact 044 target | tris before→after | verts before→after | roof tongues | roof-to-floor rafters | debris | WORLD accepted |
|---|---:|---:|---:|---:|---:|---:|
| shrine1090,743 | 6668→6668 |12997→12997|0|0|0|—|
| ruin-smart1230,816 |1354→1298|2679→2666|9|3|10|13/13|
| ruin-architect1322.22548,914.64162 |1567→1513|3265→3187|9|3|6|9/9|

3/3 offline tests PASS using original source GLBs + recovered exact 044 native terrain witnesses (analytic G fallback only unknown outer fixture cells used by the existing 044 generator; adapter does not change terrain). Exact foundation/stair triangle signature checks, matrix, no AABB extension, no triangle/vertex growth, finite UV, outward nondegenerate normals, semantic floor contacts; WORLD route/donor guard all 22 pieces/rafter feet accepted. Raw report `architecture222` includes sourceId, before/after counts and world AABB, roofBreaks, rafters, debris, floorSupport (west42/east25 rows, role debris-floor, x/z, surfaceY/floorY/terrainY/gap). Floor support gap relative to preserved architectural floor, not terrain. Existing base role witnesses and reports untouched. Root actual triangle sampler and combined native screenshot/QA gate required, not an art/production approval.

Test commands from this folder:
- `node sakura-architecture-v2.test.mjs exact-pr222-fixture` (27 variants)
- `node sakura-architecture-v2-guards.mjs exact-pr222-fixture` (actual selected art seeds)
- `node --test refine-044-architecture.test.mjs` (3 native-scope offline fixtures)
No generated GLBs saved or offered for download. No native browser boot.
