# QA BOT — Architecture Terrain Audit

Status: NATIVE_ARCHITECTURE_TERRAIN_AUDIT_PARTIAL_COVERAGE
Coverage source 104 / native 104 / sampled 36. Authoritative world unchanged evidence: True.

| Kind | Source | Native | Sampled | Support | Visible floor |
|---|---:|---:|---:|---:|---:|
| castle | 2 | 2 | 0 | 0 | 0 |
| citadel | 2 | 2 | 2 | 2 | 0 |
| forge | 2 | 2 | 0 | 0 | 0 |
| gate | 8 | 8 | 4 | 4 | 0 |
| house | 4 | 4 | 0 | 0 | 0 |
| inn | 6 | 6 | 0 | 0 | 0 |
| merchant | 8 | 8 | 0 | 0 | 0 |
| ruin | 6 | 6 | 6 | 6 | 2 |
| shrine | 12 | 12 | 6 | 6 | 0 |
| tower | 18 | 18 | 18 | 18 | 0 |
| villa | 4 | 4 | 0 | 0 | 0 |
| wall | 32 | 32 | 0 | 0 | 0 |

## Prioritized issues (sampled native geometry, world units)
| Priority | ID / kind | X,Z | Max support gap | Max floor penetration | Contact/floor probes |
|---|---|---|---:|---:|---:|
| P0 | static:ruin:1322.2254839696195:914.641624241664 / ruin | 1322.225, 914.642 | 25.40 | -9.99 | 101/16 |
| P0 | static:ruin:1677.7745160303805:2085.358375758336 / ruin | 1677.775, 2085.358 | 25.40 | unknown | 138/0 |
| P0 | static:ruin:578.7273629878212:747.1588283458128 / ruin | 578.727, 747.159 | 20.99 | unknown | 120/0 |
| P0 | static:ruin:2421.272637012179:2252.8411716541873 / ruin | 2421.273, 2252.841 | 20.99 | unknown | 120/0 |
| P0 | static:ruin:1770:2184 / ruin | 1770.000, 2184.000 | 18.21 | unknown | 98/0 |
| P0 | static:shrine:1090:743 / shrine | 1090.000, 743.000 | 14.45 | unknown | 143/0 |
| P0 | static:shrine:1910:2257 / shrine | 1910.000, 2257.000 | 14.45 | unknown | 143/0 |
| P0 | static:ruin:1230:816 / ruin | 1230.000, 816.000 | 13.86 | -3.85 | 109/16 |
| P0 | static:shrine:2275.8743814505037:2448.555354034321 / shrine | 2275.874, 2448.555 | 12.65 | unknown | 117/0 |
| P0 | static:shrine:724.1256185494964:551.4446459656789 / shrine | 724.126, 551.445 | 12.65 | unknown | 117/0 |
| P0 | static:shrine:1910:1370 / shrine | 1910.000, 1370.000 | 11.63 | unknown | 117/0 |
| P0 | static:shrine:1090:1630 / shrine | 1090.000, 1630.000 | 11.63 | unknown | 117/0 |
| P1 | static:gate:2951:216 / gate | 2951.000, 216.000 | 2.73 | unknown | 20/0 |
| P1 | static:gate:49:2784 / gate | 49.000, 2784.000 | 2.73 | unknown | 20/0 |
| P1 | static:gate:216:2951 / gate | 216.000, 2951.000 | 2.68 | unknown | 20/0 |
| P1 | static:gate:2784:49 / gate | 2784.000, 49.000 | 2.68 | unknown | 20/0 |

## Coverage limits
Source-only (not loaded/sampled): 0. Unknown support evidence: 0. Explicit exterior/decorative exclusions: 68. See JSON for exact IDs, coordinates, worst native sample and limitations.
Support gap and low flat visible-facade/floor candidate penetration are distinct. Heuristic floor classification is not proof of a habitable surface. A buried foundation is not by itself a buried habitable floor. Sample counts are not physical area. Absence of confirmed floor or edge samples cannot establish absence of defects. Severity is QA triage, not visual art approval. No simulation changes, device FPS, CI, release, or full all-map claims.
