# ART-FOCAL-BRIDGE-1810-015 — central crossing, experiment 1.0

Classic 181.0 / isolated Engine 2.0 Babylon.js WebGL2 lab. Source commit 5aa764d2f29e8bdfca931d4fa44d28140237c9db. No main game changes; no art or release acceptance.

## Evidence
- Off = selected engineering baseline Natural Riverbank 1.1 B; A = terrain-depth water shading only; B = A plus wood deck sharing existing fortress trim, four redesigned stone lanterns, 20 narrowed reed groups and painted approach transitions.
- Actual 5 matched native frames per profile, day 150s, night 390s, motion 151s and third-person day/night; identical camera and lights. Full B match 755.533 simulated seconds (12:35), score 36:26, bases 0:886.875, ten rigged heroes and three bridges passable, settled, zero page/shader errors.
- All 2235 placements identical by coordinate; 2211 full object records unchanged, four lantern and twenty grass visual keys changed only. All 578 decorative clearance checks passed. Exact bank width and strategic arrays, all 32 observed physical mesh vertex/normal/index digests identical; only central deck UV changes. All 3x392 corrected bridge side normals remain outward.
- Static extra water vertex attribute: 63,536 bytes; 517 active central verts, observed normalized depth .0563–.9522. Same shader material/pass; no additional water sampler, no new textures or runtime lights. Existing lantern source 486 vertices/220 triangles -> 388/220; same bounds. Central bridge lab test attaches existing fortress atlas after boot; not production integration.
- Approximate pixel delta in static left water crop from 150 to 151s: off 2.413, A/B 2.628; not a physical flow measure.

| Native matched capture | draw calls off/A/B | triangles off/A/B | textures all | CPU scene render ms off/A/B |
|---|---:|---:|---:|---:|
| Day | 144/144/146 | 132090/132090/131050 | 134 | 6.7/5.7/6.4 |
| Night | 184/184/187 | 145175/145175/143963 | 134 | 6.7/6.1/6.4 |
| Motion | 144/144/146 | 132090/132090/131050 | 134 | 6.2/6.2/5.6 |
| Third day | 239/239/240 | 1045460/1045460/1044006 | 136 | 9.1/8.6/8.4 |
| Third night | 297/297/299 | 1092911/1092911/1091285 | 136 | 9.3/9.2/10.2 |

CPU wall times are from one software-rendered run; GPU timer unsupported, heap varies by collection; no device FPS/memory or balance claim. Preparation and native A/B/capture/match took about 8–9 minutes within this run after implementation; one actual experiment, no rerun. A adds no draws but improvement very small; B improves deck color and lantern silhouette/light window, particularly night, yet remains a flat bridge with sparse rounded bank plants and visibly linear artificial canal. Do not call it completed or scale it to other crossings. The next technical approach must change the visual geometry using short localized, non-colliding bank shelf/rock clusters and a reusable architectural trim/silhouette kit within the exact gameplay width, footprint, nav and collision; existing material field useful as baseline only. Review actual frame evidence; do not simply recolor again. 
