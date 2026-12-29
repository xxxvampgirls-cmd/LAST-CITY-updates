# ARCHITECT — TURBO western precinct architecture package
Scope: exact west shrine (1090,743), west Strong014 ruin (1230,816), east F/G ruin (1322.2254839696195,914.641624241664). Existing source buildings, source layout XZ, source size/rotation, collisions/nav/gameplay untouched. Only visual foundation, entrance and pigment use existing fortress shared trim; parent owns native integration and acceptance.

## Delivered
- `architect-western-precinct.mjs` standalone static helper, functions `createWesternShrine(v,a,info,source)` and `createWesternRuin(v,a,info,source)`. Source inputs are original native shrine VertexData (already display pigment), Strong014 and F rupture meshes using base original ruin info. No new imports beyond existing lab helpers; no new textures, material, runtime patch or content fetch. SHA256 8d26be1357171f9ef6fc048e891a445fc4f9d1fd0c50459e9b369a4e67187866.
- New masonry creates actual two receding stone strata with physically exposed horizontal ledge/coping, irregular facet widths, natural warmer stone pigment, contact moss, physically scaled existing stone UV. Bottom terrain is generated before UV, not stretched. Existing source F underfloor braces preserved as short timber supports. Stone treads replace simple entry boxes with visible beveled nosings and side cheeks, staying within original source stair extent. Torii existing shoe geometry retained (explicit true support bottom witnesses; top excluded).
- Existing roof/upper positions and UV for ruins, shrine upper geometry from 042 and all source normals except intentional prior torii post-bottom fit, are preserved. Color-only treatment adds restrained warm cedar/vermilion, pale neutral plaster and blue-gray ceramic, matching aged ruin material family. Upper original shrine details remain intact, not a new building.
- Scope and geometry budget fail closed.

## Fixture evidence (actual cached source models + reconstructed G 128-grid terrain)
| Target | Prior lab tris | New tris | Original budget | New verts | Datum downward world units | Max masonry exposed |
|---|---:|---:|---:|---:|---:|---:|
| Shrine | 6651 | 6668 | 6676 | 12997 | 1.1151 | 16.3921 |
| Strong west ruin | 1310 | 1354 | 1572 | 2679 | 1.3590 | 17.3767 |
| F/G east ruin | 1567 | 1567 | 1572 | 3265 | 7.0176 | 16.1908 |
Total +61 tris (<0.64% of these three meshes), no claim of actual full frame or phone FPS. New verts within original source shrine budget and far below old ruin reference budgets. Existing unique geometry batches can use same shared trim.

Actual foundation bottom witness max gap -0.72 world units for all three (68/68/74 sampled edge points), floor min >=0.35, all stairs and true torii shoe bottom support passed. Role witness rows are exposed in report: `foundation.support['masonry-bottom'].witnesses`, `stairs.support['stair-bottom'].witnesses`, shrine `shoeSupport['torii-shoe-bottom'].witnesses`, `floorSupport.witnesses`. Each row explicitly contains role, worldX/worldZ (x/z aliases), terrainY, supportY (surfaceY alias), gap. No global lowest-band shoe-top false positives. Actual runtime will resample native triangle height, not use fixture values.

Four combined offline tests passed: `node --test architect-western-precinct.test.mjs`. Exact source retained-triangle order, position and normal identity for 19,596 shrine corners (only prior 36 post corner Y refs exempt and post normals), 4,467 east ruin corners, 3,786 west ruin corners; ruin upper UV exactly preserved. Tests also cover residual floor/edge contact, winding/nondegenerate geometry, UV bounds, deterministic, single-site scope guard, original matrix unchanged except visual Y datum, and budgets. Test log in `architect-western-precinct.test.log`.

Active architecture development/test ~5 minutes (10:41→10:46 IL; command test 1.36s, no browser boot). The whole package requires native matched gameplay capture, art acceptance, QA and CI; no artistic score or publication claim. If native terrain or source signatures fail closed, preserve the corresponding original candidate; report supported/omitted targets accurately.
