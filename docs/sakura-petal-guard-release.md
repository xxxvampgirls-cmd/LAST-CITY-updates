# Classic: Sakura / Petal Guard

Issue #73. The new weighted model replaces all mesh geometry and finishes of the previous Sakura. The visual identity remains a stylized shrine duelist with a blossom pin and naginata. No third-party mesh, skin, texture or plate was imported. External art references were used as references, not source files: [MOONTON](https://www.mobilelegends.com/hero/detail?heroid=25), [Team NINJA](https://blog.playstation.com/2019/08/22/nioh-2-new-key-art-unleashes-the-fiend-within/), [The Met Sode](https://www.metmuseum.org/art/collection/search/22472).

- New face's closed eyelid junction, sclera/iris topology, swept hair, weighted elbow/knee transition, knuckle loops, lacquered sode, split overlapping tassets, silk folds and folded-steel polearm.
- Blender-native source preserves Classic's established socket and skeleton contract and maintains 22 authored motion groups. Garment/limb weights and grounding are recalculated against the new surfaces. User balance, ranges, damage, cadence, Evolution and music are out of scope.
- 16,612 triangles, 32 joints, six material primitives, 569,912 compressed bytes. The previous Sakura model was 487,582 bytes and 11,492 triangles. Controls, animation event timings, camera and rules unchanged.
- Inspected front, three-quarter, side and back; checked face at close distance and running, two-handed sweep and terminal defeat silhouettes. 176 pose samples checked finite values and weight sums; the usual basic attack and sweep marker tests pass. 120 FPS is an unverified target: no physical phone or RTX 3060 evidence accompanies this model.
- Rebuild: `blender -b --python-exit-code 1 --python tests/build-petal-guard.py -- --out /tmp/sakura`, then `gzip -n -9 -c /tmp/sakura/sakura.glb`. Keep the generated portrait consistent with this exact model.
- General acceptance gate: [Classic character release standard](classic-cast-release-standard.md). Rendering a character alone is not proof of game integration.
