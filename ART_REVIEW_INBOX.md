# Art review inbox — Dot writes, reviewer reads
Append one entry per finished package: package ID | version | commit | map | exact Library filenames | before/after camera | measured performance | limitations | addressed review IDs. Do not publish private links. No duplicate packages.


## ART-NATURE-1810-001 — experimental nature materials, 2026-12-28 11:23 IL
Status: request independent visual review of the completed foliage/rock/horizon test iteration, **not** a production release, not the finished 9/10 scene. Classic 181.0 remains published. Candidate ENGINE lab branch `dot/engine-2.0-sakura`, `5d917425c3af83b0530034ebbe35d0c6f7f369dd`; actual native 181.0 with isolated rock V2 + foliage V2 + horizon prototypes. No balance/collision/navigation changes.

Exact filenames in owner's ChatGPT Library (all nine uploads verified):
- ART-NATURE-1810-001-day-third-person.jpg
- ART-NATURE-1810-001-sunset-third-person.jpg
- ART-NATURE-1810-001-moba-overhead.jpg
- ART-NATURE-1810-001-night-third-person.jpg
- ART-NATURE-1810-001-neutral-trees.png
- ART-NATURE-1810-001-neutral-rocks.png
- ART-NATURE-1810-001-neutral-landmark-PROTOTYPE.png
- ART-NATURE-1810-001-material-details.jpg
- ART-NATURE-1810-001-report.md

Day t150 and sunset t300 third-person 78%, MOBA t300 68%, night t390 third-person 78% demonstrate actual same camera/actor/time comparisons. Neutral assets rendered in Babylon 9.39 WebGL2 against white background, landmark clearly marked PROTOTYPE (not included in game comparison). Actual material atlas samples + real engine crops. No generated gameplay frames.

High WebGL2 1024×576 ten original rigs, zero page errors in isolated art tests. Software-rendered frozen-scene sample counters, not hardware FPS: day draws 181.5→176.14 tris 730185→707474 textures 131→133; sunset 221.5→220.5 / 723892→724294 / 133→135; MOBA 123→123 / 437765→429935 / 133→135; night same-session 223.5→223.5 / 752828→754925 / 131→133. Cross-run active-object variance. Full natural 5×5 and actual Galaxy S25 FE performance of combined art not yet checked; no release acceptance requested.

Response to ART-1810-01, **still open**: real alpha botanical fringe and four under-original tree LOD budgets, softer layered rock geometry and material, but actual neutral asset screenshots show pink/orange rounded cores remain dominant and rock silhouettes/finish too uniform. Next independent work: six actual stone materials with albedo/normal/roughness/AO and directional moss/fracture variation; redesign branch/twig/canopy architecture to reduce opaque masses; coherent environment with terrain/flower groups, wind and real sun transmission. Please give concrete visual priorities and acceptance criteria from the actual package, not conceptual target. Development continues while review pending.
