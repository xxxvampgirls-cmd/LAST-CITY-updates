# ENGINE 2.0 — exact per-instance shadow clip, 28 December 2026

Private lab, **no runtime release**. Actual published Classic 181.0, Ultra, ten original native rigs, WebGL, actual sun_shadowMap (1024², 634 initial cast meshes). Instrumented ShadowGenerator render target before/after observables, actual indexed GL calls. This directly confirms the previous auxiliary foliage draws are the real shadow pass. Original shadow culling intentionally skipped thin instances; off-light instances were submitted even if rasterizer clipped every triangle.

Approach: only original Sakura scenery foliage batch sources already selected by the original renderer. Compute a conservative local AABB from original mesh vertices, transform by each actual current thin-instance matrix and test the light's orthographic x/y planes with **30 world units** of guard; never cull in depth. Fail open for unsupported projection or missing matrices/transform. Create one shadow-only proxy per source, sharing original geometry/index LOD and material; compact current matrices into preallocated buffer, render through existing custom shadow render list only; camera layer mask zero prevents color pass, original main mesh unchanged. No new texture, no reduced LOD, no gameplay change. Disabled on MOBA. No new draw group/lighting approximation.

TDD: tested edge, rotated/scaled AABB, depth fail-open and invalid matrix; 3/3 green after red. Real A/B/A independently verified all 5 perspective views at game t150 and390. At t459 hero was dead (camera returned to MOBA) and actual two MOBA views unchanged. 168 sampled frames (7 views × 3 phases × 8), zero page errors, proxy drawn only in sun shadow map, never main.

| Scene | total active tris before → after → restored | shadow tris before → after | main tris (same) | draw calls before → after |
| --- | --- | --- | --- | --- |
| t150 day yaw0 | 1247560 → 1174468 →1247560 | 476671 →403579 |770901 |251→251 |
| t390 night yaw0 |1142886→1074718→1142886|463613→395445|679285|189→188|
| t390 night yaw1 |1252623→1184455→1252623|501285→433117|751350|279→278|
| t390 night yaw2 |1195282→1127114→1195282|433486→365318|761808|286→285|
| t390 night yaw3 |1238109→1169941→1238109|506450→438282|731671|224→223|

73,092 triangles removed at day (~15.3% of shadow triangles / 5.86% total), 68,168 at each night yaw (~13.5–15.7% shadow triangles /5.4–6.0% total). Main indexed triangles and restored totals exactly match baseline. Real same-camera screenshots A/B/A: absolute RGB mean differences <=0.203/255 day or three night yaws (<0.012); t390 yaw0 camera/animation settles between first/second shots (baseline→candidate/restored both 4.3961; candidate→restored exactly 0). The two MOBA views unchanged geometrically. No physical FPS claim. Need actual camera movement and safe prewarm/lifecycle before integration, second private main-camera clipping experiment independently verifies original silhouettes and retained offscreen shadows.

Repro: node --test tests/engine2-shadow-clip.test.cjs; node tests/engine2-shadow-cull-bench.cjs (original public 181.0; Playwright path as documented); summary has screenshot difference metrics. Source is a reversible test harness, not production. No map/pet/hero changes.
