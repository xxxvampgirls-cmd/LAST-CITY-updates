# ART-BANK-TERRACES-1810-021 — EXP018 / connected river terraces
**Status: both rejected for artistic quality.** Sakura Garden laboratory only. Production Classic 181.0 unchanged. A existing baseline (latest EXP017); B narrow submerged apron and C wider raised terrace profile. No art acceptance, no publication.

## Problem and method
The previous dispersed pebbles and depth gradients still looked like a straight channel. This experiment tests eight connected offset geological shelf surfaces instead of individually placed stones. Each is a longitudinal mesh with tapered variable-width ends and shared existing stone atlas; one render-only batch, no new texture or light. All triangle vertices, edge samples and centroids checked against the existing blocked strip and kept more than 105 units away from existing bridge anchors. The original terrain samples, render terrain, water mesh, bridges and gameplay inputs were not edited.

## Native WebGL evidence
Same actual Babylon renderer, camera eye and time, original 181.0-based experimental assets; 10 native hero rigs. 3 profiles, 4 views each; actual engine captures, not concepts. Existing world arrays, all 2235 item placements, 97×97 signed bank samples, 96×96 baked palette and original terrain/water/bridge position/normal/index digests are bit-for-bit equal. B/C each 8 patches, 1064 vertices, 1728 triangles, 0 blocked sample violations; max height B 0.596/C 1.396. Shared rock texture ready. All three pure tests and all 12 native captures pass with zero page or shader errors.

| View | A draws/triangles/textures | B and C |
| --- | --- | --- |
| Overhead 150s | 146/131050/134 | 147/132778/134 |
| Overhead 390s | 187/143963/134 | 188/145691/134 |
| Third 150s | 241/1045583/136 | 242/1047311/136 |
| Third 390s | 300/1092862/136 | 301/1094590/136 |

CPU median render-wall ms A [6,7,10.8,11.8], B [6,8.1,12.7,10.5], C [6.3,7.2,9,10]; software interval variability large; no physical device FPS or GPU completion time (timer unavailable). Native heap varies between runs (about 534–570 MB); not isolated resource usage. Static mesh attributes theoretical 1064×(3+3+2+4)×4 bytes + 5184×2 index bytes ≈61.2 KB before engine copies. No new atlas. Full regression not repeated on rejected experiment. Active branch runtime retains A.

## Art conclusion
B/C make the water less perfectly straight in local regions, but the added dark strips still look detached from the actual banks, especially C. The river remains a canal; the extra draw and triangles are not warranted. Actual overhead changes >10 RGB units in 16,350 B / 19,633 C pixels out of 662,494; hero pose and water animation can also contribute, so not an art score. Do not accept either candidate or publish. Two shelf variants exhausted. Root design issue is lack of a coherent land/water contact profile: the existing conservative water ribbon extends above rendered land at edge; detached overlays cannot replace the underlying contour. Next approach must co-design the render-only tessellated terrain bank and its water contact mask, keeping authoritative gameplay height / nav / collision / bridge and existing channel width untouched; no repeat of stripe/paint-only changes. In parallel, continue independent environment architecture. Reviewer should evaluate the actual matched examples as rejected evidence, not as final art.
