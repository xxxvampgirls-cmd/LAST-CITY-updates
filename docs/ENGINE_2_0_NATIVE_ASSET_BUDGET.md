# ENGINE 2.0 / EXP025 — Native asset budget auditor v1.0
Date: 29 Dec 2026. Selected lab baseline (after EXP024), Classic 181.0 public runtime intercepted only by local validated experiment files. No runtime asset modifications in this audit; no production or balance change. Browser: software WebGL2, Ultra, mobile viewport 832×384, native ten rigs. CPU wall timings are instrumented, not device GPU/FPS.

## Root cause and methodology
Earlier audit identified a generic mesh name `node0`, not one identifiable model. New audit keys individual live mesh by uniqueId, stores full parent chain, geometry identity, root, material, rig/bones and pass. Offline aggregation sums triangles per render-frame sample by root identity, separating shadow, main/color, and other targets; explicitly reports ambiguous labels and unaccounted triangles. Primary color RTT is not an additional color pass. No protected model payloads archived. Test wrapper restores engine draw methods and Mesh._draw in finally. 3 red→green pure tests cover duplicate names, missing identity and negative attribution residual.

## Actual observations
First run captured 219s overhead and third-person, but match naturally ended 410.10s before 459 checkpoint; test incorrectly required continued play and exited 1. Captures still had no page/shader errors. Corrected runner explicitly records a natural skipped checkpoint, confirms 10 rigs, exact observed draw calls and indices within 60 of Babylon active-indices counter. New actual run sampled distinct 90, 330 and 459 second checkpoints and passed all six captures. Matched camera mode at each time within that run, simulation state frozen per shot. Six native views (not a performance A/B); 3 measured frames per view. Software device only.

| view | actual submitted triangles | all custom heroes | hero shadow triangles | total attributed shadow |
|---|---:|---:|---:|---:|
| 219 MOBA (first run) | 528884 | 223218 | 111609 | 235207 |
| 219 third | 999134 | 321016 | 160508 | 439694 |
| 90 MOBA (second run) | 244646 | 99012 | 48900 | 89476 |
| 90 third | 1191704 | 346810 | 187799 | 507135 |
| 330 MOBA | 292489 | 61212 | 30000 | 119114 |
| 330 third | 589984 | 61212 | 30000 | 255450 |
| 459 MOBA | 293294 | 61212 | 30000 | 117884 |
| 459 third | 916608 | 153921 | 122709 | 426461 |

All 8 views: residual only 10 or 12 triangles/frame (fullscreen work), not falsely assigned to an asset. At 219 MOBA, `node0` consists of hero8 (30,000 triangles per pass, 17 bones) and hero4 (18,900 per pass, 17 bones). At 219 third additionally hero3 30,000/pass and hero2 18,899/pass. At 90 third six roots share the generic name. Sakura hero0 actual body mesh 62,709 triangles/pass, 22 bones, appeared in first run, contributing 125,418 across color+shadow. Thus do not simplify all objects named node0 or assume contribution is a single character. At 90 third bamboo 170,800 total /85,400 shadow; other top roots maple 92,072, pine 86,880, maple-rich 84,600, shrine 80,112. At 459 third, a substantial hero shadow share remains despite fewer visible characters; inspect conservative light-volume culling separately, no animated mesh decimation or shadow removal without proof.

## Decision
Use per-root/pass analysis rather than aggregate triangles alone. No new art, visual acceptance or GPU timing claims. Hero textures/skeleton/animation and paused pets remain unchanged. Next experiment: isolated compatibility of existing 181.1 static instance shadow clipping with the newer layered Sakura lab; no merge into pending release, no new hero LOD. Future asset optimization with Codex only if user authorizes separate asset-specific task, maintaining visuals and weights.
