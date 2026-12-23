# Final04 · Sakura monster preview
Source: owner-provided Final04 archive verified in previous intake. Current base Classic 175.6 exact published index 8adbcfa1944c257e2a8cf10a330de38386edd9a7, Babylon renderer e3c90fc2737a327acee176fa24902272c6bc3b0d. This branch is NOT a release. Only a test switch `?final04=1` on Sakura Garden; default remains original, other maps unchanged. Native Scarab and Lord take precedence, Energy Golem remains its approved original. No raw Blender files, old engine, old archive or new assets in main.

Compared actual public LAST_CITY_anatomy_v2.zip with Final04 GLB:
| Type | Original bytes | Final04 LOD0 bytes | Final04 LOD1 bytes |
| --- | ---: | ---: | ---: |
| Juk | 6486032 | 1410456 | 972368 |
| Lord2 | 7664292 | 1536424 | 1043944 |
| Cherepaha | 7438080 | 1492940 | 1006984 |
| Lord fallback | 5817252 | 1302708 | 855008 |

Original meshes 30,000 triangles per type. LOD0 18,300; LOD1 8,079–8,234; matching joint names per type (humanoid joint order differs in Final04, so use authored GLB skin and lookup by name). Native Scarab and Lord are modern separate assets, not replaced. Shell/leg joint order preserved for turtle/juk; texture compressed from multi-MB JPG to 222–305KB. Lower bytes not proof that art quality is equal.

Use existing renderer and archive fallback, load only one selected LOD at match start (Ultra LOD0; mobile/Low LOD1, desktop normal LOD0), no simultaneous original archive download if Final04 paths all successful. Test-only caches separate from original; energy/native views untouched. Revive transition starts only when a previously rendered dead candidate becomes alive, interrupts on motion, hit/attack or new death, no gameplay delay. Existing Ore Beetle custom death, Guardian cast, contact feet, spawn tint, scale, timed fade, single debris path preserved. No new FX enabled. 3/3 unit (red missing adapter, then green). Public old archive comparison is real asset audit, not performance benchmark.

Preview CI test: base desktop, candidate desktop and mobile actual 10-rig scene. Images original/candidate idle, candidate actual hit/death, respawn and interruption. Scheduled HP respawn through existing update. Assert LOD and request selection, existing native precedence, no first-spawn Revive, subsequent Revive + run interrupt/repeated death. Hardware FPS is not measured; no publication before visual approval and verification. MAYK separate adapter/bank and final FX integration remain to complete.
