# ART-PAVILION-1810-022 — EXP019, static tower pedestal art and material batching
**Provisional laboratory B, no release or final visual approval.** Classic 181.0-based actual Babylon.js scene, Sakura Garden only; no gameplay changes. A = previous palace palette; B = unified stone, dark timber trim and bronze details on existing static pedestal, avoiding pale contrast bands; C = B plus rounded architectural ledge profiles for five original static lower cylinders. C is rejected because art gain is too small for +1008 triangles per tower. No animated/moving components, upgrades, mechanics, balance, positions or collision modified. B is a modest visual improvement and meaningful batching optimization, not a redesigned tower.

## Actual matched native evidence
Four matched views A/B/C and three additional matched closer A/B views, actual native engine, exact camera/time, ten real native rigs. All 2235 world items, strategic arrays, 97×97 bank field, 96×96 baked palette identical; 11 instantiated tower roots at initial camera identical names and positions (all 18 strategic coordinates unchanged); 52→50 parts per root for B/C due existing material merge. B total triangles per root unchanged 13086; C +1008 to 14094. All tracked unaffected moving/level/core mesh position/normal/index/UV digests/local transforms were exact. No new atlas, material textures or lighting.

| Camera, time | A draw/tri/tex | B | C |
| --- | --- | --- | --- |
| Blue overhead day |115/143308/134|111/143308/134|111/145324/134|
| Blue third day |238/863523/136|230/863523/136|230/869571/136|
| Red third day |207/831507/138|201/833619/138|201/840099/138|
| Red third night |292/863455/138|284/865567/138|284/873055/138|
| Blue close day |245/1083243/140|237/1083243/140|not retested|
| Red close day |198/1174142/144|194/1174142/144|not retested|
| Red close night |229/1211319/144|225/1211319/144|not retested|

Seven B views reduce 4–8 actual draw calls. Active indices increase in two red wider frames because revised merged-batch bounds interact with culling; all three close-up B counts and per-root geometry exactly equal A. Actual median CPU wall in three close views A 9.3/9.4/9.1 ms, B 9.9/9.5/10 ms; not a speedup claim, software frame timing unstable, GPU timer unavailable. Heap variable 534–576MB across these views, not isolated resource memory. Raw geometry pressure unchanged in B. Three pure tests pass, all native captures no errors; accelerated actual full B 5×5 689.517s (11:29), score 28:28, bases0:460.4, 10 native rigs, 3 passable bridges, 10 towers destroyed, match settled no page/shader errors. Initial test assertion incorrectly assumed all 18 towers instantiated at a fixed viewpoint; corrected read-only audit to verify actual instantiated visible roots and all 18 strategic coordinates. No full match repeated on rejected C.

## Art decision
B reduces clashing light/dark pedestal stripes and unifies existing team accents with Japanese architecture, but industrial upper silhouette remains unchanged and overall art remains below final acceptance. C rounded ledges barely visible at normal MOBA scale versus B. Keep B selected only as isolated candidate via towerPavilion=B, await independent art review. Next significant tower improvement requires a more distinctive authored architectural shape after acceptance/scope, not more bevels or color-only patches. Attached actual screenshots and actual pixel crop; no neutral standalone model because existing geometry is retained, no new standalone asset. No physical S25 FPS claim, independent visual acceptance / CI still required for publication.
