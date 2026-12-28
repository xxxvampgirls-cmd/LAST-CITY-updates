# ENGINE 2.0 — six stone materials, private Sakura trial

2026-12-28; Classic 181.0 real native Babylon 9.39 WebGL2. Review ART-1810-01 **open**. No production release / balance / navigation or object placement changes.

## Material kit
Six original authored geology surfaces: basalt (angular seams), slate (directional laminae), granite (grain), limestone (porosity), schist (bedding), lichen granite (fine growth). Original generated source as albedo art, not generated gameplay or photogrammetry. A reproducible bake derives artist-estimated heights, tangent normal, cavity AO and roughness; packed ORM R=AO/G=roughness/B=non-metal. No external asset licence required for the original generated material; source PNG retained offline, reference JPEG stored with kit. Shared atlases 1024×512, 4×2 tile layout, 240px content +8px border on all sides. One sRGB albedo JPEG and linear PNG normal/ORM; no per-object textures. Stable per-instance world-translation hash chooses six cells across original four batches; exact thin instance transforms, geometry/index budgets and ghosts preserved. Native PBR uses actual mapped normal and packed ORM, with StandardMaterial normal, hybrid and atlas-only alternatives. All six visible in neutral actual WebGL asset render. Texture source 3×2, no downloaded artwork. The lichen variant is not a substitute for localized upper/base moss; still to author.

## Technical evidence
Each picture matches the exact same camera, time, actor state and tiered foliage/horizon/rock geometry in a real 10-rig game. 1024×576, High WebGL2, 78% third-person, 68% MOBA. 4 A/B material comparisons PBR V1 and A/B/restore profile trial. Zero page errors / observed shader errors. Native draw and active triangle counts identical at each camera:
- day t150: 181.5 draws, 732282 triangles, 133→135 textures
- sunset t300: 220.5 draws, 724294 triangles, 135→137 textures
- MOBA t300: 123 draws, 429935 triangles, 135→137 textures
- night t390: 223.5 draws, 753629 triangles, 135→137 textures
Restore returned to baseline texture count and image mean absolute difference 0.0227/0.0270/0.0035/0.0243 of 255 respectively.

PBR V1 software wall frame intervals (not device FPS): day 309.5→387.2ms; sunset 250.5→312.0; MOBA 152.9→174.3; night 283.6→356.7. Not worth global default: night rocks are too bright, distinct textured rock surfaces are also feasible with cheaper shading. Second test day baseline 380.4/restore302.1 vs PBR411.3, normal338.4, hybrid372.8, lite314.5; MOBA156.4/192.3 vs lite210.0, sunset259.0/380.6 vs hybrid271.4/lite292.7, night344.6/306.6 vs hybrid284.8/lite290.3. Software timings fluctuate; **no claim of unchanged FPS or hardware win**. All profiles test-loaded the three maps; lite only samples albedo, normal samples albedo+normal, hybrid PBR only sparse crag/peak. Next integration lazy-load the actually used atlases, prewarm variants and measure real phone, not force PBR. GPU timing absent on software renderer.

Art assessment: geological identity and texture variety substantially improved, but limestone too light and silhouettes still repetitive. Preserve night tonal response (lite/hybrid better), refine geology/moss and natural tree crown architecture. No final artwork acceptance; full natural match of combined art and hardware benchmark remain before shipping. Keep prior runtime completely unchanged.

Reproduction: bake-stone-library.py, render-stone-library.cjs (actual white-background preview), stone-library-material-pbr.cjs (V1), stone-library-material.cjs (PBR/normal/hybrid/lite), benchmark-stone-library.cjs and benchmark-stone-profiles.cjs; report files in tests/engine2-reports.
