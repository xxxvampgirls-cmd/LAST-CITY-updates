# Native draw audit – EXP021, 29 Dec 02:09 IL
Reusable diagnostic, no runtime change. Real 181.0 WebGL engine plus current accepted-direction laboratory art layers (EXP019 B). Deterministic bot-driven simulation advances to 219s and 459.0167s. Both cameras captured on same live state, 10 real rigs, 30/45 minions, scores 7:9 and 18:16. Wrap engine drawElementsType/drawArraysType only for three settled frames after two warmup; Mesh._draw identifies mesh name, current render target identifies pass. Restored wrappers in finally. Counts agree exactly with engine calls and active index counter within 30–36 indices (fullscreen triangles included by wrapper); the RTT named highlights receives the normal color scene before bloom, not a duplicate whole highlights draw. Mesh identities grouped by name so generic node0 labels do not identify an individual hero. CPU instrumented wall times and software renderer only; GPU timer unavailable; no hardware FPS claim.

| view | calls | active triangles | shadow triangles | color target triangles |
|---|---:|---:|---:|---:|
|219 MOBA|133|376357|190270|186087|
|219 third|189|940532|390132|550402|
|459 MOBA|117|251483|94318|157165|
|459 third|164|566768|234512|332258|

Largest third person loads at 219s: bamboo 182000 combined color/shadow tris (65 instances, 1400 each per pass), pine 82536, maple 81240, shrine 80112, maple-rich 78960. At 459s bamboo84000, pine62264, maple51452, maple-rich47940; ducat mesh 32592 color tris (12 instances). 219 MOBA generic skinned node0 group157800 across passes; needs unique root identification before optimization. Four views, no JS/page/shader errors, no runtime modifications, no repeat full match because diagnostic only. Existing 181.1 clip off-light instances remains separate and unapproved.

Next experiment: limit cost in perspective using projected size/distance LOD split by vegetation cohort, keeping nearby assets at full original detail and transition hysteresis. A/B first for bamboo/pine only, compare exact view including shadow shape; likely no added texture, but potential extra draw/mesh storage. Do NOT lower quality indiscriminately or fall back on blanket cull, which previous tests lost visible pixels. Use same real capture times and draw auditor, no production merge without CI/art acceptance. Check separate high-poly coin mesh only after verifying identity and source license; do not modify paused pet systems.
