# ENGINE 2.0 — Sakura Garden living canopy (private art experiment)
Date 2026-12-28. Public Classic 181.0 unchanged. The branch is not a release candidate.

## Objective and scope
Low third-person camera reveals separated 80-triangle spheres (24 per
tree) painted in abrupt pink or orange masses. A smoother normal on
unchanged spheres does not solve that shape. Preserve native level layout,
collision, wind, visibility, shadow casting, canopy hiding and all
character/game systems. Do not touch other maps or pets.

Source: the project's actual `assets/world/Trees/Sakura1.glb` and
`Maple1.glb` (native pigment material, 6,558 vertices, 2,376 triangles per
tree; original bounds). Source assets already used by the game; no standalone
source model or copied archive is published.

### Geometry process
Blender 4.3.2: weld coincident positions; identify existing crown and
branches by original pigments; union intersecting crowns with voxel remesh
(.056 units), smooth five iterations, subtle organic folds, fit original
bounds, retain existing trunk/branch geometry at close level. Four discrete
decimated levels with precomputed index buffers and common GPU vertex data.
Crown pigment uses locally averaged original source colors and gentle
height-based variation, not per-face flat coloring.
Original foliage budgets are `classic/foliage-137.bin`.

| Asset | Original triangles L0/L1/L2/L3 | Sculpt L0/L1/L2/L3 | Vertex buffers |
|--|--:|--:|--:|
| Sakura | 2376/1988/1226/570 | 2138/1788/1102/570 | 6558 → 2967 |
| Maple | 2376/1970/1212/608 | 2138/1772/1090/608 | 6558 → 2980 |

All 238 placements (113 Sakura, 125 maple) remain in their actual batches.
Four levels verified finite unit normals, valid indices, nondegenerate
faces, source bounds within 1e-4 and no increased index budget. Existing
thin-instance buffers, shared transparent-canopy geometry, actual LOD and
material retained. Geometry experiment A/B/A on live real renderer tested
valid 172-unit camera arm: 10 rigged heroes, no page errors. Day baseline
730,185 triangles → 713,718 → 730,185. Draws 181.5 and textures 131 exact
all three; pixel restore mean 0.029/255. Sunset sample 723,892 → 686,281
triangles with slight sample variance; MOBA 437,765 → 427,055 same
123 draws, 133 textures, real LOD0. These are renderer counters, NOT
physical FPS. The surface still looks like clay without small blossom
details; not ready for artistic acceptance.

### Painted blossom atlas
Original generated artwork (no external model/license/payment).
Source crop saved as `sakura-petals-source-512.jpg`; full generated PNG is
retained in the working asset library. The optimized original atlas
`sakura-petal-atlas.jpg` (1024×512, 91,084 bytes) has two-by-two
small blossom patterns on the left with cyclic pre-JPEG boundary zero;
the right half is neutral white so bark pigments remain intact.
Projected three-plane chart UVs duplicate only vertices at chart cuts;
Sakura 4,179 vertices including all four LODs, still below the original
6,558, and no extra indices. StandardMaterial diffuse texture, one
sampler, no additional render pass, transparent clone shares atlas.
Maple intentionally retains sculpt-only original pigment, not cherry
blossoms. V1 was rejected visually and because neutral bark texels were
incorrectly 1 instead of 255. V2 verified white center [255,255,255]
before the native-renderer test; lowered contrast to avoid black flecks.
Do not treat the preliminary image as final art.

**Native V2** High WebGL 181.0, 1024×576, actual t150/t300, perspective
172-unit arm, MOBA 68%, ten rigged heroes, zero page errors and both
restorations. Day before 181.5 draws / 730185 triangles / 131 textures;
sculpt 176.14 / 689794 / 131; identical sculpt+atlas counters 176.14 /
689794 / 132 except exactly one added texture (there is natural active
mesh variation in some samples). At sunset 227.86 / 728452 / 134 vs
221.5 / 723892 / 133, sampling variation, not a verified performance win.
MOBA after 123 / 427055 / 134 vs baseline restored 123 / 437765 / 133.
Software-only timings noisy, no hardware FPS claim. Visually removes
large abrupt pink/white spheres and gives a detailed softer material,
but still has chunky lobes and surroundings (blocky rocks, bamboo);
do not send or publish this as a completed premium scene.

Repro from repository: obtain existing Sakura1.glb and Maple1.glb
from the game's own `arena/assets/world/Trees` directory into the
script directory; no redistribution; run Blender background
`blender -b -t 4 --python sculpt-canopies.py`, then
`python check-canopies.py` and `python canopy-uv.py`.
The 181.0 `classic-world.mjs` is pinned via BASE_WORLD; the lab test
intercepts only this file from the verified real Classic runtime in
its private browser session. Set CHROMIUM and NODE_PATH to local
Playwright runtime, execute `node benchmark-painted-canopies-v2.cjs`.
The committed atlas is exact tested artifact; baking from downscaled
source is for reproducibility of style (pixel identity not claimed).
Next: sculpt layered crag/peak with muted natural rock pattern, bamboo
and pine species-specific silhouettes; keep exact asset scale/anchors
and adapt LOD before cohesive full view with prior sky, lighting and
DOF. Do not publish artwork until coherent + visual acceptance and CI.
