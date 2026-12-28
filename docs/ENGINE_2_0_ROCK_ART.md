# ENGINE 2.0 — layered crag / peak rock art
2026-12-28. Private laboratory only; Classic 181.0 public runtime unchanged.

## Goal and method
The low-angle camera exposes the old angular 104-triangle rocks around
the existing Sakura Garden monster camps and skyline. Geometry alone is
insufficient: near rocks need weathered strata, rounded erosion, mineral
undertones and subtle moss, not simply higher polygon counts.

Input: actual native Crag1.glb and Peak1.glb (196 vertices, 56 distinct
positions, 104 triangles), existing project geometry and pigment. Weld
duplicate vertices, calculate shared normals, Phong edge projection
bounded to 10% edge length, add small anisotropic rock-bedding relief to
midpoints, keep base and exact authored size and placement envelope.
Blender decimation for middle LOD, original silhouette for lower LODs.
Color fields preserve 55% source pigments and add 45% neutral slate
undertones with gentle strata; no collision, path or strategic edits.
Projected UV charts are chosen per face from dominant average normal;
split only chart boundaries. Four shared-buffer LODs are:
- Crag 659 vertices, 416 / 208 / 104 / 104 triangles.
- Peak 643 vertices, 416 / 208 / 104 / 104 triangles.

All four LODs: unit normals, finite data, non-degenerate triangles,
valid UVs and indices, exact envelope tolerance 1e-4. Native variant
tints limestone/basalt retained; original geometry and shared translucent
ghost can be restored exactly. Native thin instance buffers, placement,
wind and shadows remain native. Perspective LOD selection uses real
projected size of visible rocks, no added triangles in orthographic
MOBA: native 104 triangles at far levels. Hysteresis thresholds 135,
70, 28 pixels. This prototype still uses batch-wide LOD; not a per-instance
distance system.

Original authored generated raster `slate-source-512.jpg`: a rock
material (not a gameplay image), fine slate strata, thin moss-bearing
fissures, restrained ochre traces. 512×512 atlas `slate-albedo.jpg`,
78,033 JPEG bytes, neutralized brightness to multiply the existing vertex
pigments without crushing detail; cyclic edge zero pre-JPEG. Standard
material diffuse texture, one sample and zero extra geometry passes;
no paid service or third-party license assets.

Reproduce in the same private test directory as canopy research, with
native project Crag1.glb / Peak1.glb. `blender -b -t 3 --python
sculpt-rocks.py`, `python check-rocks.py`, tested optimized atlas
committed separately; `python bake-slate.py <source>` reproduces
texture style (downsampled source not pixel-identical). BASE_WORLD points
to the verified 181.0 world. Run `node benchmark-rocks.cjs` with local
Playwright runtime and same accepted canopy/horizon resources.

## Real renderer V1 (separate canopy/horizon already enabled)
High, WebGL, actual 181.0 world, 1024×576. Genuine third-person pose arm
172 and ten original heroes; actual time t150 and t300, same transforms
and actor state before/after. 306 rock placements across 118 limestone,
142 basalt, 20 crag, 26 peak; none relocated.
- Day: original rocks 713718 active triangles, sculpt 753030, same atlas
  frame 753030; draw calls exactly 181.5 in all three. Texture count
  132 → 132 → 133. Actual slate material makes a large visual difference,
  not just a tint; rocks have weathered detail and rounder silhouettes.
- Sunset: original 704419 → 745759, exact 220.5 draws, textures 134→135.
- MOBA 68%: native 104 triangles each restored, active scene both
  411535.57 triangles, 119.29 draws, one added atlas texture. 
- No page errors, ten rigs throughout. Actual measurements are software
  renderer counters; do not claim hardware FPS from noisy intervals.
Dense limestone batch (83–88 visible) selected all 416 triangles due to a
single near object. This costs roughly 39–41k extra scene triangles in
perspective. Therefore V1 is **not the preferred mobile preset**;
V2 caps a dense batch (>24 shown) to at most 208 triangles while
still allowing smaller near batches their highest level, and keeps
MOBA at 104. Verify V2 instead of inferring a gain.

## V2 actual native verification and first assembled view
Same actual runtime and frozen positions; dense rock LOD deliberately
limited to 208 at both day (83 limestone instances) and sunset (88).
Exact per-batch geometric savings compared with V1: 83×208=17,264
and 88×208=18,304 fewer triangles in the main limestone instance
batch before shadow multiplication. Visible profile preserved; actual
close rock layer texture stays clearly readable.
- Day same camera, V2 rocks painted sampled 176.14 calls / 702571
  triangles / 133 textures vs original rocks with canopy/horizon
  181.5 / 713718 / 132. Active scene sample variation is visible;
  this is not a controlled timing improvement.
- Composed view with existing far-only depth blur (actual depth target
  valid, no separate depth renderer, one fullscreen pass) 182.5 /
  727134 / 133. Compare original unmodified 181.0 from canopy test,
  same camera/time: 181.5 / 730185 / 131. This is a useful real view, not
  a hardware FPS claim or finished art. Native rock silhouette, painted
  blossom canopy, existing horizon texture and blur do not replace the
  game or alter coordinates. 
- Sunset V2 226.86 / 742700 / 135 vs original 214.14 / 680698 / 134;
  sample variation from active render objects, no direct performance
  claim. Exact limestone indices 624 vs 1248 V1, 88 same instances. 
- MOBA view V2 123 / 427055 / 135, restored rocks 123 / 427055 / 134;
  every visible rock 104 triangles, geometry count exact, only one
  texture. Ten rigs throughout, zero errors in both tests, original
  geometry restored (including 196 vertices / 104 triangles per rock).
- Local same-view sheet `rock-comparison-review.jpg` compares real
  unmodified 181.0 and composed V2 (no generated game footage).
  Scene is visibly improved but the foliage/bamboo silhouettes and
  terrain remain crude; do not misrepresent it as premium final.
  Next coherent art task: species-specific bamboo/pine, terrain
  treatment and atmospheric light at same pose; keep exact coordinates,
  map/pet pause and performance constraints.

Use `benchmark-rocks-v2.cjs` for the recommended capped experiment.
The V1 harness uses `patch-world-rocks-v1.cjs`; V2 uses
`patch-world-rocks.cjs`. No candidate is in public runtime.
