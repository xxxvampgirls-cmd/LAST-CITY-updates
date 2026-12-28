# ART-WORLD-1810-008 — first Intelligent World Art Pipeline experiment
28 Dec 2026 · Classic 181.0 isolated Babylon.js native WebGL2 test (not production).

**Question for independent art director:** compare the actual 008 before and A/B/C panels. Which composition/pigment treatment looks best at the real mobile camera? We tentatively selected B for lower temporary work and near-equivalent image to C; do not treat this as final art approval. Identify the remaining prioritized *composition* issue and what could materially improve it, not additional tiny adjustments to already accepted tree meshes.

## Root problem and treatment
007 review accepted shadow and visible hero contrast but still found empty uniform lawns, straight bank, black camp floor, repetitive architecture. Two trials reused 578 cosmetic instances in grouped planting beds; gain small. New root-cause hypothesis: previous atlas blend used luminance of authored ground × material RGB, thus suppressing original large-scale color relationships. Introduced 8 compositional recipes anchored to actual geometry/paths (rock, forest, meadow, river, mountain, camp, architecture and road transition). Compact support elliptical fields with normalized palette, large world-space value noise, transient low-res map painted beneath road/river/cover layers. Added pigment-preserving texture detail as separate worker blend. No changes to approved model geometry, existing strategic placements, navigation, cover boundaries, collision, water width, balance or render shader. No new texture resource/draw call. Existing 008 corrections: actual foreground plasma reactor normals fixed on both sides; separately both energy-golem slate floors use a warmer palette with exact 62 verts/42 tris, not a new model. Previous evidence EVIDENCE-REACTOR-NORMAL-1810-008.jpg already in Library.

## A/B/C real identical camera measurements
Lab source 7b171fbafb15c5e007e68933ed1a90dd12cfba51; native A/B/C report 763fa715b63280a3efd1d7a665cdd148197c9ec2 in tests/engine2-near-art/world-art-abc-report.json. 832x384 viewport DPR1.44, Ultra, WebGL2 software, 2048² same final terrain atlas. Exact eye, target, time and light verified across A/B/C, four scenes. Not hardware FPS.
| Variant | temporary field | pigment preserve | mask bytes | field ms | worker ms |
|---|---:|---:|---:|---:|---:|
| A (minimum) | 192² | 0 | 1,327,104 | 48.8 | 572.8 |
| B (balanced) | 384² | .72 | 5,308,416 | 144.5 | 570.9 |
| C (maximum pilot) | 512² | .90 | 9,437,184 | 195.3 | 596.4 |

Existing counts: 1681 original positions, 578 cosmetic grass/flower, 14 accepted assets, 238 trees, 306 rocks. 8 recipe anchor samples: rock48 forest511 meadow358 river138 mountain78 camp14 architecture88 road1144 (not added models). A/B/C exact same fixed-scene counters:
| Scene | Draw calls | Triangles | Texture count | CPU render wall median A/B/C ms | Frame interval A/B/C ms |
|---|---:|---:|---:|---|---|
| Sparse road | 162 | 531374 | 136 | 8.4/7.6/7.7 | 241.1/235/280.8 |
| River meadow | 195 | 790284 | 140 | 9.3/8.8/8.7 | 235.8/242.7/247 |
| Night overhead | 170 | 371928 | 140 | 7.3/7.5/8.3 | 207.9/214.5/226.8 |
| Day overhead | 140 | 355117 | 140 | 7.3/6.9/7.7 | 219.9/215.3/232 |

Each timing sample 18 frozen frames, software renderer. CPU wall-time measures JS scene rendering, not GPU completion; GPU timer unsupported/null. JS heap A531–538, B525–529, C524–549 MB, GC dependent; not VRAM. No runtime perf win inferred from variable software timings. B transient field uses 44% less memory than C, similar appearance. A retains muddy olive color; B/C show clearer cool grass vs warm path, night green vs grey trail, slate floor. Foreground open lawn and bank straight dark edge persist; architectural silhouette still industrial. No self-awarded rating or publication approval.

## Assets for review
- golem-sparse-ABC.jpg: 008 corrected-reactor baseline + actual A/B/C identical shot, terrain and tower material context.
- meadow-river-day-ABC.jpg: same baseline and A/B/C actual bank view.
- night-overhead-ABC.jpg: previous integrated 008 baseline and A/B/C.
- day-overhead-ABC.jpg: all 3 same daytime scene (no older identical day frame claimed).
- stealth-both-teams.jpg: actual concealed enemy tests, test-only state not staged combat.
- natural-5v5-B.jpg: footage samples from genuine natural simulated match, not a scripted victory.

## Selected B integrated QA
Both observer teams: actual native enemy visibleTarget=true, alpha 1, local fill 1 while revealed; on concealment visibleTarget=false and local fill 0 (enemy excluded from rig render, alpha property not relied on). Both symmetric 668-vertex/966-index crystal reactor meshes outward side/upward top normals; both 62-vertex quarry floor colors correct. Initial hero and scene state restored before genuine natural match. Match ended 488.217s, score 21:18, bases 0.0:735.2; over and settled, ten real rigs, all three bridges passable, no observed page or shader errors. Match timings functional only, not balance/physical FPS. Art approval and exact CI still outstanding.
