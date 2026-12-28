# LAST CITY — PREMIUM NATURE MATERIAL SYSTEM
User 2026-12-28 11:07 IL; baseline Classic 181.0. The five supplied
reference drawings are an art-direction target, not real gameplay.
Aim for a coherent existing Sakura Garden screen, not detached previews
or a separate platform. Preserve the main map, coordinates, collision,
strategic routes, balance, mobile-first design and prior map/pet pause.

## Art direction
- The supplied rock sheet emphasizes distinct silhouettes (layered
  ledges, fractured monoliths, tilted slabs, rounded groups), material
  stratification, cracks, ochre lichen, green moss gathered in cracks,
  upper ledges and base contact.
- Sakura tree reference: naturally curved textured trunk and extensive
  branched silhouette; flowers on branches with air gaps, not solid
  pink blobs. The unique ancient tree serves as a landmark. Ordinary
  trees are simpler and keep adaptive LOD and native batch performance.
- Shrubs and ground sheets: individual recognizable plants (bamboo,
  fern, maple, flowers, grasses), little groups of rocks and moss at
  their base, fallen petals, soft transitions into worn stone/dirt
  paths without busying navigable space.
- The unified Japanese garden image is the composition target: a
  distinct landscape where stones, greenery and pathways meet
  naturally, warm lanterns and architecture frame the scene, water and
  flowers complement rather than obscure gameplay. It is not an
  instruction to copy layout, change bridge or add a waterfall where
  one is not wanted.

## Deliverable stages; actual reusable library, no separate platform
1. Preserve already-validated native art: slate material, sculpted
   rock LOD and tree foliage, distant horizon, optional perspective
   depth and native day/night lighting. Do not rerun unchanged pilots.
2. Complete the unique tree as a one-specimen actual asset and select
   an existing suitable strategic visual anchor, verify source
   transform and navigation. Distinctive twisted bark/roots and shape.
3. At least six stone materials, e.g. slate, mossy granite, weathered
   basalt, pale limestone, layered schist, mineral/lichen boulder.
   Define authoring metadata (Albedo, Normal, Roughness, AO, scale,
   UV, provenance, draw cost) and use shared compact packed atlases.
   Normal/roughness/AO should be physically meaningful, not merely
   named texture slots. Use native PBR or equivalent measured
   StandardMaterial material variant; mobile settings can choose
   cheaper maps, do not force costly shaders. Change silhouettes
   using original native variant batches, within same footprints.
4. Species-specific tree branches/crowns, bamboo/pines; fine leaves
   on real mesh and depth-aware alpha cards, texture mip coverage,
   natural bark and roots integrated into ground; trunk/root anchors
   fixed. Wind should affect fine leaves more than trunk, stable
   small movement with distance/LOD. Test actual shadow compatibility.
   Evaluate backlit leaf transmission with real sun direction and
   actual surface normals; no screen-filter imitation. Day/sunset/
   night readable silhouettes. Use no extra full-screen effects
   solely for leaf material.
5. Complete ground materials and small cover within already approved
   decorative footprints: soften road edges, clusters of grass,
   flowers, fallen petals, rocks and moss. Real texture splat or
   vertex blend, logical distinct landscape, no new cover or collision.
   Compose a genuine existing Sakura camera screen, preferably around
   a useful existing lane/crossing, with existing strategically
   recognizable landmark. Avoid endless isolated tweaks.
6. Visual QA: identical native real camera/actor/time comparisons
   from overhead, third-person and close at dawn/sunset, plus night
   when relevant. Honest artist score, target 9/10 only with visual
   evidence and owner acceptance. Use actual screenshots, no generated
   gameplay frames. Record material count, draw calls, active geometry,
   texture memory, CPU/GPU where hardware supports, and full natural
   5×5 stability. 60/120 FPS physical-device targets only, never infer
   from SwiftShader. CI is technical not artistic acceptance.
7. Integrate only after verified performance, visual acceptance and
   CI, maintain existing runtime/version and separate ENGINE lab.
   Other maps remain paused unless specifically resumed; library can
   later be reused without starting map redesign. No paid services.
