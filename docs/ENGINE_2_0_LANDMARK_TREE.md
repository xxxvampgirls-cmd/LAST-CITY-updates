# ENGINE 2.0 — unique Sakura landmark
User 2026-12-28 10:45 IL suggested one-of-a-kind trees/objects as
strategic visual references. Original styling references: gnarled
trunk, roots, tiered asymmetric branches and canopies with airy gaps.
Do not reproduce the referenced stock artwork; this is an original
native model. Existing main game 181.0 unchanged; no gameplay advantage,
map placement changes, new barriers or new nav rules.

## Original hero tree
One custom tree using artist-directed spline paths and taper/framed
mesh rings: 10 trunk control points, 10 sweeping branches, seven
grounded roots, fluted irregular bark ridges, broad curved canopies
at 14 deliberately separated heights/locations, textured botanical
clusters around each crown. Atlas combines original painted petal
material and earlier original alpha sprigs with newly generated
original warm twisted bark albedo. All artwork original, no paid
services or downloaded standalone models; native game tree envelope
is used only for placement. Single native visual mesh/material plus
shared transparent canopy ghost; no separate leaf meshes. Atlas
1024×1024 RGBA, exact test image 1092815 bytes PNG, one added texture
for one unique tree. Foliage alpha tested, not transparent blend on
main mesh. Fade mesh test+blend as native tree. No hard changes to
game physics.

Four LODs: 5776, 2540, 1342, 942 triangles respectively. 8454 shared
vertices (four complete levels). Higher than an ordinary tree in the
closest level, deliberately only one specimen. All LODs have exact
original source envelope, finite normalized normals, nondegenerate
faces and valid indices; all face windings oriented to authored outward
normals. Perspective chooses actual projected size; MOBA selects
1342 triangles (below ordinary 2202 in current tiered full LOD).
The native existing item object, positions, radius, height, wind and
thin matrix are retained; only reassigned from ordinary sakura render
batch to unique hero batch. Actual native shadow generator adds the
new mesh and removed upon restore. Native object total must stay
exactly constant.

## V1 actual native test
Selected existing tree index37 at (829.4533,1996.3708), visual radius
21.3166 world units, height53.6986, nearest cross trail80.735 and lane
123.161. Native count 1681 unchanged, ordinary trees 113→112+1
landmark. Same original matrix exact, one native caster, fade shares
geometry, alpha test true blend false. Real WebGL 181.0 High, 10
rigged heroes, actual 172-unit camera, t150/t300, MOBA. Day original
125.5 draw/986044.5 active tris, candidate127/987079.5; MOBA
104.5/468235 candidate vs restored103/469525, sampling variation.
Full original native count and ordinary tree batch restored.
Zero page errors. However chosen view was badly occluded by nearby
large native rock and other shrubs; landmark could not be clearly
seen, so V1 is **not acceptable for visual proof**. Change site
ranking to actual scenery radius/height clearance, choose open,
near strategic route and smaller visual-block score. No change to
layout or footprint, no claim final quality.

## Site/visibility experiments V2–V5
V2 picked native item51 (1362.07,2456.11), h70.31, same exact
1681 total/one replacement; active mesh 5776 high triangles at
the sampled view, scene 187/741907 →188.5/747796, MOBA
105.5/327247→104/328537 restored. Still obscured by surrounding
rock clusters; not acceptable art proof.
V3 selected a more open actual base-gate garden tree item12
(85,2748), r26 h58, away from collision rocks (>544 from nearest),
lane distance118.1. It turns out the native canopy fade put the
landmark into its shared translucent ghost (thin0, ghost1) in
the chosen close pose. V4 selected a native camera with no spring-arm
avoidance, d70+ from tree, valid 172 arm; active native main mesh
thin1/ghost0 with correct world bounds and projection. Tree still
not clearly visible, and the magenta coverage debug was likewise
inconclusive due foreground architecture or rendering state. V5 actual engine close art
camera still had gate/hero obstruction, unlike a real gameplay
screenshot. All tested sites preserve placement count and matrices,
and restore original. Do NOT send these frames as successful visual
completion; no scene integration or publication. Direct single mesh
probe tests the same exact matrix without thin instancing (one
specimen) and an opposite close art angle. Need resolve visibility
before acceptance. Unchanged sculpt can be inspected separately
for debugging, not as simulated gameplay. 
The exact atlas is committed; an optional smaller WebP is 242KiB
with decoded alpha exact and visible RGB mean absolute difference
1.26/255, not validated in renderer. Use PNG for current reproducible
test. 

## Actual model visibility resolved; independent neutral asset render
Direct single mesh probe using the exact original thin matrix,
decomposed into native position/quaternion/scale, on the existing
base-gate site12, with close art camera from opposite side, **visibly
renders the tree**. Magenta coverage confirmed the actual silhouette.
Tested real Babylon 181.0 game scene, existing 10 rigs, zero errors;
close view is explicitly an art camera, not proof of the default
playable view. Actual screenshot `rendered-landmark-direct/landmark-real-close-art.png`
shows new twisted bark, roots, spread branches and a real shadow;
foreground gate still partly blocks composition. Normal gameplay and
MOBA photos were occluded or faded. Direct and native original both
restored; exact original 1681 total. Preserve this technique as a
debug inspection, do not publish.

Actual isolated neutral-background **same Babylon 9.39.0 WebGL2
asset geometry and material**, render-landmark-neutral.cjs, three
angles `rendered-landmark-neutral/tree-neutral-{front,three-quarter,back}.png`.
5776 close triangles, 8454 shared LOD vertices, 1024² RGBA atlas,
alpha test true, real shadow. No generated game images. Zero page
errors. Model has a distinct pleasing trunk, textured roots, actual
branches, but crown cores still look like round cotton candy and
do not approach the user's reference. Do not claim premium quality or
share as a finished artefact. Next major step **replace/ reduce the
opaque core lobe approach for the one landmark**: visible secondary
branch twigs, denser interleaved alpha botanical cards with physically
rooted clustering and broad gaps; keep art-review neutral capture
in the workflow. Native unique direct mesh is a useful option when
ordinary instance batches/fade obscure it, not a production patch.
Do not repeat camera search blindly. Integrate as part of the coherent
Sakura screen and visual QA after six stone material variants,
ground plant groups, texture maps, and performance.
