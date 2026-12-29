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