# AI WORLD BOT · GROVE-E-WORLD
**Scope:** existing single Sakura Garden reference around (1047.493,2279.835) and paired counterpart. Review D 6/10: scattered shrubs and overly uniform individual boulder piles. This is isolated source, not production or an artistic score.

## Implementation
grove-garden-v2.mjs exports buildGardenV2(w,v,originalLayout,baseDecor), returning {layout,decor,groups,focus,mirror,moved,version,changes}. Reuses all 12 existing nature recipes, grouping three adjacent crescent/fan/ribbon/island beds each around four actual anchor formations rather than random dots. Plant radii selected 15–21 (grass), 10–16 (flowers), authored heights kept sufficient for horizontal coverage; visual Y factors 0.54–0.74 for grass and 0.65–0.80 for flowers make low undergrowth mats. New plants clear original paths, bushes, rocks and strategic entities with extra 2 world-unit radius margin. No new model, batch type, asset, or geometry. Donors paired by original mirror and species, no increase in total plant count.

The rock formation has one dominant anchor and subordinate main rocks; existing stock ledges have lower Y factors and their centers are moved toward their original physical anchor, not away. Main locations, original horizontal scale/radius and source angle remain unchanged. Secondary center contraction is bounded by min(70% original radial distance, actual obstacle circle radius minus authored radius*1.04 minus 1). New extent therefore never exceeds its old extent or physical obstacle envelope with conservative render radius factor. No writes to world arrays, gameplay collision or heights. gardenRole, gardenSourceX/Y/R, gardenAnchorX/Y/R, gardenComplex and integratedHeightScale available for audit.

## Verification
node --test grove-garden-v2.test.mjs 2/2 PASS using actual A snapshot strategic data and original assets, reconstructed mirror pairs, approximate baked bank grid. All 12 recipes appear, four complexes exactly three each. 162 paired existing grass/flower records moved; all species counts unchanged. Offline reconstructed layout: 110 rock hierarchies including 90 connected ledges and 2 mirrored dominant anchors. Actual native rendering and exact valley clearance remain root integration gates. Strict actual snapshot verification needed; no FPS, hardware GPU, aesthetic score or production verdict claimed.

No edits outside the exclusive module/test/report. Parent integrates actual ground art and renderer, runs matched screenshots and independent QA.
### F follow-up (agent's local refinement, integrated by Dot)
Native E reverse showed floating foreground boulder and hidden support. F optional refine keeps same 12 beds and all162 decor transforms, 20 principal rocks on exact original anchors; narrows only one horizontal local axis (other1), changes visual sink 6–8 for principal and ≤4 for ledges, 90 supports moved outward relative E only within original and actual obstacle envelope. Root added fixture-backed regression: 3/3 world tests green. Actual F independent QA: 30 companion positions changed from D, 60 retained D source position, all110 art/sink markers safe and actual ground offset matched. No gameplay geometry change. See QA report for exact native counts and art caveat.

[Exact isolated sprint sources and evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/688e6049b0eca096b5e60ec2e55168cc7e2f1dde).


# WORLD BOT — VILLAGE-PRECINCT v1
Status: local isolated planning module ready for native rendering, not published or visually accepted.

- Source: unchanged 181.0 A snapshot of the existing shrine (1090,743), ruins (1230,816 and actual rock center 1322.225,914.642), paired mirrored quadrant. Uses existing terrain/material/vegetation assets.
- A shared small court (1176,864) is selected by legal space and proximity; a bounded deterministic 8-neighbor shortest path links each existing building shoulder to it. It is visual pavement only. No navigation, rock/bush coordinates, strategic geometry or source model changes.
- 31 irregular canonical stone marks in actual offline fixture, with shape/radius, angle, moss and seed/tile variation; mirror by 180° through center at paint. Three sparse worn footpaths/one apron instead of major road paving. Each stone's full conservative radius is checked against strategic paths, cross routes, cover, rock, camps, tower/base/boss and river/bridge margins. Existing visible building/tree assets also rejected in planning.
- Four low foliage complexes (11/12/11/12), 92 relocated mirrored grass/flower instances, exact original species totals and count. Existing route clearances maintained. Original layout and world never mutated.
- Export: planVillagePrecinct(w,v,layout,old) -> {decor,stones,routes,groups,focus,moved,version}; clearVillageGround(w,v,p,r). Stone: {x,y,r,rx,ry,angle,kind,moss,phase,seed,tile}; route: {asset,anchor,threshold,points,width}; group: {x,y,angle,points,anchor}.
- Tests: node --test village-precinct.test.mjs: 4/4 pass including actual baseline snapshot with sampled bank distances, immutable input, species budgets, per-footprint safe mirror checks and fail-closed if anchors/ground missing. Actual engine valley/rendered clearance, ground visibility, performance and artistic approval are native integration gates; no device FPS claim.


[Isolated lab source and independent native QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/62633d78534845413ff6ecdc0b735bee5f899c0d).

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

Native C: 166 extra paired actual clear, F272 exact; compact fixture archived, test 2/2. No geometry changes.


[Exact isolated implementation and native QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/46553179ffbf12eaa00515bbc5a532f6fa83c8a0).


# WORLD BOT — Landmark premium / Sakura garden
Status: isolated planner complete; native engine integration and independent art evaluation pending. F030 remains preserved outside the local paired reference.

## Visual evidence and decision
Inspected actual F overhead, third-person and reverse day screenshots together with user concept 13852.png. Current F plants are closer than D but large rock silhouettes still read as individual boulders on grass humps. User reference emphasizes large dominant outcrops, smaller broken toes, moss/flowers rooted at stone and a layered, coherent garden floor. Repeating F scale changes would be insufficient. This package instead aims at material/geometric composition: stone-root relationships and directional formation, no new meshes.

## Actual F calibrated plan
- Six existing canonical physical rocks, no change to primary position, radius, model, height scale or world arrays. Directional fan arrangement of 36 existing decorative support ledges (18 per half) across the six anchors, all stay within F radius and original 1.04*authored radial envelope. No landmark tree movement or shape change. Unselected F layout objects exactly preserved.
- Three outcrop families: dominant root zone anchors (1070,2260;1190,2320;1268.735,2204.904), quieter shoulder (1193.273,2097.841;1065.333,2137.870) and isolated satellite (837.775,2352.358). Four safe directional links across the first two families. Preserve walkable separation and strategic barriers; these are raster exposed shelves/talus, not physical terrain ramps.
- 113 canonical bounded ground patches, including 34 bedrock plus irregular talus/moss/petal support, mirror by 180°. Terrain art should use distinct high-contrast stratified atlas material at the rock core and fade into earth/moss under plants, clipped internally to full patch radii. Do not extend a blur outside guard radius or draw a new lane. No new texture/material bindings.
- Four layered planting groups, 23/20/19/19 canonical, all 162 F paired marked plants re-seated, unchanged total species and original recipe marker budget; no new donors. Root flower pockets and spreading low understory with connected ground-pigment support. Unselected F decor byte-for-byte identical.

## Interface
`planGroveLandmarkPremium(w,v,F.layout,F.decor)` returns {layout,decor,groups,groundPatches,anchors,focus,mirror,moved,changes,version}. Canonical patch {x,y,r,rx,ry,angle,kind,seed}, kind bedrock/talus/moss/petals; rx and ry never exceed r. Renderer paints mirrored second half. `clearLandmarkFloor(w,v,p,r,plan.anchors)` validates the complete conservative disc against strategic roads/cross, river and visual wet margin, bushes, camps, boss, bases/towers and non-selected rocks. Only the six selected rock envelopes and their mirrors are allowed beneath raster ground. Decorative plant placement uses full original edgeBandClear and extra 2.
Ledge markers: landmarkPremium, landmarkRole='directional-ledge', landmarkSourceX/Y, existing gardenRole/source/anchor/height/narrow/sink unchanged. Plant markers landmarkPremium, landmarkRole='root-flower-pocket' or 'layered-understory', original F integrated recipe marks intact.

## QA evidence
`node --test grove-landmark-premium.test.mjs`: 3/3 on actual F snapshot (including pre-populate asset key sakura). Verified all floor footprint mirrors, original authored radii, source records, unchanged world/layout outside selected companions, exact plant species/count, deterministic outputs and paired strategic clearance. Approximate sampled bank fixture does not substitute for native clearance checks, screenshots, gameplay/full match, CPU/GPU or physical device FPS. No high art score or release claimed.

Native QA confirmed safe 36 ledges and 162 F donors, but G rejected as whole because rocks remain visibly isolated and some foliage less coherent. Preserve F and use a fundamentally different source-geometry method next, not another relocation or pigment variant.


[Archive of rejected G implementation and actual technical evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/3249f32eb8f6d95d5dfae6edcb7f8af558427ff1).


# WORLD BOT — ARCHITECT-RUIN-02 foundation contact
Status: isolated module and tests ready for Dot integration; artist/native acceptance pending. D034 intermediate preserved, no main release.

## Root cause (actual D034)
Real D034 overhead and third-person frames show long square pedestal apparently floating above slope. This is not merely a material problem. The existing renderer sets flat model base at terrain center minus 0.45; existing terrain relief builds a mound beneath authored rock anchors. Reconstructed actual source 128-grid relief using D034 snapshot bank and building anchor (1322.2254839696195,914.641624241664): center 35.01, corners 9.16–17.45, original corner gap 17.1–25.4 world units. 176-grid corroborates ~17–26 units. No authoritative terrain edits required.

## Production candidate
- `conformFoundationData(data,matrix,valley,{bottomY:0,epsilon:1e-6,embed:.65,maxDrop:32})` consumes a clone of the exact selected new model data with existing native matrix. Extends only lower y=0 vertices downward onto real `valley.land(worldX,worldZ)-.65`. Sample underside boundary segments every <=4 world units, propagate maximum remaining deficit to duplicate coincident endpoints if needed to close concave gaps. Recalculate only affected face vertex normals, align winding with authored normals; preserve indices, UVs, colors, all X/Z, roof/upper positions; no new mesh or draw call. Reject over-cap drops and report diagnostic residuals.
- Actual architect-premium GLB test with sampled terrain: 40 bottom vertices, 12 unique locations, 3264 upper vertices unchanged, 25.404 max positive gap -> 0, max extension 26.584, 17 bottom edges / 199 samples max positive gap 0, no rejections.
- `paintRuinFoundationContact(canvas,w,valley,foundationModel,stoneAtlas,terrainAtlas)` after existing courtyard mosaic. Exact one-sided target only, conservative 72-world-unit full-pixel radius, every active pixel must clear strategy paths/cross, wet margin, bushes, bases/towers/camps/boss, nearby other rocks. Only target's authored rock footprint is exempt so ground under building may show contact. Irregular signed-distance feather + noise, asymmetric small chipped stone groups, existing stone/earth/moss albedo patches and localized earthy contact attenuation. No new foliage mesh, texture, material, decorative donor or runtime costs.
- Model basis: exact D034 footprint, half-width from authored r×1.04 or renderRadius, half-depth ratio 3.95/4.45, original angle13. Painter report includes paintedPixels, maxRadius, maxChangedRadius, bounds, shards, patches, extraTextures=0 and extraDraws=0, temporaryBytes, actual terrain profile. Geometry report includes changedVertices, untouchedUpper, uniqueXY, maximum before/after gap, drop, edge diagnostics and individual world samples.

## Verification
`node --test ruin-foundation-contact.test.mjs` 4/4. Includes actual D034 model coordinates and bank fixture mask, immutable synthetic geometry, actual premium GLB with reconstructed 128 grid terrain, explicitly concave edge with exact duplicate seam matching. Native actual valley heights, screenshots at both angles, art review and performance remain separate gates. No visual score or stable device FPS claim.


F alternative: new ruin-pier-contact.mjs paints four disconnected local contacts from exact four model support shapes, center/mirror unchanged. One focused test of actual-coordinate mask; four components at tested thresholds. Native F1831px, radius53.814<=72, no extra draws/textures; 48 bottom verts conformed, 20 edges/108 sampled no positive gap, actual upper/horizontal/UV exact. E rejected visually, F still stilt-like but improved. No propagation.

[Isolated source and native QA archive (no standalone derived GLB)](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/d58820e2777867eb2b840ce2424755d920e3177b).


# WORLD BOT — Architecture Terrain Integration
Pure planner completed for one representative building; native global inventory and visual acceptance remain separate gates. No runtime/main/world mutations.

`architecture-terrain-placement.mjs` exports planTerrainFoundation(v,site,opts), auditTerrainFoundations(v,sites,opts), localToWorld/worldToLocal, pointInFootprint. Inputs exact unpitched Babylon matrix, complete local footprint polygon (or circle/rectangle), known design floorY and optional narrower floor footprint, named existing support polygons/topY. Complete ≤4-world-unit transformed boundary and interior sample distribution, bounded 25k points. Y-only proposal limited by highest sampled floor terrain and minimum clearance, not center/corners alone. Critical tower/citadel/base roots locked by default. Reports all sample terrainY/localGroundY, proposed matrix, gap estimates, per support exposure/redesign, protected visual-only stairs candidate; exterior objects classified separately and remain untouched. Missing footprint/floor/protection fails closed; no authored geometry or strategic changes.

Representative F source site exact 1322.2254839696195,914.641624241664, angle13, sx17.472, sy23.412. Restored F snapshot sampled bank + authored 128 grid reconstruction: 717 complete footprint samples, true summit 37.089 vs center35.014. Original base34.564, bounded datum down6.957 to27.606; min floor clearance .35. Maximum bottom gap 24.921→17.964. Four actual architect F irregular support polygons plus topY=.34: exposed maxima 12.97 / 16.77 / 22.04 / 13.67. Third needs redesign at proposed18 cap; this demonstrates why a flat long skirt or lowering until corners touch is wrong. Root/ARCH notified, exact native valley necessary.

Tests: node --test architecture-terrain-placement.test.mjs 5/5 including actual F fixture, matrix roundtrip, preserved X/Z, interior summit detection, critical and exterior guards, support redesign. No art/device FPS claim.


# WORLD BOT — LIVING NATURE tree ground integration
Isolated source-grounded plan for four exact existing Sakura trees. No production integration or art claim.

Actual F030 compressed layout + quantized nature pack restored. Native code verifies pack asset bounds equal original library metadata (height, horizontal span, center, minY), so the planner reconstructs the same scene transform from F render radius/height or authored layout and matching asset. For any actual native model matrix provided, use that exact matrix. No invented roots: each contact retains index into source positions, local XYZ, transformed world XY/elevation, actual terrainY and gap. Select low root/cane vertices near existing ground (exclude >6 gap or <-5 buried) with sector/spacing diversity. Narrow asymmetric patches follow individual source roots; no round artificial beds/platforms, no fake mirrors.

| Species | Existing tree coordinates | Real root contacts | Nearby existing compatible plants | Approx terrain gap |
|---|---|---:|---:|---|
| Sakura landmark | 1047.4931018714735,2279.8348831050707 | 6 | 8 | -0.78 to 4.27 |
| Maple rich | 1806.7416231989412,710.3850865742131 | 3 | 5 | 1.70 to 3.76 |
| Pine | 1906.3022747541258,722.9377120634128 | 5 | 8 | -0.66 to 4.24 |
| Bamboo | 1160.7014694024738,2323.4606372783905 | 5 | 8 | -3.97 to 4.64 |

Four references are in the existing F paired grove regions but naturally asymmetric tree identities. 19 bounded root strips; litter petals, maple leaves, pine needles, bamboo litter and moss are existing material/atlas paint territory, ENGINE owns. Existing F grass/flower donor indices near actual roots are retained exactly, along with their original recipe markers and paired world placement; no new plants or relocation. Source layout untouched.

`planTreeGroundIntegration(w,v,layout,decor,art)` returns {version,layout,decor,sites,patches,moved:0,failed}; each site {species,key,x,y,radius,angle,seed,matrix,anchor,roots,patches,existingPlants}. Root fields x,y,worldY,terrainY,gap,localX,localY,localZ,sourceIndex,radial,angle,radius,contactRadius. Ground patches {x,y,r,rx,ry,angle,kind,seed,species,sourceIndex}. `clearTreeGround(w,v,p,r,site)` validates full patch radius, excludes all strategy paths/cross, wet, cover, camps/bases/towers/boss and nonselected rocks; only exact underlying existing rock that actually carries selected tree is exempt for raster root pigment. For native painter no additional unvalidated wide halo and no automatic mirrored duplicate.

Tests: node --test tree-ground-integration.test.mjs 2/2. Actual F source positions and immutable source/donor arrays; reconstructed authored 128 grid sampled bank validates all real near-ground contacts. Native terrain exact transform and visual review needed. Contact pigment is not physical root deformation: selected real roots can be approximately 4–5 world units above sloping terrain; if this is visible, a separate narrowly scoped per-instance correction is required, not a shared asset global edit or artificial terrain disk.


## 037 — experimental terrain integration, 29 Dec 07:59 IL
Actual static baseline audit: 104 source definitions, 86 native detected; 68 exterior deliberately excluded, 18 interior sampled (6 ruins,6 shrines,4 gates,2 towers), 16 towers+2 citadels still source only. P0 12 ruins/shrines, P1 four gates, two sampled towers no gap. World exact. Worst ruin pair gap25.404, target (1322.22548,914.64162). G localized native candidate: 1567 tris under original1572, 1489 inherited F nonstone +78 terrain-shaped support tris, actual whole footprint datum down7.017575, floor clearance0.35, max retaining height15.214, sampled target gap25.404→−0.7, 4 verified low contact points, 9 low-floor samples no intrusion threshold; 360 footprint probes. Exact game world/bank/profile/2235 item records, static transforms unchanged except visual target Y; no nav/collision changes. 23 atlas contacts, radius40.73, zero new ground textures/passes. Four actual tree reference source matrices exact: 64 patches/115 litter marks existing atlas; roots corrected 748 Sakura (25 rejected beyond6 cap, max residual6.9048),124 pine gap4.914→.284,50 bamboo4.641→.277,257 maple4.976→0; same source UV/indices/XZ, three extra unique tree render batches, actual performance comparison not valid due different strategic caches. Nine matching real camera scenes recorded, candidate PASS C static, not handset/full game/CI or art score. Visual G grounding better, not 8/10; tree differences subtle, focal shots poorly framed, no rollout. Priority art review files saved in Library: ART-TERRAIN-1810-037-village-day-overhead.jpg, ART-TERRAIN-1810-037-village-day-third.jpg, ART-TERRAIN-1810-037-village-night-third.jpg, ART-TERRAIN-1810-037-tree-sakura.jpg, ART-TERRAIN-1810-037-tree-maple.jpg, ART-TERRAIN-1810-037-tree-pine.jpg, ART-TERRAIN-1810-037-tree-bamboo.jpg. Tree next actual close views that reveal exact trunks/root base, compare same camera with existing D baseline if feasible; strengthen real root/ground coherent plants in separate task, no repeated tiny paint. Dedicated strategic template audit in progress to cover remaining 18; no all map clearance or publication claim. Source [isolated archive](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/6d7511e27f26803f6eac43e75b541d866eb795e1).


2026-12-29 H038/K039: four tree species diagnostic game frames captured. H preserve existing 52 donor plants; K alternate pine visible but root residual10.10485, reject. Exterior K shoulder buries tree crowns. WORLD next jointly solve visual elevation from actual native shoulder, root terrain integration, no changes to gameplay or additional new draw allocation. [QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/b4cf91c1a7ae7c5470ef83b9f24c05c697147523).


ART040 actual native: 7 existing donors and104 material patches, 8/21 contact rejects (4 basalt,4 maple); source offline estimated zero but native scene differs. Reject, use one local lower-footing geometry method + larger irregular naturally connected ground/foliage beds. [QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/02a072fe9be289dd829cc5c9058ce73eb5bbd0c5).


ART041 native 8/8 rock supports fitted, independent sample max0.503, 42 visual grass/flower adds clear. Four maple roots still unresolved; actual black elongated lower rock silhouette and scattered vegetation, +2 draw budget exceeded. Reject combined and switch art method. [QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/e456238df2e6445e352590f6d6a4f137661d7ede).


ART042 replaced giant west courtyard paver mask with 10-world-unit irregular entrance track around maple root: actual painter4218 changed pixels,1044 paved1812 beds, 0 objects moved/added. Same-run source CPU outside/mirror/boundary unchanged; cross-run native coarse palette max outside2/255, strict QA hold. Actual scene remains sparse and route subtle. [QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/263dfa4ad4fff1200ed15f5858d11649cf2b3aed).
