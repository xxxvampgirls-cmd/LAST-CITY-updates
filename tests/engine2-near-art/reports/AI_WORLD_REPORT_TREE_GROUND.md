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
