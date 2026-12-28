# ENGINE 2.0 — fine foliage silhouette
User 2026-12-28 10:35 IL: apply smaller leaves to trees, inspired by
an example of clustered foliage; explicitly not a pixel-art visual style.
Existing native Sakura/Maple sculpt and atlas had large smooth lobes.
Goal: visible individual clusters and transparent gaps in the edges,
especially third-person, without numerous separate meshes or a large
new triangle load. Existing 238 placements and native LOD/wind/ghost
structure retained. Not a game release.

Original botanical cutouts created for this project: clusters of cherry
blossoms and Japanese maple leaves, separate alpha-masked sheets. 
Existing blossom texture chart preserved in the left half of a unified
1024×512 RGBA atlas; cherry and maple cutout charts in upper and lower
right, neutral middle stripe stays opaque for bark and maple core.
RGB dilated into transparent pixels to avoid dark filtering halos.
One texture shared by both species and native transparent canopy meshes,
not a separate texture per leaf. No generated gameplay pictures.
 
Fringe cards selected by deterministic greedy surface sampling on
**actual sculpted crown** mesh at each LOD, nearest exterior normals;
orient tangent plus slight outward angle, rooted edge near the existing
surface. Clip to exact original asset bounds, preserve every preexisting
triangle and native source color fields. Each card 2 triangles with
several original painted leaf/flower shapes and real alpha gaps;
100 / 90 / 54 / 0 cards by LOD. No extra geometry at furthest level.
Final native mesh index budgets:
- Sakura 2338 / 1968 / 1210 / 570 vs original 2376 / 1988 / 1226 / 570.
  5155 vertices including all levels (original 6558).
- Maple 2338 / 1952 /1198 /608 vs original 2376 /1970 /1212 /608.
  3956 vertices including all levels (original 6558).
All LOD index buffers finite, nondegenerate, normals unit, UV within
atlas, source envelope exact. Main material uses alpha test (not blend);
ghost material uses alpha test + blend to retain native hiding. Same
geometry, native thin-instance transforms and shadow system.
Shader and GPU texture cost still needs actual test; no physical FPS
claim from software renderer.

## V1 native renderer
Actual 181.0, 1024×576 High WebGL, ten rigged heroes, day t150/sunset
t300, valid 172-unit camera, same actual terrain/rock/horizon art.
Both original opaque meshes use alpha test and no blend; both fade
meshes use test+blend. 1024×512 RGBA actual uploaded GPU texture,
499920 PNG bytes, same scene texture count as prior petal atlas.
Day 181.5 draws / 727134 active triangles → 181.5 / 741984; textures
133 exact. Sunset 220.5 / 718303 → 220.5 / 735583; textures 135 exact.
MOBA counters have sampling variance. No errors. The small sprites
appear too sparse and read as stickers on a solid crown, so V1 is not
the artistic result we want. 
User then supplied non-pixel stylized reference trees with visible
twisted trunks, roots, tiered crowns, and gaps (three images, direct
chat 10:40). User also supplied varied natural rock silhouettes with
top and foot moss at 10:36. Use broad visual principles only; create
original evolving trees and rocks, no reproducing stock art.
V2 changes core shape and distribution rather than repeating the same
sprig overlay: independently shrink/flatten the old 24 authored
crown lobes, preserve native trunk, vox-union into individual layered
groups, lower polygon budget of core, use 175/150/85/0 larger
rooted cutout cards, keep exact source bounds with a single texture.

## V2 real tiered native renderer
Actual source crowns reshaped at the original 24 lobe centers (flatten
vertical 0.66–0.80, horizontal 0.80–0.91, preserving original full
envelope); voxel union and round lightly, original close trunk branches.
Foliage card budget redistribution rather than adding geometry:
- Sakura V2 5554 vertices / 2202,1850,1126,570 tris.
- Maple V2 4262 vertices / 2202,1836,1114,608 tris.
All four budgets below or equal to source 6558 vertices/2376 close
triangles and original lower levels. Shared atlas remains single
1024×512 RGBA texture (499920 bytes PNG), foliage sprites now broad
enough to create irregular silhouette, no new draw calls for leaves.
Actual V2 test day and sunset camera/actors unchanged, ten rigs,
no errors. Native alpha_test true and blend false, fade meshes both true.
Day A/B 181.5 / 727134 → 176.14 / 707474 active triangles and same
133 textures (sampling variance, not a verified speed gain); sunset
220.5 / 718303 → 220.5 / 724294, same 135 textures; MOBA
123 / 427055 → 123 / 429935, same 135 textures. V2 visual difference
is clear, smaller real leaf/flower clusters and gaps. Still some
large smooth lobes; user should not be told scene is final premium.
No physical-device FPS, no full 5×5 integration.
Actual comparison sheet sent 10:45 IL. User's new idea 10:45:
unique landmark tree/objects at strategic map locations; use existing
Sakura area, only a visual landmark replacement (no new collision,
navigation, tactical balance, strategic objects or other paused map
changes), strong trunk/roots, irregular broad branches, layered foliage
and recognizable form at distance. Prioritize one unique tree, not
turn every tree into an expensive hero asset. User's rock reference
requires several silhouette variants with natural moss on upper ledges
and base, keep prior slate material and 104-poly MOBA target.

Repro: `blender -b -t 4 --python sculpt-tiered-canopies.py`, then
`python tiered-uv.py; python tiered-fringe.py; python check-tiered-fringe.py`.
Native original Sakura/Maple assets already in game, no standalone source
or derivative model distribution. `benchmark-tiered-fringe.cjs` uses
verified 181.0 native runtime and prior rock/horizon lab scripts.
Optimized atlas is exact tested artifact; source preview is provided for
style reference, original image retained in working art library.
