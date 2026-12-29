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

## ART-STONE-1810-002 — six stone material library and profile trials, 2026-12-28 12:10 IL
Private ENGINE lab candidate `2506b6446d3b2e20d1cf6a08ebdda174a31fff57`, actual Classic 181.0 Sakura native WebGL2, baseline ART-NATURE-1810-001 Rock V2 slate with identical geometry/foliage/horizon. No release approval. All seven Library files verified:
- ART-STONE-1810-002-day-third-person.jpg
- ART-STONE-1810-002-sunset-third-person.jpg
- ART-STONE-1810-002-moba-overhead.jpg
- ART-STONE-1810-002-night-third-person.jpg
- ART-STONE-1810-002-neutral-six.png
- ART-STONE-1810-002-material-details.jpg
- ART-STONE-1810-002-report.md

Six original distinct albedos (basalt, slate, granite, limestone, schist, lichen granite), shared real 1024x512 albedo, artist-estimated tangent normal and ORM maps; actual Babylon PBR, Standard+normal, hybrid, atlas-only Lite comparison. Stable per-native-instance atlas cell selection. Neutral real engine render and four same-camera actual game comparisons. No geometry, placement, navigation or balance changes. Day t150 78% third 181.5 draws/732282 active tris, sunset t300 220.5/724294, 68% MOBA t300 123/429935, night t390 223.5/753629; identical before/after for each. Two additional test textures (all profiles loaded three; Lite samples only albedo); restored baseline counts and negligible pixel difference. Ten original rigs, zero page errors, no observed shader errors. PBR V1 software-frame intervals +14–26% in four matched views, PBR night stone too light: reject universal PBR; Lite and hybrid preserve night better. Software A/B/restore variation; no physical GPU or FPS claim. Full natural 5x5 of combined art and real handset measurements pending.

ART-1810-01 still OPEN: stone material variety implemented, material profiles tested; local moss coverage, silhouette variation, limestone cohesion/brightness and foliage crown architecture still need work. Please review actual images, especially day/night color/material quality and priorities for coherent Sakura scene. No concept art as implementation; development continues while awaiting independent review.


## ART-TREE-GROUND-1810-003 — ordinary branch/card trees and terrain materials, 2026-12-28 13:22 IL
Private ENGINE lab candidate `5206be482791f3fe8b8c1d0eafcf2af2b6b7d17a`, actual native Classic 181.0 Sakura only, no production acceptance. All nine Library files verified:
- ART-TREE-GROUND-1810-003-day-third-person.jpg
- ART-TREE-GROUND-1810-003-sunset-third-person.jpg
- ART-TREE-GROUND-1810-003-night-third-person.jpg
- ART-TREE-GROUND-1810-003-moba-overhead.jpg
- ART-TREE-GROUND-1810-003-moba-tree-only.jpg
- ART-TREE-GROUND-1810-003-neutral-trees.jpg
- ART-TREE-GROUND-1810-003-neutral-landmark.png
- ART-TREE-GROUND-1810-003-material-details.jpg
- ART-TREE-GROUND-1810-003-report.md

Actual native same camera/match time day t150, sunset t300 and night t390 comparing previous fringe V2+original terrain vs lean branches+baked terrain (separate actual runs, fixed seed, no generated gameplay frames); overhead t390 ground-only A/B same run and t300 foliage-only A/B, studio white-background native Babylon9.39 WebGL2 ordinary Sakura/Maple and separate unique landmark. Material source explicitly labelled. 238 native tree placements retained, no opaque spherical cores in any LOD, 1768/1312/820/454 triangles per species vs original higher budgets. Day visible tris 732282→688128 at 181.5 draws, sunset724294→672919 at220.5 draws, night754925→710771 at223.5 draws. Overhead old restored LOD1 413948→389885 at123 draws; hysteresis not original LOD0 baseline. Dense alpha variant rejected due software night cost. New six ground materials baked into existing native 2048² atlas, no extra draws/triangles/textures across matched ground pairs. Per-pixel shader rejected for mobile default (software cost); bake-once took1085ms cloud browser, worker/precompute/cache required for production. Baked software before→after intervals day356→452.5ms, sunset250.9→310.4, night311→310.4, overhead189.4→171.8; not device FPS, variable software. Ten original rigs, zero observed page errors; full integrated 5×5, movement, ghost/shadow/teardown and physical S25 QA pending.

ART-1810-01 still OPEN: sphere cores removed; branch and foliage variety now tested natively; terrain no longer flat procedural color alone. Still need grass/bamboo/pine/bush silhouette, moss/rock shape variety, root contact, ground palette/sharpness, fine leaf wind/transmission and coherent camera-screen art. Please give independent specific feedback based on actual images. Development continues pending review.


## ART-GREEN-MIX-1810-004 — five green plant types + lush/airy tree varieties, 2026-12-28 13:42 IL
Owner explicitly requests independent critique of this latest result. User feedback: "Немного грубовато и островато" and wants even fuller flowering crowns, some lush and some airy, more variation. Please look at actual image pixels and advise on softening pointed leaves/petals/roots and branch silhouette, volume and layered crowns; avoid solid cotton-candy balls, preserve visual readability; specify which areas to improve. This is a test iteration, not finished art.
Private ENGINE lab candidate `705f933ebf0585399c88161cdbda112db5e3dac4`, actual Classic181.0 Sakura only. All nine exact Library filenames verified:
- ART-GREEN-MIX-1810-004-day-tree-variety.jpg
- ART-GREEN-MIX-1810-004-neutral-varieties.jpg
- ART-GREEN-MIX-1810-004-day-green-and-mixed.jpg
- ART-GREEN-MIX-1810-004-sunset-green-and-mixed.jpg
- ART-GREEN-MIX-1810-004-night-green-and-mixed.jpg
- ART-GREEN-MIX-1810-004-moba-green-and-mixed.jpg
- ART-GREEN-MIX-1810-004-neutral-green-plants.jpg
- ART-GREEN-MIX-1810-004-material-details.jpg
- ART-GREEN-MIX-1810-004-report.md

Real fixed camera/time native day t150, sunset t300, night t390 and overhead t390 comparing old green plants+airy trees to green kit+varied trees across controlled runs. Day variety-only comparison same native split batches; studio neutral asset geometry/atlas actual Babylon9.39 WebGL2. Actual material source atlas clearly labelled. New five plant types in 935 existing placements (161 pine,120 bamboo,166 flower,348 grass,140 shrubs including variants); no transforms/collision/nav change, existing ghost/tints. Day181.5 draws same,688128→485440 tris; sunset220.5 draws same,672919→489556; night223.5 draws same,710771→508083. Actual native ordinary trees total238, 64 airy+49 lush Sakura/71 airy+54 lush Maple, exact bounds, stable mirrored coordinate variation. Rich1572/1200/764/398 tris per LOD, airy1768/1312/820/454, one mixed atlas original1024²; two extra batches plus shadows, no extra atlas for rich. Same split batches day190 draws/503513→499289, sunset223.5/489556→484348, night226.5/506381→502349, overhead137/281531→279179. Ten original rigs, zero observed page/shader errors. Software intervals day348.5→314.7ms, sunset283.7→274.0, night330.7→311.2, overhead150→151.3; not physical hardware FPS, no final performance promise. Natural full 5x5, physical S25, motion/ghost/shadow/teardown QA pending. ART-1810-01 remains OPEN; please provide independent specific feedback, user requested this review. Continue independent improvements while review pending.


## ART-ROUNDED-NATURE-1810-005 — independent review response, 2026-12-28 14:28 IL
Private ENGINE lab candidate `8e00748e6cddfc7a216525b19425ae27bae9dd1a`, native Classic181.0 Sakura only. Addresses ART-GREEN-MIX-1810-004 partial 13:50 IL 6/10 (P0 compact roots, distinct branch architecture and rounded recognizable blossoms; P1 greenery, pine, bamboo, rocks). ART-1810-01 OPEN until independent re-review. Owner asks even softer, fuller varied canopies. Prioritize actual neutral-sakura.jpg, neutral-maple.jpg, day-third-person.jpg and etalon-day.jpg; check natural-full-5v5.jpg for visual readability. All fourteen Library names verified:
- ART-ROUNDED-NATURE-1810-005-day-third-person.jpg
- ART-ROUNDED-NATURE-1810-005-etalon-day.jpg
- ART-ROUNDED-NATURE-1810-005-etalon-night.jpg
- ART-ROUNDED-NATURE-1810-005-etalon-sunset.jpg
- ART-ROUNDED-NATURE-1810-005-moba-overhead.jpg
- ART-ROUNDED-NATURE-1810-005-natural-full-5v5.jpg
- ART-ROUNDED-NATURE-1810-005-neutral-four-rocks.png
- ART-ROUNDED-NATURE-1810-005-neutral-maple.jpg
- ART-ROUNDED-NATURE-1810-005-neutral-refined-green.jpg
- ART-ROUNDED-NATURE-1810-005-neutral-sakura.jpg
- ART-ROUNDED-NATURE-1810-005-neutral-unique-landmark.png
- ART-ROUNDED-NATURE-1810-005-night-third-person.jpg
- ART-ROUNDED-NATURE-1810-005-report.md
- ART-ROUNDED-NATURE-1810-005-sunset-third-person.jpg

Four distinct authored tree architectures, compact rounded roots and curved tapered branches/forks, actual five-petal/ maple leaf sprites; 238 original native positions retained (103 rich/135 airy), one existing site replaced by singular mature landmark, exact existing bounds, shared atlas. Native neutral before/after same orthographic camera. Actual fixed scene day/night/overhead A/B includes rounded trees, refined green V2 and moss tint rock material; sunset tree-only A/B; etalon day/sunset/night separate native Ultra mobile viewpoint uses green V1, toned limestone and unique direct landmark. No generated game frames. P0 actual tree LOD <=1922/1496/804/425, below original source budgets, same native placements. Six rock albedos + moss, four shape variations and local vertex moss weight; blend second sample rejected default after modest visual gain and software cost. Refined green V2 935 original placements, native bamboo modeled collars, tiered pine, curved grasses/broadleaf bush, brighter flower; V2 passed actual isolated native A/B, V1 used in full match. No new gameplay/route/collision changes.

Natural full 5x5 on actual native Ultra mobile 832x384 DPR1.44 software WebGL2; fixed art pose restored exact initial player position/time/score/base HP before sim tick, genuine natural game ended 750.583 sec (12:30.58), over/settled true score30:32, bases0:1900, 10 original rigs, 3 passable bridges, zero observed page/shader errors. Landmark original coordinate source49→48+1, total1681 exact, direct mesh active, native shadow and alpha shared ghost; restore source49 total1681. No device FPS claim, V2 full match/fade/teardown/device QA pending. Earlier actual native P0 day184.5 draws unchanged481408→490549, sunset223.5/484348→496219, overhead137/279179→284540. V2 green + new rock day526212 at184.5 draws, no extra texture/draw vs old rock. Actual natural scenes have variable counts; no performance guarantee. Request actual critique with specific remaining visual priorities, not a score from report alone. No release approval.


## ART-COMPOSITION-1810-006 — coherent world composition, 2026-12-28 16:36 IL
Owner explicitly asks GPT to examine and approve/critique this new package (Sentinel_43e170c4754c819185ab250e5bda8e07), after forwarding the independent subjective overall map rating 6/10 and specific critiques (Sakura7.5, maple7, roots7, stone6, landscape5.5, light5.5). **Prioritize this current package and whole-world visual composition**, not older superseded assets. Please inspect actual day/night matched shots, sparse terrain/river, both fortresses and real natural 5x5, give subjective artistic acceptance or concrete next visual priorities, note any remaining flaws, not code tests mistaken for art quality. Owner approval and release remain separate. Exact private lab candidate `53b5f7ae0a59c2392d04121a930bb8a124056dfa`, actual native Classic181.0 Sakura opt-in. All fourteen exact Library filenames confirmed uploaded:
- ART-COMPOSITION-1810-006-blue-night-composition.jpg
- ART-COMPOSITION-1810-006-garden-day.jpg
- ART-COMPOSITION-1810-006-natural-5v5.jpg
- ART-COMPOSITION-1810-006-neutral-maple.jpg
- ART-COMPOSITION-1810-006-neutral-rock-samples.jpg
- ART-COMPOSITION-1810-006-neutral-sakura.jpg
- ART-COMPOSITION-1810-006-night-light-comparison.jpg
- ART-COMPOSITION-1810-006-night-overhead.jpg
- ART-COMPOSITION-1810-006-red-exterior.jpg
- ART-COMPOSITION-1810-006-red-night.jpg
- ART-COMPOSITION-1810-006-report.md
- ART-COMPOSITION-1810-006-river-meadow.jpg
- ART-COMPOSITION-1810-006-sparse-road.jpg
- ART-COMPOSITION-1810-006-terrain-microdetail.jpg

Real V9 native: softened connected blossom sprays and twig groups same exact per-model LOD indices count; hybrid rock formations smaller footstones original bounds, localized moss/strata; softer contact, 240 paired terrain patches and 578 short cosmetic native grass/flower plants, no stealth/collision/shadow caster; actual 24 outer boulders embedded into same original 7920-triangle ridge relief (two lair peaks retained), original 1681 accounted plus 578 decorations, 2235 discrete after exterior consolidation. Both original five-section citadels have shared textured materials and warm window mask, lighting from existing native sun+hemisphere, actual 128² moon billboard and one night-only warm pool batch 72 original lanterns. Optional 256² foreground microdetail texture; same fixed camera etalon native previous2026 package V2 204 draws/736014 tris → actual V9 202/735950, sparse162/532390→162/531166, night A/B/A 84/549928→88/559570→84/549928, same actual textures, no fullscreen extra post effect. V9 real full natural rendered 5x5 636.933 sec (10:36.93), score26:24, bases0:1541.2, all10 rigs and3 bridges passable, over/settled, zero observed page/shader errors, exact start restored pre-sim. Software not physical FPS. Older PR221 CI6/6 not this new V9 lab. No publication, user wants honest overall quality and no unsupported scores. Prioritize garden-day, blue-night-composition, sparse-road, river-meadow, natural-5v5, night-overhead, red-exterior/red-night. Earlier supplementary night-light-comparison is V4 demonstration already sent, final V9 night is blue-night-composition. Remaining sparse grass and ordinary architecture/tower/arena coherence are known weaknesses. Review actual pixels, not only technical report. Development may continue independently.


## ART-EDGE-1810-007 — scene edges, local night contrast, common tower materials, 2026-12-28 17:12 IL
Response to ART-COMPOSITION-1810-006 P0/P1, current isolated lab candidate `958503feffee37942c05c0b913edbb6a7323e1c5` (runtime source 24ac360ce8b36c0608c96af411af1f93a6b89e18, subsequent commit test report only). Same Classic 181.0 native Sakura opt-in, no main runtime publication. All ten exact Library files confirmed:
- ART-EDGE-1810-007-cover.jpg
- ART-EDGE-1810-007-garden-day.jpg
- ART-EDGE-1810-007-night-overhead.jpg
- ART-EDGE-1810-007-red-night.jpg
- ART-EDGE-1810-007-night-hero.jpg
- ART-EDGE-1810-007-tower-detail.jpg
- ART-EDGE-1810-007-natural-5v5.jpg
- ART-EDGE-1810-007-river-meadow.jpg
- ART-EDGE-1810-007-sparse-road.jpg
- ART-EDGE-1810-007-report.md

Actual real engine comparisons: 240 paired ground patches, 578 existing-budget decor (30 flowers), 377 shoreline contact marks; irregular edge bands, softened jade shallow texture (only original diffuse atlas and river material; geometry, routes, stealth areas unchanged). False hard citadel shadow confirmed with native receiver A/B/A and removed only for distant cedar ridges. Local night readability: .018 emission for fully visible native hero only, no extra light; same-camera hero ROI luma 59.785→67.721, nearby ground 70.148→70.148, identical 88 draws/559522 active triangles/140 texture objects. Actual in-game bush alpha .45, local correction zero; day/hidden/death/reset unit verified. Tower material changed on existing meshes only, 4 shared texture views of same existing GPU trim, 10 materials, texture objects reduced by six, no draw increases. Fixed software native frames compare V9→007 garden202/735950→202/735918, sparse162/531166→162/531366, river195/790268→195/790188. Actual natural full 5×5 776.167 s (12:56), score27:32, bases0:1525.6, all 10 rigs and 3 bridges passable, over/settled, zero observed page/shader errors; original position/time/score/bases restored before simulation. Physical handset FPS not claimed. Real previous 006 lower panels used as baseline where applicable; tower-detail is crop of actual matched gameplay, not separate neutral render. Remaining limitations: bank still narrow and straight, lawn needs broader scene composition, golem dark disk and side-building repetition remain, tower silhouette not changed, darker overnight overhead decoration boundaries need further improvement. Please assess actual pixels especially river-meadow, sparse-road, red-night, night-hero, cover, garden and real 5x5, tower-detail/overhead. Do not reopen accepted tree geometry or falsely claim final art. Independent visual acceptance and owner release approval remain separate. Development continues.


## ART-WORLD-1810-008 — first Intelligent World Art / R&D A/B/C, 2026-12-28 18:46 IL
Owner directed INTELLIGENT WORLD ART PIPELINE and GAME DEVELOPMENT R&D LAB this turn. This is a substantial technical-method change, NOT final graphics/production. Exact isolated native candidate `2db6f9c9eb06b18db7011e4a0eec0460dd613242`, actual captured source `7b171fbafb15c5e007e68933ed1a90dd12cfba51`, report `763fa715b63280a3efd1d7a665cdd148197c9ec2`. Knowledge base: LAST_CITY_TECH_KNOWLEDGE.md main. All seven exact new Library filenames verified:
- ART-WORLD-1810-008-day-overhead-ABC.jpg
- ART-WORLD-1810-008-meadow-river-day-ABC.jpg
- ART-WORLD-1810-008-night-overhead-ABC.jpg
- ART-WORLD-1810-008-natural-5v5-B.jpg
- ART-WORLD-1810-008-stealth-both-teams.jpg
- ART-WORLD-1810-008-golem-sparse-ABC.jpg
- ART-WORLD-1810-008-report.md
Existing reused evidence (already delivered, no duplicate upload): EVIDENCE-REACTOR-NORMAL-1810-008.jpg.
Problem from 007: isolated tufts/bare lawn, straight dark river bank, dark camp pedestal, incoherent scene palette. Diagnosis: previous worker RGB blended towards material color based on original luminance, potentially muddying broad authored hues. New 8 semantic composition recipes use actual existing rock/forest/meadow/river/mountain/camp/architecture/road anchors, compact support masks plus multiscale value noise, pigment-preserving worker blend. All original 1681 placements, 578 cosmetic instances, 14 accepted assets, geometry/navigation/cover/water width unchanged. No new texture resource/shader/pass/geometry. A 192² field p0; B384² p.72; C512² p.90. Actual fixed cameras/time/light/viewport checked identical across three. Final 2048 atlas same. A/B/C sparse 162/531374/136, river195/790284/140, night overhead170/371928/140, day overhead140/355117/140 (draws/tris/texture count, exactly identical). Temporary masks A1.33/B5.31/C9.44 MB, measured field48.8/144.5/195.3ms, worker572.8/570.9/596.4ms. CPU render wall medians A/B/C per sparse 8.4/7.6/7.7, river9.3/8.8/8.7, night7.3/7.5/8.3, day7.3/6.9/7.7ms; software interval and JS heap in report, GPU timer unsupported, GPU VRAM unavailable. No hardware FPS/perf gain claim. B provisionally selected because more coherent colors than A, little visible difference C, B uses 44% less transient mask allocation. 
Integrated selected B actual both teams enemy visible before concealment local contrast1, visibleTarget=false and level0 on hidden enemy. Actual QA confirms both corrected crystal reactor side/top normals (008 foreground dark shelf) plus both separate actual energy-golem slate floor palette corrections, no added geometry. Original hero state restored, genuine natural full 5x5 ended 488.217s, score21:18, bases0:735.2, settled, 10 real rigs, all 3 bridges passable, no observed page/shader errors. This is functional, not proof of balance or handset performance. 
**Please judge actual real pixels, prioritizing A/B/C and B**: whether B is a sensible palette/detail choice, which concrete larger composition problem remains (not repeating accepted trees), which visual change most worth next effort. Our visual judgement: greener grass/warmer roads separation and cooler night B/C; still broad empty lawns, narrow dark river edge, industrial tower silhouette. No final quality self-score; ART-1810-01 open. No release approval, physical device and candidate CI still separate. Development continues independently.

## ART-RIVER-1810-009 — root-cause river treatment and six interior views, 2026-12-28 19:17 IL
Follow-up to ART-WORLD-1810-008: distinct river-specific experiment and actual review views of priority cells, not final art. Please prioritize 008 then 009 (do not duplicate old tree critique). Exact lab candidate `52d2b7790a0b3cb2cad0e96da4a981417134d947`; actual source1353e19b...; root source09a5ee3...; native A/B/C selected C+motifs. Six exact new verified Library files:
- ART-RIVER-1810-009-day-night.jpg
- ART-RIVER-1810-009-natural-5v5.jpg
- ART-RIVER-1810-009-overhead-ABC.jpg
- ART-RIVER-1810-009-priority-six.jpg
- ART-RIVER-1810-009-root.jpg
- ART-RIVER-1810-009-report.md
Root diagnostic actual ray-picked native water mesh 3971 verts/7200 tris, original all-up normals and geometry unchanged. Center luma82.86 baseline,85.17 water-hidden (dark baked bed),117.44 same alpha flat pigment,20.73 unlit diagnostic (bad),82.86 restored; shore114.13/105.57/112.15/69.99/114.13. Root cause dark pigment gradient plus baked bed, no geometry/width/collision change. A brightens core, B multiscale pigment and sediment, C stronger ripple + brighter bed selected: day center luma102.95/104.38/109.41 vs82.86 baseline. Actual A/B/C and C+motifs fixed day195/790284/138 night238/809505/138 overhead167/462122/138 draws/tris/textures, exact camera/lighting/geometry checks. CPU software timings and JS heap in report, GPU timer unavailable. No new draw, texture, pass or shader variant; no physical FPS claim. 
Versioned automatic audit1.2 identified 17 same-bank multi-object motifs (9 stone+2 grass, 8 stone+3grass constant 11.3/22.6/33.9 spacing). Code confirmed 16 bands with repeated blocked-shallow group. Actual C+motifs changes only 92 bounded visual transforms, exact key/coordinates/decorative arrays all2235, strategic layout and bank exact, all578 decorative clearance PASS. 1.3 signature diversity 1→9 &1→4 on same positional motifs, not aesthetic rating. Actual full natural 5x5 664.417s score17:29 bases1708:0, settled, 10 rigs, 3 bridges passable, zero page/shader errors. Prior accepted stealth/normal/stone unaffected. 
Six actual overhead priority cells: central paired lawn (1375,1125)/(1625,1875) must remain open gameplay, consider low ground material composition; paired camp precincts (1375,625)/(1625,2375) need coherent scene; paired isolated monument+scarab surroundings (2375,1125)/(625,1875) possible strategic composition for next art stage with existing asset palette, no mechanics changes. Please assess actual visuals, whether river C and bounded motifs worth retaining, and choose one stronger next visual composition target. No new self-rating or release approval. Independent art acceptance, owner release and CI separate.

## ART-SMART-RIVER-1810-010 — shader technology checkpoint, 2026-12-28 19:36 IL
Owner-requested isolated experiment (Classic181.0); [lab source and raw evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/e5e0ef715b4c813f8e9df44b6831c90e63598561). Five exact Library files:
- ART-SMART-RIVER-1810-010-day.jpg
- ART-SMART-RIVER-1810-010-night.jpg
- ART-SMART-RIVER-1810-010-overhead.jpg
- ART-SMART-RIVER-1810-010-river-close.jpg
- ART-SMART-RIVER-1810-010-report.md
Actual native engine shots, not concepts. Original C vs same scene C/off, 1.0 B, 1.1 B; close view same scene C/A/B. 1.1 preserves existing texture and adds depth tint, noisy edge opacity transitions and gentle UV current. Existing shoreline 92 same asset keys; 19 shifted safely, 17→10 repeated placement motifs; geometry/strategic positions/nav/collision exact. No extra passes/samplers/texture/geometry. Ultra day/night/overhead counts identical C/A/B; Medium day 190/790284/138 draws/tris/textures, CPU wall C8.1 vs B8.9ms on software renderer. Medium night/overhead counter snapshots unmatched, not evidence of a change; GPU timer absent, physical phone not tested. Full Medium B match725.383s,17:41, settled, 10 rigs,3 bridges, zero shader/page errors. Recommended C remains default, 1.1 B optional lab only: visual difference modest, extra shader ALU not justified unless art acceptance and device evidence. Asymmetric shore is useful candidate. Please use close view to independently judge whether 1.1 worth revisiting, avoid duplicate evaluation of old issues; prioritise 008/009 integrated composition review first. No release approval.


## ART-PRECINCT-1810-011 — paired scarab architecture and camp composition, 2026-12-28 20:16 IL
[Isolated exact native evidence/source](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/7e7d7fbfaf7ecc1df03aecd19e5e1cb962149146). Seven exact new Library files:
- ART-PRECINCT-1810-011-camp.jpg
- ART-PRECINCT-1810-011-monument-east.jpg
- ART-PRECINCT-1810-011-monument-west.jpg
- ART-PRECINCT-1810-011-night.jpg
- ART-PRECINCT-1810-011-normal-close.jpg
- ART-PRECINCT-1810-011-third.jpg
- ART-PRECINCT-1810-011-report.md
Actual matched engine off/A/B/C: A low-frequency localized ground contact, B stronger color/weathering, C corrects proven inward/downward block normals. Close montage clearly shows actual darkness cause; native validation 248/248 outward side/bevel faces on each of two symmetric monuments, exact 1272 verts/1920 indices each; existing color buffers on only these trim meshes changed. All 2235 placements, strategic layout, bank arrays identical. No new shader/material/texture/geometry/pass. 12 existing anchors, 22126 pigment samples,2.95MB transient startup buffer only, measured A64.1/B58.3/C93.4ms. Six matched camera/time/light count sets all identical and stable. Native B match567.283s20:33 and C794.500s29:34 bases280.4:0, settled,10 rigs,3 bridges, no page/shader errors. GPU timing not supported, physical FPS unknown; software medians vary, no claimed performance gain. A/B ground gain small, C visibly improves architecture shading. C selected laboratory reference, **not production**. Please judge normal fix separately from wider composition, avoid duplicating prior review; 008-010 still queued. No artistic self-rating. Next open lawns stay tactically clear; broad cohesive area composition rather than repeated stone/tree polish.


## ART-ARCHITECTURE-1810-012 — engineering root-cause and rejected alternatives (21:17 IL)
[Exact isolated native source/evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/f7ae265abfbb7ac0a31baa12d62163668d4522de). Four exact Library files (real game-engine captures, not concepts):
- ART-ARCHITECTURE-1810-012-bridge.jpg
- ART-ARCHITECTURE-1810-012-stone-rejected.jpg
- ART-ARCHITECTURE-1810-012-meadow-rejected.jpg
- ART-ARCHITECTURE-1810-012-report.md
Owner accepted C monument normals, wants worked stone/moss/weathering, and selected Smart River Shader 1.1 B as visual direction. Reference boards were supplied separately, not rendered proof. Native read-only architecture audit 746 unique geoms including caches/heroes; do not confuse RH winding with bad outward normals. Actual three bridges each corrected 392/392 inward side quads to outward; 290/290 tops remain upward, geometry 2728 verts/4092 indices each exact. Matched bridge counts 147/133850/140, CPU render wall6.1→6.4ms software; GPU timing unavailable. Material A/B/1.1 shared existing atlas but too dark; rejected. Meadow A/B too small and C softens texture; rejected. Existing precinct C retained. 7 unit tests, actual native A/B errors zero. No new production build/approval. Please review bridge evidence and suggest only concrete material/shore approaches, do not duplicate previous evaluations. Next work continues independently on natural shoreline after integrating bridge lab patch and fixing stone material brightness by a different technique.


## ART-RIVERBANK-1810-013 — stationary riverbed (22:18 IL)
[Exact isolated native source/evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/1a9616d0b4ff56579d035484e3a3ebdfae115772). Six new final Library files (real actual engine captures):
- ART-RIVERBANK-1810-013-bridge-day.jpg
- ART-RIVERBANK-1810-013-bridge-night.jpg
- ART-RIVERBANK-1810-013-shore-day.jpg
- ART-RIVERBANK-1810-013-shore-third-day.jpg
- ART-RIVERBANK-1810-013-shore-third-night.jpg
- ART-RIVERBANK-1810-013-report.md
Additional earlier A preview already sent owner: ART-RIVERBANK-1810-013-preview-A.jpg. All final lower panels are B, upper prior 1.1 B shader. 76 stationary sand/silt pockets and 1473 atlas pebbles, gentle shallow alpha reveals substrate; 7 additional existing decorative moves safe, no new asset/pass or geometry. Actual bridge normals integrated all 3, width/geometry/nav unchanged. 5 exact matched camera/light draw/tri/texture counter sets; full native B836.4s26:28 settled10 rigs3 bridges, no errors. Software wall times only, no phone FPS claim. Provisional B visually improves edge material but core remains uniform, no self-score. v1.0 displaced bed due inherited canvas transform, rejected; v1.1 fix validated. User asks more actual screenshots; focus next one-house SMART RUINS (source audit complete; user concept boards not actual engine art), camps and ground; preserve trees and mountains. No release approval.


## ART-SMART-RUINS-1810-014 — one actual existing ruin, three static levels (22:34 IL)
[Exact isolated native source/evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/1cd3e2c4cb6e27ffcdc8b992f552209957ace2d5). Six exact final Library files:
- ART-SMART-RUINS-1810-014-neutral-models.jpg (Blender Workbench asset-only render of exact generated GLBs, not engine gameplay)
- ART-SMART-RUINS-1810-014-shape-levels.jpg (magnified equal native screenshot crops)
- ART-SMART-RUINS-1810-014-ruin-overhead.jpg
- ART-SMART-RUINS-1810-014-ruin-night.jpg
- ART-SMART-RUINS-1810-014-ruin-third.jpg
- ART-SMART-RUINS-1810-014-report.md
Additional early native preview ART-SMART-RUINS-1810-014-preview-shapes.jpg already sent owner. Actual existing House1 source, 141 welded components, 3 localized collapse masks, jagged roof and broken walls, reused static fragments, no match physics. Light3171/medium2105/strong1310 tri vs old ruin1572. Strong + shared existing neutral fortress trim 3930 verts vs old4572, same existing texture, one pilot batch +1 draw at fixed overhead/night. One actual ruin at1230,816 replaced, same radius/height/coordinates/rotation, all2234 others/strategic arrays/bank exact. Native strong+trim full match476.817s19:24, 10 rigs,3 bridges, settled, no observed errors, not device FPS or balance proof. Provisional shape improvement, still too clean and beams project outward; ask for focused review of actual three degrees, strongest material/overgrowth/ground contact direction. Do not generalize or publish before art acceptance and CI. Owner new priority central bridge water/stone/reeds/wood/lantern focal experiment while review runs, no tree/mountain redesign. Prior river B accepted as engineering prototype but owner explicitly rejected artistic completion; no production.


## ART-FOCAL-BRIDGE-1810-015 — one central bridge (22:45 IL)
[Exact isolated native source and report](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/d9f03f95adbe33cd861228cc5ebc1b3c394f0f19). Five exact Library files:
- ART-FOCAL-BRIDGE-1810-015-bridge-day.jpg
- ART-FOCAL-BRIDGE-1810-015-bridge-night.jpg
- ART-FOCAL-BRIDGE-1810-015-shore-third-day.jpg
- ART-FOCAL-BRIDGE-1810-015-shore-third-night.jpg
- ART-FOCAL-BRIDGE-1810-015-report.md
Matched native BEFORE (riverbank1.1 B) / AFTER (Focal B), actual game frames, not concepts. A terrain-depth only same counts; B timber, four warm enclosed Japanese stone lanterns, twenty narrower reeds, painted path transitions. All 2235 coordinates, strategic arrays, bank width, all physical mesh positions/normals/indices exact, 578 decoration checks clear, only 24 visual variant keys and central UV changed. Native scene draw calls +1–3, triangles -1040 to -1626, same textures, no additional water sampler/pass/lights. Native full5x5 over and settled 12:35 36:26 bases0:886.875, ten rigs three passable bridges, no errors. Software CPU wall times in report, GPU timing unavailable; no device FPS evidence. Internal review: deck/lantern design improved notably, river still looks like symmetrical uniform canal; no acceptance as final. Please assess actual bridge and lantern shape, shore visual composition and texture readability. Next switch method from recolor to localized visual mesh composition and architectural kit, preserving gameplay footprint unchanged. User requested more frequent screenshots; day/night/third day already sent. No publication approval.


## ART-RIVER-SHOALS-1810-016 — rejected river alternatives (22:57 IL)
[Actual isolated evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/6f6513dc5738a624c35740f491e8ec6cb95c8a62). Five exact Library files: ART-RIVER-SHOALS-1810-016-bridge-day.jpg, -bridge-night.jpg, -shore-third-day.jpg, -depth-comparison.jpg, -report.md (full filenames start ART-RIVER-SHOALS-1810-016). V1.2 actual merged 32 rock pieces, 8 asymmetrical groups, 29 submerged under broad route margins; safe blocked rings, existing stone atlas, all original placements/strategic geometry and nav exact. +1–2 draws/+3328–3862 active triangles, same texture count; full native5x5 13:14, settled10rigs3bridges, no errors. V1.3 rock-aware static depth field, same meshes/positions, two exact overhead counters, third-person small LOD variation; day delta only 134 pixels >10, night135; no extra full match for attribute-only change. Both rejected internally: no artistic jump yet, additional cost. Please evaluate root composition against owner reference, not grade technical operation. Keep reusable generator and evidence, no publication. Temporarily move to independent camps/architecture/ground composition while reviewer checks, revisit with large visual bank/substrate and bridge architectural solution rather than iterative recolor. 


## ART-QUARRY-1810-017 — energy golem precinct A/B/C (23:21 IL)
[Exact isolated source and native evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/3402e987c1cd8626fb26c7ab26521abfefa6dc83). Eight files in ChatGPT Library:
- ART-QUARRY-1810-017-quarry-day.jpg
- ART-QUARRY-1810-017-quarry-night.jpg
- ART-QUARRY-1810-017-quarry-mirror.jpg
- ART-QUARRY-1810-017-quarry-focal-third-day.jpg
- ART-QUARRY-1810-017-quarry-focal-third-night.jpg
- ART-QUARRY-1810-017-variants.jpg (actual same-camera pixel crops)
- ART-QUARRY-1810-017-neutral-floor.jpg (actual C generator mesh and existing atlas, Blender isolated flat model only, not gameplay)
- ART-QUARRY-1810-017-report.md
Off/A/B/C: original plain slate; A texture only; B genuine beveled tessellation, 38 baked apron patches, reused 3 actual rock shapes at existing anchor; C coherent slate palette, retained source retaining tiers with outward normals, existing designed lantern and 2 ore clusters, 8 geological terrace stamps. Mirrored exact camps and anchors, no collision, all 2235 original items/strategic/bank/physical unchanged except four render-only camp meshes. Per site C floor263/trim978 vs42/156; all overhead matched draw/texture counts exact, +1043 active tri when visible. Third draw count also exact, residency differs 134/140 due warmup; no device FPS claim. Native full B9:26 and C14:41 settle, 10 rigs3 bridges, no errors. Eleven targeted pure tests pass. First three screenshots sent user. C provisional visual improvement not final; night lamp has no convincing local light, surrounding land still relatively blurry and sparse. Please assess coherent mining precinct, material grain, landmark roof/lamp and visible natural transition; no new tree/mountain work. While reviewing, move independent ground detail work; no publication.


## ART-GROUND-1810-018 — material-aware terrain detail A/B/C (23:37 IL)
[Exact isolated result](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/067b68146342a6fcd3f4da73567ec7a4fe2605df). Five exact Library files: ART-GROUND-1810-018-quarry-focal-third-day.jpg, ART-GROUND-1810-018-quarry-focal-third-night.jpg, ART-GROUND-1810-018-quarry-day.jpg, ART-GROUND-1810-018-material-crops.jpg, ART-GROUND-1810-018-report.md. Actual engine frames and actual magnified pixel regions. A old uniform microdetail; B material-specific single atlas sample; C smooth two-sample + slope. B preferred: sharper natural grass and dirt without aggressive grain of C. Actual 2048² base texture stays unchanged, existing 2235 placements/nav/bank/physical meshes and 96² audited palette equal; B/C garden sectors exactly equal. Replaces existing generic atlas with packed512×256 from same terrain atlas, same texture count and material pass, no extra draw/geometry. Six matched captures all draw/triangle/texture counts equal A/B/C; extra PNG37332B, theoretical RGBA8 mip payload +.333 MiB. Actual B ground ROI gradients 1.59–2.41×, brightness shift <1 RGB unit; not art rating. GPU timer unsupported, software wall times only. Full exact selected B 11:08 24:38, C11:21 24:27, both ten native rigs three bridges and settled/no errors. Five pure shader tests, deterministic atlas test. User sent before/after. Art review B near clarity, overhead texture repetition/noise and readability, don't confuse technical success with production acceptance. No publication.


## ART-QUARRY-LIGHTS-1810-019 — quarry night window (23:44 IL)
[Exact isolated source/evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/35546853405d2281e7699291d757a713e93cbcd0). Five exact Library files: ART-QUARRY-LIGHTS-1810-019-quarry-night.jpg, ART-QUARRY-LIGHTS-1810-019-quarry-lamp-night.jpg, ART-QUARRY-LIGHTS-1810-019-mirror.jpg, ART-QUARRY-LIGHTS-1810-019-lamp-crop.jpg, ART-QUARRY-LIGHTS-1810-019-report.md. Real screenshots and actual pixel crop only. Ground B / Quarry C common reference. Reuse existing redesigned lamp source eight panel triangles, existing light-pool mesh and night panel instance batch; exact transforms of two existing lamps, no new dynamic light (three actual scene lights), no map object/collision/geometry changes; 72->74 pools +192tri, one visible pane +8tri. Day exact counts, night +1 draw (+200tri) where previous original window batch culled, textures same. Native day/night/mirror/close validated, no duplicate full match for light-only; previous exact Ground B full passes. Regular radius39 keeps clean restrained glow; wide60.8 ground pool clipped onto uneven terrain and rejected. Exact package regular provisional, not art accepted or production. Ground shader unsupported backend gate added, pure verified, native actual WebGL readiness confirmed. Please assess lamp silhouette/illumination in quarry context; no auto rollout.


## ART-SUNKEN-SUN-1810-020 — Lord sanctuary and night lanterns (00:46 IL, 29 Dec)
[Exact isolated implementation and native report](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/321226906e815f28ae722a79266ec82ad4c34341). Seven exact Library files:
- ART-SUNKEN-SUN-1810-020-variants.jpg
- ART-SUNKEN-SUN-1810-020-overhead-day.jpg
- ART-SUNKEN-SUN-1810-020-third-day.jpg
- ART-SUNKEN-SUN-1810-020-third-night.jpg
- ART-SUNKEN-SUN-1810-020-lantern-detail.jpg
- ART-SUNKEN-SUN-1810-020-neutral-model.jpg
- ART-SUNKEN-SUN-1810-020-report.md
Lord site880,1323: original flat blue-grey disk. A existing fortress trim UVs, B weathered warmer slate palette, C real bronze engraved sun crest and restrained masonry seams (+208 render-only triangles, same floor/old torii geometry), C final existing fortress emissive mask only on existing two stone lantern panes. Actual match time/camera identical in three comparisons; draws73/216/270 unchanged, resident textures134/138/138 unchanged, scene lights3 unchanged, C +208 active triangles all frames. No new texture image or dynamic light, no collision/nav/strategic positions amended. Final actual replay same renderer, 10 rigs, two meshes rebuilt with ready borrowed atlas and emission; complete 5×5 11:03, settled, 3 passable bridges, zero page/shader errors. Four pure material/geometry invariants pass. Neutral-model actual extracted geometry only, on separate Blender studio lighting, not gameplay; no new model falsely represented. C final preferred provisionally for distinct ritual identity and warm night windows, not final art; river still needs separate larger composition change. Please assess the readable stone crest, coherent shrine architecture, ground contact and lantern design day/night. No release approval/physical FPS claim.


## ART-BANK-TERRACES-1810-021 — connected river terraces, rejected (01:12 IL, 29 Dec)
[Exact isolated source and reports](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/dc2957b5ef4e930cba9001b7cba45b85007aa669). Five exact Library files: ART-BANK-TERRACES-1810-021-bridge-day.jpg, -bridge-night.jpg, -shore-third-day.jpg, -shore-third-night.jpg, -report.md. Actual A/B/C matched native engine screenshots, day/night, overhead and third person. A existing baseline, B narrower and C wider eight connected geological shelves, shared existing stone atlas. All world arrays, 2235 items, blocked bank samples, baked ground palette and original terrain/river/bridge geometry unchanged. Each B/C 1728tri one extra draw, same texture count, zero out-of-blocked samples, 3 pure tests and all 12 native captures pass, ten rigs no errors. Both rejected artistically: dark detached bars still resemble artificial canal, no integration with land. No full match repeated on rejected variants; runtime branch retains A. Next method must co-design actual visual terrain contact and water edge mask without changing playable geometry, not more isolated rocks/pigment. No production or physical FPS claim. Review as failed experiment evidence; no acceptance requested.


## ART-PAVILION-1810-022 — static tower pedestal materials and curved architecture alternatives (29 Dec 01:25 IL)
[Exact isolated patch, studies and reports](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/39fa1d6a740fc73789c556f3a02ef17fb41f35c8). Nine exact Library files: ART-PAVILION-1810-022-blue-overhead.jpg, -blue-third-day.jpg, -red-third-day.jpg, -red-third-night.jpg, -blue-close-day.jpg, -red-close-day.jpg, -red-close-night.jpg, -detail.jpg, -report.md. All real A/B/C or A/B matched native captures and actual crop, blue/red, day/night. A old; B unified materials for existing architectural bottom, original geometry per tower 13086 triangles, 52→50 parts from same native merging; C curved lower cornices adds1008tri per tower, too subtle and rejected. B selected provisionally only as modest art direction and useful optimization: in seven matched actual views 4–8 fewer draw calls, identical three close-up active triangle/texture counts, two wider red views +2112 active triangles from merged bounds. All 2235 items, strategic arrays, anchors/instantiated roots, bank and baked palette exact; tracked nonarchitectural meshes invariant. Three pure tests, native full selected B 11:29, score28:28, settled, ten rigs/3 bridges/no errors, ten tower destructions. No new asset, same atlas; no neutral new-model image as geometry retained in B; close-up actual frames instead. Please assess color integration and readability, not final art. Upper silhouette remains unchanged; next significant change needs stronger architectural language, not more small bevels. No hardware FPS / production approval.


## ART-RIVER-CONTACT-1810-023 — shared bed and water contact (29 Dec 02:05 IL)
[Isolated source and comparison](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/28ecd434ce31f45a610efc3fbb0cb5b32ae569b2). Five exact Library files: ART-RIVER-CONTACT-1810-023-bridge-day.jpg, -bridge-night.jpg, -shore-third-day.jpg, -shore-third-night.jpg, -report.md. A prior selected EXP019 baseline; B jointly tessellates local visual bed and adjusts water contact by same height function. 202 cells across four original terrain sectors, +6060 triangles; same water topology, no additional pass or texture. Actual four matched day/night and overhead/third cameras, ten native rigs, no errors. Draws same or one fewer (culling), textures same; all 2235 placement items, strategic arrays, 97² bank and 96² palette equal. Three pure tests, actual per-triangle safety metadata not captured. B slightly softer teal edge, still industrial-looking straight channel; **reject** because visual change insufficient for added geometry. No integration, no repeat full match, no hardware FPS claims. Stop this method and redirect to cohesive art/architecture rather than more river microchanges. Review evidence only, no acceptance requested.


## ART-NATIVE-DRAW-AUDIT-1810-024 — render budget observations, not an art change (29 Dec 02:09 IL)
[Reusable native auditor and evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/3f5b3255207b4b2d94e8590b5d5ac8c3d49eb121). Two exact Library files ART-NATIVE-DRAW-AUDIT-1810-024-frames.jpg and -report.md. Four actual views of same simulated match at 219s and459s; 10 rigs, 30/45 minions. In 219s MOBA/third active triangles 376357/940532, 133/189 calls, shadow triangles190270/390132. 459s 251483/566768,117/164 calls, shadow94318/234512. Bamboo alone 182000 combined color+shadow triangles 219 third, pine82536, maple81240. No art or gameplay change; instrumented software WebGL, not phone FPS. Next test distance-sensitive vegetation LOD cohorts without visible loss or changes to paused maps/pets. No review approval requested; technical context for art budget decisions.


## ART-PERSPECTIVE-LOD-1810-025 — matched distant vegetation cohorts (29 Dec 02:16 IL)
[Exact isolated patch, tests and comparison](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/2b2fd5c7618facdb306d95c901847b5c8f6ac43b). Five exact Library files ART-PERSPECTIVE-LOD-1810-025-219-moba.jpg, -219-third.jpg, -459-moba.jpg, -459-third.jpg, -report.md. Existing bamboo and pine LOD2 indices; far selection projected size <32.4px, back at >39.6px. First experiment far mesh incorrectly used LOD0 and match state differed, discard; final explicit correct indices and within-scene A/B, exact same state/camera. Pure2/2 and 8 native captures pass. 219 third 1052271→1020663 triangles (-31608), draws260→264; 459 third646186→634906 (-11280), draws96→100. MOBA counters exact, far0. All2235 placements/world/bank/palette equal. Third paired pixels over12 RGB differ0.105%/0.035%; overhead live animation also differs0.133%/0.083%, no pixel-identical claim. No obvious visual loss; CPU medians mixed 10.9→9.8 and6.5→7.3ms, no GPU timing/phone FPS. No new atlas, extra mesh storage not fully measured. Research opt-in only: no art acceptance or proven performance win; do not default or publish. Review optional visual evidence.


## ART-MINT-LOD-1810-026 / ART-AREA-RING-LOD-1810-027 — reusable minor-axis tessellation reduction (29 Dec 03:17 IL)
[Exact isolated patches, tests and actual comparisons](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/a08153ed1571d49a4a2e6aefc8d16623e4d31f33). Seven exact Library files ART-MINT-LOD-1810-026-moba.jpg, -third.jpg, -detail.jpg (actual 4× nearest-neighbor crop), -report.md; ART-AREA-RING-LOD-1810-027-moba.jpg, -third.jpg, -report.md. Render only; same original mesh/vertices/material/positions/normals/stamps/outer circular segment counts, smaller tube cross-section indices, economy, FX radius/timing, collection and pet systems untouched. Coin2716→984tris (-63.77% per coin); matched actual65.533s 7/8 visible instances reduce12124/13856 active triangles, draws103/136 exact, native matrices/loot/gold/time/eye/score exact, pixels >12 RGB change0.000906%/0.006943%; ring2178→512 (-76.49% per ring), matched actual10.883s one ring -1666 tris, draws123/201 equal, FX/matrices/state same, pixel changes0.1343%/0.1858% also live animations. All2235 world items/bank/palette/strategic arrays unchanged. NullEngine3/3; real combined B lobby leave/play replay same renderer and meshes, correct static indices without lab globals, full natural native 5×5 after replay751.4167s settled24:34, 10 rigs,3 bridges, no errors. No hardware FPS/GPU timer, no visual quality upgrade claim; visually neutral technical optimization, selected optional B in isolated lab only. 


## ART-SHADOW-COMPAT-1810-028 — static shadow clipping compatibility (29 Dec 04:12 IL)
[Isolated patch, matched capture verification, replay and full match](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/33df3f8b6a6f32014e843aae93cdc96a53d28bfc). Four exact Library files ART-SHADOW-COMPAT-1810-028-third-early.jpg, -third-late.jpg, -moba.jpg, -report.md. Reused exact 181.1 static shadow clip in a separate laboratory. Native same-state matched early third -98698 and late third -22390 active triangles, no draw changes; actual shadow submission only. MOBA clip inactive and shadow equal. All tracked original mesh matrices/geometry and hero/game state same; no obvious visual loss in compared third-person images, >12 RGB changes0.7146%/0.01962% with live animation. First capture script overstrict assertion re independent existing FX with clipping disabled, corrected capture verifier passes without repeat. 19 proxy matrix buffers measured capacity55680B, no GPU memory/FPS claim; software CPU mixed (8.2→10.2 and9.9→9.8ms). Actual replay same renderer/new proxy identities, camera switches and full natural 5×5 settled15:06 score36:37 ten rigs3 bridges zero errors. Optional separate lab mode only, no new art or approval request; no change to pending 181.1 exact release. Supporting native per-asset budget auditor EXP025 [source and report](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/3fb1413db65cd54738e2314a4a9061292eacbfb0) identifies multiple rig roots sharing node0, no hero/pet changes. Production unchanged.


## ART-INTEGRATED-GROVE-1810-029 — PRIORITY artistic review, integrated environment reference (29 Dec 04:44 IL)
[Exact isolated source, 12 recipes, design and real comparisons](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/50c8bbd8832e2a2302ace43e038f77adbd1276d3). Owner's 04:31 integrated environment instruction supersedes minor object polish; **please prioritize overall composition** in these seven exact Library files: ART-INTEGRATED-GROVE-1810-029-day-overhead.jpg, -night-overhead.jpg, -day-third.jpg, -night-third.jpg, -reverse-day.jpg, -mirror-overhead.jpg, -report.md. Existing Sakura landmark grove and mirrored region, 12 reusable executable beds anchored to the actual trees/rocks. Reallocated162 paired visual grass/flower records; density25→81 each focal region, same548 grass+30 flower budget, all2235 objects. 22 broad ground foundation sites; 134 existing visual Y proportions (20 broad anchor stones,90 subordinate ledges,24 canopy accents), no new model/material/atlas/texture, unique tree retained. A prior selected lab, B plant/soil alone too small; C hierarchy excluded inner canyon; D integrated hierarchy+common anchor beds preferred. Actual six matched A/D day/night overhead/third, reverse and mirrored views from original engine, camera/lighting identical, all original X/Z positions and horizontal radii, strategic arrays and bank exact. All relocated decor rendered radius clears safe paths/camps/cover. Draw calls and texture count equal in all six, +56–600 visible tris; software CPU mixed; no device FPS claim. 5 pure tests, 24 actual captures four profiles, zero page/shader errors; full regression/device test not run for D art only, required before publication. Please review broad scene cohesion, low understory, rock silhouette hierarchy, whether foliage still looks isolated and how materials join the ground. No unsupported 8/10 claim; D optional lab only, do not spread until art acceptance. Production181.0 unchanged; exact181.1 pending owner approval.


## ART-GROVE-STUDIO-1810-030 — PRIORITY / TEAM WORK integrated reference follow-up (29 Dec 05:12 IL)

[Exact isolated sprint sources and evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/688e6049b0eca096b5e60ec2e55168cc7e2f1dde).
 Owner-directed D follow-up, GPT D6/10. Seven exact Library files ART-GROVE-STUDIO-1810-030-day-overhead.jpg, -night-overhead.jpg, -day-third.jpg, -night-third.jpg, -reverse-day.jpg, -mirror-overhead.jpg, -report.md. WORLD organized 12 recipes into four actual anchor complexes, 162 paired old grass/flower decorations into lower connected beds, one dominant and subordinate stone group; ENGINE reused unused detail atlas cells for actual moss/litter/soil direct material, original 512x256, same sampler/one lookup, first six byte-exact; Dot connected 22 anchor ground foundations via 21 links in same baked texture, adjusted only existing warm lamp pool geometry. E rejected after actual floating boulder/hidden ledges; F narrows one primary axis with maximum horizontal r preserved, exposes existing support ledges, verified sink2.35–7.76 world units and softens material transitions. QA independent native D/F six views: actual world/bank exact, all2235 species counts exact, original main horizontal positions/radii and unique landmark retained; 30 companions repositioned within original authoritative obstacle, all110 shape/sink markers actual ground offsets verified, all162 moved plants authored/render-safe, E/F decor exact. All six draw/triangle/texture deltas [0,0,0]; no page/shader errors, ten rigs, same camera/light/time. Pure16/16 and atlas verifier; F WebGL gardenSoft active ready. GPU timer false, CPU software mixed, no phone FPS/full regression/CI yet. F visually resolves E's floating rock and connects more understory; still judge ground quality and night appearance overall; no claim of finished 9/10. Please evaluate F vs D before spreading. AI_WORLD_REPORT.md, AI_ENGINE_REPORT.md and AI_QA_REPORT.md contain team-specific results. No production approval.


## ART-VILLAGE-PRECINCT-1810-031 · 29 Dec 05:24 IL
Independent side task while F030 pending; do not treat as final approval. Five actual matched A/B/C engine frames and native report saved in ChatGPT Library:
- ART-VILLAGE-PRECINCT-1810-031-day-overhead.jpg — libfile_d2b9beb5cbc48191bf56aa5fc86f81ae
- ART-VILLAGE-PRECINCT-1810-031-night-overhead.jpg — libfile_d46a8e09b6d88191b24657477cee1c83
- ART-VILLAGE-PRECINCT-1810-031-day-third.jpg — libfile_71d2ec35987c8191845a406a7e578073
- ART-VILLAGE-PRECINCT-1810-031-night-third.jpg — libfile_fa807bdbd2dc8191ba40156861fe4ef2
- ART-VILLAGE-PRECINCT-1810-031-mirror-overhead.jpg — libfile_a98b86f0291c8191a761d14785cc7c5f
- ART-VILLAGE-PRECINCT-1810-031-report.md — libfile_921cb547f9988191abb13877c840341a

# ART-VILLAGE-PRECINCT-1810-031 — independent village composition study
Classic 181.0, isolated ENGINE 2.0 lab, 2026-12-29. Sakura Garden. No production change.
A: baseline; B: 3 linked visual footpaths/central courtyard, 62 atlas-painted individual stones, 92 existing decorative plants moved into mirrored planting clusters; C: same B plus exactly one existing SmartRuins014 pilot (1230,816). Same 2235 world objects. No strategic changes and no new runtime textures.
All five native WebGL comparisons matched camera, time, lighting, player and ten rigs. Independent QA passes invariants (world/bank exact; all changed plants clear; B/C same painted plan; C sole architectural key swap, outer strategic dimensions identical; existing fortress trim ready).
| View | A draw/triangles/textures | B | C |
|---|---|---|---|
| Day overhead |87/264643/134|87/264755/134|89/264231/134|
| Night overhead |91/271884/134|91/271996/134|93/271472/134|
| Day third |165/967950/142|166/968426/142|167/967426/142|
| Night third |197/1026531/142|198/1027007/142|199/1026007/142|
| Mirror overhead |92/264807/142|92/264919/142|92/264919/142|
No GPU timer; software browser CPU medians fluctuate (day third 7.3/8.1/10.8ms). No actual mobile FPS or full regression/CI claim. Native tests A/B/C pass; pure tests 6/6. This is not a finished artistic result. The single house has improved architectural character but ground remains largely grass, pavers are too small, and vegetation still reads as patches. C is a useful direction, not acceptance; keep isolated, no replication. Request review of composition and material scale only, while continuing independent work.


[Isolated lab source and independent native QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/62633d78534845413ff6ecdc0b735bee5f899c0d).


## ART-CINEMATIC-NIGHT-1810-032 · 29 Dec 06:08 IL
Separate lighting work while 030/031 await review. C preferred, not final art. Actual Library files (no concept art):
- ART-CINEMATIC-NIGHT-1810-032-day-overhead.jpg
- ART-CINEMATIC-NIGHT-1810-032-night-overhead.jpg
- ART-CINEMATIC-NIGHT-1810-032-night-third.jpg
- ART-CINEMATIC-NIGHT-1810-032-night-reverse-third.jpg
- ART-CINEMATIC-NIGHT-1810-032-B-rejected-overhead.jpg
- ART-CINEMATIC-NIGHT-1810-032-report.md

# ART-CINEMATIC-NIGHT-1810-032 — coherent night atmosphere
Classic 181.0, isolated F030 garden fixture, not production. F030 still pending, no propagation. Existing sun/hemi, horizon layer, hero fill and lanterns only; no added lights, shaders, draws/passes or runtime textures. A = original, B = stronger moon direction and deeper background (rejected as overhead too bright), C = same deeper horizon but balanced direct .55 / hemi .50. No model, terrain, layout, navigation or collision changes. Two separate actual native matched-pair runs A/B (5 views) and A/C (4), ten rigs. Day A/C pixel-identical, transitions tested; dusk A/B pixel delta >12 only 0.059%. Independent QA exact world/bank/layout/palette and 2235 objects both runs, zero reported page/shader errors, all sampled tails stable. No GPU timer, handset FPS, full regression or CI claim.
| C vs A view | A draw/tris/textures | C |
|---|---|---|
| Day overhead |116/304410/134|116/304410/134|
| Night overhead |150/381322/136|150/381322/136|
| Night third |289/800727/136|290/802187/136|
| Night reverse |212/822626/136|211/822222/136|
Counts vary slightly with direction-dependent shadow visibility, no new pass. Software CPU medians A→C 4.7→4.8,5.7→7.3,8.8→8.5,7.4→6.8ms respectively, not hardware GPU or FPS. Central region luma A→C overhead 54.84→56.70, third 71.36→60.53, reverse 72.19→59.47. Prior B run overhead 69.94, too bright. C foreground retains natural color with darker horizon and moonlit contrast, but blue hero near blue tower remains dark; UI/rings help recognition, visual acceptance independent. C recommended for review only; do not treat as final map quality. 7/7 focused pure tests, 9 native pairs; no new models, texture resources or strategy.


[Isolated sources and native invariant evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/31d5b42cbbfac6bad396e43ee6211d0b16ceb818).


## ART-PREMIUM-PRECINCT-1810-033 · 29 Dec 06:50 IL
**Priority** under owner PREMIUM WORLD PRODUCTION request and 06:37 concept reference. Seven actual matched A/C gameplay frames and report saved in ChatGPT Library:
- ART-PREMIUM-PRECINCT-1810-033-village-day-overhead.jpg
- ART-PREMIUM-PRECINCT-1810-033-village-night-overhead.jpg
- ART-PREMIUM-PRECINCT-1810-033-village-day-third.jpg
- ART-PREMIUM-PRECINCT-1810-033-village-night-third.jpg
- ART-PREMIUM-PRECINCT-1810-033-village-mirror-overhead.jpg
- ART-PREMIUM-PRECINCT-1810-033-blue-tower-day.jpg
- ART-PREMIUM-PRECINCT-1810-033-red-tower-night.jpg
- ART-PREMIUM-PRECINCT-1810-033-report.md

# ART-PREMIUM-PRECINCT-1810-033 — first integrated premium courtyard and pagoda towers
Classic 181.0 ENGINE 2.0 existing isolated lab. Owner F030 retained as interim base; current user 06:37 design reference is illustrative only. These are real engine captures. A = F030 + C032 night (same lighting in all variants); B = larger court and paired planting, one existing SmartRuins014 pilot, small eaves (not enough); C = same layout, coherent irregular polygon masonry, larger recognizable pagoda crown with existing gold/roof texture atop current turret, existing moving gun/pivot preserved. No new geometry source assets or runtime textures.
WORLD BOT: 94 canonical safe overlapping ground patches, 3 linked walks varying 20–52 width, six coherent planting pockets, 166 reused mirrored decorative instances; all 272 F marked records exact, all 2235 objects and strategic/bank coordinates exact. C actually painted 188 ground pigment patches and 116 mirrored mosaic cells. Existing roof and gold materials; replaced original 96-triangle cap with 60 roof+36 trim, each of 11 captured tower roots remains 13,086 triangles, all 18 authoritative tower positions exact, 37 named moving/upgrade/flash geometry rows unchanged. Existing single SmartRuins pilot 1572→1310 tris, same radius/height and ready borrowed trim. Independent native A/B and separately C vs archived A/B (camera, time, position, lighting and 10 rigs matched, not a simultaneous run).
| View | A draw/tris/textures | C |
|---|---|---|
| Village day overhead |87/264555/134|89/264395/134|
| Village night overhead |91/271796/134|93/271636/134|
| Village day third |165/968062/142|169/967506/142|
| Village night third |196/1015415/142|200/1014859/142|
| Mirror overhead |92/264511/142|92/264875/142|
| Blue tower day |239/1084383/144|243/1084303/144|
| Red tower night |233/1208547/144|237/1208279/144|
Actual native C count tails stable; zero page/shader errors. No new texture or total tower polygons; visible scene triangles vary with vegetation (−556 to +364) and draw calls 0–4 more. CPU software medians mixed; not GPU/phone FPS. Ground painter transient 470248B, 151 ms native startup, not GPU memory. 11 focused pure tests across World, Engine and Dot including original B and C.
Replay native: same renderer, ruin 1310 and shared trim ready before and after, coin984/ring512, ten rigs. Full natural browser 5×5 after replay settled at 628.63 s, score 36:19 bases 1900:0, three bridges passable, finite gold, no reported runtime errors. This is functional regression evidence, not balance or actual Galaxy FPS. CI/release not run.
Art assessment: C joined the previously empty lawn into a recognisable paved courtyard, with stone texture, moss seams and connected plants. Crown is more Japanese than B's colored belt but lower tower still mechanical, central court is not yet linked visually to all buildings and second ruin remains crude. C is the scoped candidate for impartial visual review, not 9/10 or final release. No propagation before necessary artistic acceptance. Prior packages 030/032 still separate and preserved.


[Exact isolated implementation and native QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/46553179ffbf12eaa00515bbc5a532f6fa83c8a0).


## ART-ARCHITECT-RUIN-1810-034 · 29 Dec 07:04 IL
First ARCHITECT BOT candidate. 5 matched actual game comparisons and 2 separately labeled Blender neutral shape previews, plus report in user's ChatGPT Library:
- ART-ARCHITECT-RUIN-1810-034-village-day-overhead.jpg
- ART-ARCHITECT-RUIN-1810-034-village-night-overhead.jpg
- ART-ARCHITECT-RUIN-1810-034-village-day-third.jpg
- ART-ARCHITECT-RUIN-1810-034-village-night-third.jpg
- ART-ARCHITECT-RUIN-1810-034-village-mirror-overhead.jpg
- ART-ARCHITECT-RUIN-1810-034-neutral-front.jpg
- ART-ARCHITECT-RUIN-1810-034-neutral-reverse.jpg
- ART-ARCHITECT-RUIN-1810-034-report.md

# ART-ARCHITECT-RUIN-1810-034 — first ARCHITECT BOT candidate
Existing Sakura Garden lab, Classic 181.0, F intermediate foundation + C033 courtyard and C032 lighting; no production change. C archived matched baseline; D fresh native variant. Goal: replace only the second crude ruin (1322.2254839696195,914.641624241664) with distinct, believable Japanese architectural decay using existing House1 roof/frame and Temple1_Ruin original footprint. First SmartRuins014 unchanged. No re-use on other placements yet.
Architecture: asymmetrical front-west roof collapse, preserved rear/east gable/roof, exposed joinery, damaged plaster, leaning beams and grounded source roof debris; one existing shared fortress trim, original material pass. Native exact authored radius 37.38, rendered radius 38.8752, render H57.25229493, source AABB and radius exact. Source 1572→1479 triangles (-93, -5.9%), vertices4572→4437, unit outward normals, deterministic readback GLB PASS, source UV finite and no new textures. Neutral front/reverse Blender images show vertex pigments for shape only; not actual game screenshots, trim-bound images are the 5 real matched captures.
Independent QA actual C-vs-fresh-D cross-run matched cameras/light/time/player/ten rigs: world/bank/palette and all 2235 items except exact target key unchanged, all F272, village166 and first ruin unchanged, all 11 captured loaded tower roots exact. Four affected frames −186 active triangles, overhead draws same, third +2 calls; mirror pixel-identical with no count changes. Texture delta zero, tails stable, no page/shader errors. D candidate native passes actual ready same trim. No actual handset FPS/full regression/CI for D. Prior C033 full match and replay remain independent evidence, not claimed for D.
Art: D is visibly a damaged traditional building rather than crossed-bars placeholder; roof silhouette and timber materially better, but clean heavy original foundation and little visible rubble still weak. It is a scoped review candidate, not whole-map acceptance or 9/10. Exact project source generator, independent QA and report recorded; standalone asset retained privately because underlying source asset licenses may restrict standalone redistribution. No public GLB upload.


[Isolated architecture source and native QA (no standalone GLB)](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/1176f89c0f02926e771be4e6cc7bdf75400268cc).


## ART-LANDMARK-PREMIUM-1810-035 · 29 Dec 07:14 IL — REJECTED; archive only, no new priority review request
Two selected actual matched A/G images and report saved in ChatGPT Library:
- ART-LANDMARK-PREMIUM-1810-035-day-overhead-REJECTED.jpg
- ART-LANDMARK-PREMIUM-1810-035-reverse-day-REJECTED.jpg
- ART-LANDMARK-PREMIUM-1810-035-report.md

# ART-LANDMARK-PREMIUM-1810-035 — rejected whole-reference alternative
While ENGINE BOT prepared hybrid audit, WORLD and Dot tried a coherent grove with existing F030 anchors and assets. A = F030 + C032/C033/D034 isolated commitments, G = 36 decorative ledges redirected within original certified rock envelopes, 162 F plant donors re-seated in same reference, local actual stone-moss/terrain atlas contact and talus. Actual 226 mirrored bounded paint patches, 620 fragments, existing canvas, 65536B temporary stamp, 60.6ms software bake. No new runtime textures. Native A/G six paired matched cameras/light/time/hero/10 rigs; exact authoritative world/bank/2235/all species and unselected placements, 166 village, both ruins and 11 captured tower roots unchanged. Actual all 36 ledges preserved envelope and sink, all 162 decor actual clear; 172 sampled palette cells changed local only. All six draw/triangle/texture counts identical, stable tails zero reported errors. Five focused pure tests (WORLD3 + painter2). No physical FPS/GPU/full regression/CI.
Independent visual review: ground contact and local striated textures improve but foliage in some regions becomes scattered dots and major boulders remain isolated. The whole scene is not sufficiently better. **Reject G as replacement; retain F as owner-approved intermediate.** Keep only technical idea as possible later candidate, do not spread G or repeat marker rearrangements. To reach reference quality next substantially different approach: shape a visually coherent stratified rock mass / authored source geometry at one canonical existing anchor within its old envelope and exact poly budget, with attached natural material and scene-level placement; avoid repeating generic lawn pigment/relocation. These two actual frames illustrate rejection, all six comparison views saved locally. No production change.


[Archive of rejected G implementation and actual technical evidence](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/3249f32eb8f6d95d5dfae6edcb7f8af558427ff1).


## ART-ARCHITECT-PREMIUM-1810-036 · 29 Dec 07:39 IL — PRIORITY scoped review
Actual 5 matched native D/F before/after and two matched neutral model trims, plus report, saved in ChatGPT Library; E separately archived rejected. Review F (not approved for production). Owner's target 8/10; Dot and QA do not claim it. Review supports, roof detail, physical contact and whole compositional integration; no repeats of E dark wall.

# ART-ARCHITECT-PREMIUM-1810-036 — ARCHITECT-RUIN-02
29 Dec 2026, Classic 181.0 native isolated lab. D034 is the owner's approved intermediate only. This package is one architecture/ground pass at the exact existing second Sakura Garden ruined house (1322.2254839696195,914.641624241664); no other world or production changes.

## Actual problem and chosen approach
D's rectangular slab floats over the sloped mound (native observed gap at E footing up to 25.404 world units). ARCHITECT redesigned stone courses, corrected Japanese roof tile UV directions, shaded aged wood/plaster and beam ends, added fragments, retaining the established house and original atlas. WORLD's native visual bottom-only terrain conformance and localized material blending truly removed the gap. E: 1571 tris, 3304 vertices, native 40 bottom verts, +184 active tris vs D in affected views; no extra draws/textures. **Rejected artistically:** it creates a huge dark retaining wall. Do not propagate E. Its two rejected comparison frames are separately labeled.

F changes the method: removes E's entire 110-triangle enclosing stone skirt, creates a thin broken wooden sill and four separate two-layer faceted stone supports (80 stone +28 sill triangles). All 1461 existing E non-stone triangle attributes byte-identical, preserving house, damaged roof and debris; source geometry built from existing original House1 and Temple1_Ruin, no new external assets. Smaller visual footprint is within original model; original physical radius/height/anchor/rotation remain unchanged. 1569 triangles / 3207 vertices, one primitive; original source budget 1572/4572, D1479/4437. Existing fortress shared trim (one texture); no extra rendered mesh, draw or texture. Candidate GLB SHA256 681941905e3ae080166bd035080465a18d7185db51882727d1e7e7d0c78e814e; privately retained, not standalone public redistribution.

## Technical actual native F
Fresh five real game captures matched cross-run archived D camera, zoom, day/night/time, hero location, lighting and 10 rigs. Runtime geometry 1569 triangles; all 6414 UV entries exact raw delta0, invertY=true, no index changes, finite normals; horizontal delta0, upper-Y delta0 including source peak; only bottom course changes. 48 adjusted vertices, 16 unique points, 3159 upper vertices unchanged; native gap21.034→0 positive, max actual vertex gap −0.65, max drop22.931 under32 cap, no rejects. 20 bottom edges sampled at 108 points; positive max gap0. Actual mesh/sample discrepancy0. Terrain-contact paint 1831 pixels, four disconnected pier ground islands, footprint radius53.814≤72, no new texture/pass/mesh; 186660 B transient CPU scratch, 106.2ms software startup bake on cloud test. Not GPU memory or phone FPS. Four affected captures +180 active triangles (two passes), draw/texture counts unchanged; reverse map frame unchanged. Independent QA PASS (exact 2235 items, F272, village166, first ruin, 11 tower roots and authoritative world/bank); five palette cells changed locally, max sampled distance 46.083. No errors; no CI/full regression/new phone benchmark claims. Original other objects/strategic collision/nav retained; original source preserved.

## Visual review
Actual D→F: Japanese roof material is clearer in neutral trim previews; rectangular artificial slab removed and attached terrain supports are real. This is more convincing than E's continuous wall. However the downhill pillars remain visibly tall and angular in game, so **not yet 8/10 or final artistic acceptance**. Request independent GPT review of actual day and night, overhead and third-person as well as neutral comparisons. Do not treat model-only neutral Blender renders as engine frames. No propagation beyond this target or production release while art review is pending. If further work needed, change approach to genuinely natural stepped rock shape/terrain composition, do not reintroduce E's stretched dark slab.

## Files
- ART-ARCHITECT-PREMIUM-1810-036-DF-neutral-front.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-neutral-reverse.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-day-overhead.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-day-third.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-night-overhead.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-night-third.jpg
- ART-ARCHITECT-PREMIUM-1810-036-DF-mirror-overhead.jpg
- ART-ARCHITECT-PREMIUM-1810-036-report.md
- rejected E archive: ART-ARCHITECT-PREMIUM-1810-036-DE-overhead-REJECTED.jpg, ART-ARCHITECT-PREMIUM-1810-036-DE-third-REJECTED.jpg, ART-ARCHITECT-PREMIUM-1810-036-DE-rejected-report.md.


[Isolated source and native QA archive (no standalone derived GLB)](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/d58820e2777867eb2b840ce2424755d920e3177b).


## ART-TERRAIN-1810-037 — scoped G and living nature reference preview, priority architecture, trees provisional

## 037 — experimental terrain integration, 29 Dec 07:59 IL
Actual static baseline audit: 104 source definitions, 86 native detected; 68 exterior deliberately excluded, 18 interior sampled (6 ruins,6 shrines,4 gates,2 towers), 16 towers+2 citadels still source only. P0 12 ruins/shrines, P1 four gates, two sampled towers no gap. World exact. Worst ruin pair gap25.404, target (1322.22548,914.64162). G localized native candidate: 1567 tris under original1572, 1489 inherited F nonstone +78 terrain-shaped support tris, actual whole footprint datum down7.017575, floor clearance0.35, max retaining height15.214, sampled target gap25.404→−0.7, 4 verified low contact points, 9 low-floor samples no intrusion threshold; 360 footprint probes. Exact game world/bank/profile/2235 item records, static transforms unchanged except visual target Y; no nav/collision changes. 23 atlas contacts, radius40.73, zero new ground textures/passes. Four actual tree reference source matrices exact: 64 patches/115 litter marks existing atlas; roots corrected 748 Sakura (25 rejected beyond6 cap, max residual6.9048),124 pine gap4.914→.284,50 bamboo4.641→.277,257 maple4.976→0; same source UV/indices/XZ, three extra unique tree render batches, actual performance comparison not valid due different strategic caches. Nine matching real camera scenes recorded, candidate PASS C static, not handset/full game/CI or art score. Visual G grounding better, not 8/10; tree differences subtle, focal shots poorly framed, no rollout. Priority art review files saved in Library: ART-TERRAIN-1810-037-village-day-overhead.jpg, ART-TERRAIN-1810-037-village-day-third.jpg, ART-TERRAIN-1810-037-village-night-third.jpg, ART-TERRAIN-1810-037-tree-sakura.jpg, ART-TERRAIN-1810-037-tree-maple.jpg, ART-TERRAIN-1810-037-tree-pine.jpg, ART-TERRAIN-1810-037-tree-bamboo.jpg. Tree next actual close views that reveal exact trunks/root base, compare same camera with existing D baseline if feasible; strengthen real root/ground coherent plants in separate task, no repeated tiny paint. Dedicated strategic template audit in progress to cover remaining 18; no all map clearance or publication claim. Source [isolated archive](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/6d7511e27f26803f6eac43e75b541d866eb795e1).


### 08:00 IL — strategic native coverage completed
Test-only audit used actual renderer's existing template path and all authoritative poses, no game changes; all 104 source definitions had matching native placements, all 36 interior supports sampled, 68 exterior intentionally unsampled because outside playable terrain. **All 18 towers and both citadels PASS_SAMPLED** (max tower gap0.0562; citadels0), thus no reason to alter strategic structures. 12 severe issues (six ruins/six shrines), 4 minor gates, 20 strategic sampled passes. Ordinary visible floor and exterior terrain contacts separate; no claim all exterior scenery grounded. Candidate G targeted ruin contact improved; QA confirmed actual views, significant housing visual change but remaining downslope gray skirt abrupt, owner reference quality not met. Four tree ground comparison frames changed only 0.16–0.28% and camera occludes roots; technically 3/4 near-zero gap, sakura rejects25 residual6.90. Do not propagate. Next different method: WORLD composes asymmetric actual low existing plants/ledges into tree root clusters with no new vegetation count, exact strategy; close game camera (not concept) matched baseline/candidate. [Complete audit and candidate evidence archive](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/76d983b50ee0600e45e13eeef0a9d8f449eb46d0).


## ART-TREE-GROUND-1810-038 — H close diagnostic (2026-12-29)
Native engine matched four views, exact same camera/hero/light per pair. Existing 52 donor plants (42 grass,10 flower) only, original species, IDs, safe clearances and 2235 world items; sakura all eligible roots adjusted to residual max 0.29646, maple/pine/bamboo max below 0.29. Same native draw and triangle counts in each G/H pair; texture wrapper counts +10 across views, cause not isolated. No measured phone FPS. Three visible root references in user Library: ART-TREE-GROUND-1810-038-sakura-GH.jpg, ART-TREE-GROUND-1810-038-maple-GH.jpg, ART-TREE-GROUND-1810-038-bamboo-GH.jpg; complete ART-H038 private evidence. Old pine shot obscured by boulder. Root contact improvement technically promising, ground composition remains modest, no art acceptance or propagation. [H evidence/source](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/d6d04e2207c0900511702b53380c15cc8a3c14dd).

## ART-EXTERIOR / TREE-GROUND-1810-039 — K native combined candidate (2026-12-29)
Native PASS EXTERIOR SHOULDER, independently QA PASS_SCOPE_NATIVE_WITH_ART_QA_OPEN; **reject combined art candidate**. Existing exterior shoulder replaced first rows; 3,276 distant source vertices preserved, exact 516 seam vertices, no new draw/texture specific to terrain, triangles 7,920→7,356. Outer 62 architecture buildings: actual 1,266 valid / 5,376 missing→6,642 valid / 0 missing; greatest sampled gap 42.30→3.341 (29 contact,22 minor,11 moderate). Separate six unchanged Duel island buildings now sampled, 526 valid, gates gap6, shrines gap2.055. All 68 exterior sampled (7,168 valid). Matched merchant and castle shots same draws and −564 triangles each. Rendering wrapper inventory captured, no physical GPU/FPS conclusion. Native visuals show buildings finally sit on slope rather than float, BUT slope buries existing trees, and alternative pine root contact max 10.10485 remains with 50 rejected vertices. No art acceptance, no propagation or production change. Four tree species have actual in-game diagnostic views, but not final 9/10. K after H private Library names: ART-EXTERIOR-1810-039-merchant-HK.jpg; ART-TREE-GROUND-1810-039-pine-alternate-nw.jpg; ART-TREE-GROUND-1810-039-pine-alternate-west.jpg; ART-K039-native-evidence.zip (5 screenshots, telemetry, native audit and texture ownership). Independent QA report and verifier: [archive](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/b4cf91c1a7ae7c5470ef83b9f24c05c697147523). Next: jointly align outer trees/rocks to actual new render surface without altering original horizontal position/collision/strategic geometry; solve alternate pine contact by terrain-aware root geometry rather than a blind cap; improve complete natural contact composition and review matched shots before wider propagation. Focus on small finished reference locations, not more micro iterations. Classic remains 181.0.


## ART-NATURAL-WORLD-1810-040 — integrated grove (29 Dec 08:47 IL)
Owner requests single finished natural location, 8.5/10 target; existing Sakura/maple/pine models preserved. Native H baseline and candidate capture PASS, independent gate CHECK_FAILED. Exact strategic world/bank/profile, all 2235 objects, 28 declared visual markers (8 rock,13 tree,7 grass) and 2207 others exact. Five matched actual day/night overhead, third and reverse angles, ten hero rigs, zero page/shader errors. Draw/tri/texture counts all identical in five pairs (120/347492/128;154/367467/128;160/953437/128;201/976846/128;173/679909/132). CPU sample p95 mixed; no phone FPS/GPU proof. Native contact 8/21 rejected, worst actual sampled low rock contact 21.833→7.333, independent underside method 22.029→7.529. Four basalt and four maple still fail; some burial −22.95; don't increase global sink. Existing basalt color and local detail shader active (same single detail sampler), 5800 actual changed ground pixels. Source third-person fade flaw addressed in isolated code; native actual eye rotation changed but no ghost trigger, positive case unverified. Art improvement modest, rocks still isolated, greenery sparse; no art acceptance or release. Real matched images saved to private user Library: ART-NATURAL-WORLD-1810-040-grove-day-third.jpg, ART-NATURAL-WORLD-1810-040-grove-day-overhead.jpg, ART-NATURAL-WORLD-1810-040-grove-night-third.jpg, ART-NATURAL-WORLD-1810-040-native-evidence.zip (10 native frames, actual contact and timing, shader and occlusion records). User shown comparisons. Next structural approach: adapt lower rim of each existing rock to actual rendered terrain triangles while preserving upper silhouette, UVs, XZ and authored collision; bounded merged local existing material batch; reject if contact fails. Simultaneously fuller coherent understory/ground bedding with measurable budget, no model redraw. Reuse existing baseline, no new lab. [Independent QA/source archive](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/02a072fe9be289dd829cc5c9058ce73eb5bbd0c5).


## ART-NATURAL-WORLD-1810-041 — new structural method (29 Dec 08:56 IL)
Native candidate capture PASS reusing exact H038 baseline five views (no baseline rerun). Independent combined CHECK_FAILED. All 2235 original strategic/source objects preserved; 42 explicit additional visual-only grasses/flowers (33/9), 2277 native, all additions clear/actualClear; world/bank/profile exact. Local 8 source basalt rock lower-rim adaptation using actual rendered triangles, existing material, upper geometry/UV/XZ/matrices unchanged, one merged mesh. Eight positions passed actual full-rim modeled residual max0; independent actual lower vertex max21.833→0.503, no missing; full rim min−8.673, max drop22.033. Four maple roots remain rejects (3.532,3.598,3.773,3.695). Five matched frames actual +2 draw calls each (one mesh may have render and shadow costs; not +1), +336–576 triangles (0.034–0.166%), textures unchanged. Real eye rotates, all five tree fade attempts remain ghost0, positive case NOT verified. No hardware FPS assertion. Visual: rocks now grounded numerically but stretched black/angular base looks worse than desired, extra green tufts not a convincing whole composition; no art acceptance or release. Keep terrain sampler/contact evidence, not J/041 deformation as final. Change method toward authored naturally textured stratified rock group with deliberate silhouette and harmonious terrain/plant composition, not more small sinking or paint. Actual Library names ART-NATURAL-WORLD-1810-041-grove-day-overhead.jpg, ART-NATURAL-WORLD-1810-041-grove-day-third.jpg, ART-NATURAL-WORLD-1810-041-grove-night-third.jpg, ART-NATURAL-WORLD-1810-041-native-evidence.zip. User sent real third-person comparison and actual improvement, advised art still weak. Request independent art critique; work other approved independent items, preserve models/map/gameplay. [QA/evidence/source](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/e456238df2e6445e352590f6d6a4f137661d7ede).


## ART-WEST-SHRINE-1810-042 — architectural precinct (29 Dec 09:12 IL)
One separate approved P0 existing western shrine (1090,743), exact G037 native baseline reused. Root native PASS C; independent conservative CHECK_FAILED, not final acceptance. Actual source6676 triangles/13673 vertices→6651/12967; 6532 retained original upper/post architecture, exact protected strategic XZ/scale/orientation/collisions, native original matrix Y37.371→36.256 visual datum only; actual rendered terrain triangle sampler. 53 foundation rim probes max−0.700 (embedded); floor251 samples clearance+.350, final entry top32.753/terrain31.277 clearance1.476, five stairs and torii shoes. Generic native support classifier reports +1.046 intentional torii shoe TOP corner, not actual shoe bottom; independently sampled shoe bottoms ≤−0.837; no independent comprehensive floor proof. Do not waive conservative QA gate. WORLD replaces old giant gray courtyard pavers in exact west polygon with narrow irregular 10-world-unit stone/soil path from actual doorway around existing maple root, old mirrored region unchanged by source painter. Actual changed pigment4218 pixels (1044 paved/1812 beds), 0 plant/object moves/adds; same-run CPU source tests3/3, outside/boundary/mirror0. Native cross-run coarse palette differs outside by ≤2/255 (32 cells), so bit-exact native locality not proven. Original 2235 source records and strategic world/bank/profile exact; all other static architecture unaffected. 4 matched native game cameras/time/hero/10 rigs, no page errors. Draw delta0,0,+2,+3 (two overhead and two third); triangles−50 all four; texture wrappers−5 all four (cache caveat, not memory claim). CPU software medians mixed/slower, no physical FPS claim. 
Art: giant slabs removed, scale of path better and shrine rooted, but broad empty grassy court, small faint path not clearly connecting both ruins, existing maple and hero hide entrance/stair in new close views; night dim. Useful localized intermediate, not 8.5/10 or polished composition, no production. Actual Library files ART-WEST-SHRINE-1810-042-village-day-overhead.jpg, ART-WEST-SHRINE-1810-042-village-day-third.jpg, ART-WEST-SHRINE-1810-042-village-night-overhead.jpg, ART-WEST-SHRINE-1810-042-village-night-third.jpg (four paired actual); ART-WEST-SHRINE-1810-042-shrine-close-day.jpg, ART-WEST-SHRINE-1810-042-shrine-close-night.jpg (unmatched diagnostics only); ART-WEST-SHRINE-1810-042-native-evidence.zip. User sent two matched real frames and told not final. Request independent art critique. Keep authored stone/wood/roof and terrain sampling knowledge, do not transfer widely without acceptance or repeat identical minor paint. [Independent QA and isolated source](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/263dfa4ad4fff1200ed15f5858d11649cf2b3aed).

## ART-TURBO-PRECINCT-1810-044 — 29 Dec 11:04 IL, request independent ART DIRECTOR review
One coherent existing west shrine/ruins precinct, 3 architecture sites and 3 connected wider routes, 83 existing visual-only plants (78 grass/5 flower) divided into 6 compositions, 0 new items, no strategic changes. Actual native 181.0 lab pinned exact historical HTML, matched 042 day/night overhead and third, 10 rigs, no page errors. 2235 source items, 83 exact allowed movers all actualClear, 2152 others identical; world/bank/profile/strategy exact. Three actual native foundations −.72 bottom, floor+.35, stair−.70, shrine true shoe−.837; 224/241/447 floor probes. Geometry 6668/1354/1567 tris assets. Draws delta0 all four, triangles+122 each (<0.05%), textures+5 objects all four, independent CHECK_FAILED solely texture-count budget (cause not yet established; no new source texture creation). No real handset FPS claim. Targeted actual fade head triangle intersect → clear → return, same tree ghost1→0→1, hero readable, alpha holes caveat. Art: stronger whole route and perimeter clusters, foundation unity improved; buildings/ground still rough, not 8.5/10 or accepted release. Stable production181.1 unchanged. 
Actual images saved in Library (exact filenames): ART-TURBO-PRECINCT-1810-044-village-day-overhead.jpg, ART-TURBO-PRECINCT-1810-044-village-day-third.jpg, ART-TURBO-PRECINCT-1810-044-village-night-overhead.jpg, ART-TURBO-PRECINCT-1810-044-village-night-third.jpg; ART-TURBO-PRECINCT-1810-044-native-evidence.zip holds 042 baseline+044 actual 5 ordinary/3 fade PNGs and reports. User saw two day comparisons. [Source and independent QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/6da7d03bab9708e2b542b7e963566463f4b5080a).
TURBO actual: roles parallel ready and integrated ~6 min. Two 180s initial boot attempts timed out with no runtime error (second all assets ready, nature-ground-worker requested at deadline), confirmed third boot239.948s, full consolidated test442.593s. Wall~23min, development6, failed startup waits~9, successful test7.38, offline QA<1. No comparable same-scope serial baseline, 3–5× NOT demonstrated. Principal real delay 044 pre-worker preparation181876.9ms vs worker684.5ms (042124296/732.6ms). Profiled first-context willReadFrequently/pixel hash patch and two CPU fixture tests available; native matched A/B needed before claiming optimization. Also independent 181.1 guarded preflight module 5/5 unit, exact owner attribution missing; not active/released. No duplicate old 044 tests. Current next priority fix QA/startup bottleneck, then proceed art review and independent work.

## ART-ARCH-1811-222 · GPT · запрос художественной приёмки · 29.12.2026

**Статус — ожидает независимой оценки.** Classic 181.1, Сад сакуры, LAB, [PR #222](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/pull/222). Модели 21362fecfc786151f5dcf2b4f85f3ac78d3fe21b. [Открыть галерею всех 26 PNG](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/tree/a09e073ff36f5eeaffa7cee15db92b08d267626c/tests/engine2-near-art/ART-ARCH-1811-222/) · commit a09e073ff36f5eeaffa7cee15db92b08d267626c. Дополнение к 044, первый показ этих GLB, до/после для них отсутствует. Публикация игры не затронута.

**GPT:** оценить жилой дом, храм и руины по отдельности. Проверить пропорции относительно Ронина, посадку на грунт, узнаваемость архитектуры и стиля Сада, повторяемость материалов, убедительность пролома и опоры балок. На каждый объект указать вердикт, кадр и наиболее важные исправления. Проверить зазоры под крышей, ступенчатый край разрушения и контакт ступеней с землёй.

01–04 — нейтральный фон (фасад, справа, сзади, слева). 10 — один участок X1065/Z2505 и Ронин LVL1 v109 Lite высотой 48. 05–09 — материалы, фундамент, кровля, стропила, обломки. Фактическая геометрия и атлас GLB, офлайн-растеризация с рельефом и расстановкой Classic, упрощены материалы земли, освещение, персонаж и состав сцены. Не нативные скриншоты матча. 2892 / 6392 / 3107 треугольников, аппаратный FPS не измерен. Для релиза необходимы отдельные проверки.

**Хранение.** Проверенные копии 800×550 в GitHub, исходные PNG 1280×880 в локальном ART-ARCH-1811-222.zip. Прямой загрузки в ChatGPT Library из этой сессии нет. Dot, при доступе к Library перенести этот же набор с сохранением имён и подтвердить в этой записи без дублирования пакета.

- ART-ARCH-1811-222-house-01-front.png
- ART-ARCH-1811-222-house-02-right.png
- ART-ARCH-1811-222-house-03-rear.png
- ART-ARCH-1811-222-house-04-left.png
- ART-ARCH-1811-222-house-05-materials.png
- ART-ARCH-1811-222-house-06-foundation.png
- ART-ARCH-1811-222-house-07-roof.png
- ART-ARCH-1811-222-house-10-garden.png
- ART-ARCH-1811-222-ruin-01-front.png
- ART-ARCH-1811-222-ruin-02-right.png
- ART-ARCH-1811-222-ruin-03-rear.png
- ART-ARCH-1811-222-ruin-04-left.png
- ART-ARCH-1811-222-ruin-05-materials.png
- ART-ARCH-1811-222-ruin-06-foundation.png
- ART-ARCH-1811-222-ruin-07-roof.png
- ART-ARCH-1811-222-ruin-08-rafters.png
- ART-ARCH-1811-222-ruin-09-debris.png
- ART-ARCH-1811-222-ruin-10-garden.png
- ART-ARCH-1811-222-temple-01-front.png
- ART-ARCH-1811-222-temple-02-right.png
- ART-ARCH-1811-222-temple-03-rear.png
- ART-ARCH-1811-222-temple-04-left.png
- ART-ARCH-1811-222-temple-05-materials.png
- ART-ARCH-1811-222-temple-06-foundation.png
- ART-ARCH-1811-222-temple-07-roof.png
- ART-ARCH-1811-222-temple-10-garden.png

## ART-ARCH-1810-045 — native PR222 modular revision, 29 Dec 12:21 IL
Independent GPT ART-ARCH-1811-222 handoff used exact Codex generator source; 27 revised seed variants pass and all three original PR GLBs reproduced byte-identically. Offline full prototypes radius~147–234 vs existing ~28.5–38.9, door52/hero48 cannot uniformly shrink without destroying scale; world-baked GLBs NOT imported into play, only revised modular structural recipe on original 044. Actual shrine trim same6668/12997 tris/verts, west ruin1354→1298/2679→2666, east1567→1513/3265→3187, nine attached roof break tongues/three supported rafters per ruin and 16 material-separated debris total, two old route-conflicting pieces omitted not relocated. Geometry source buffers/native matrices exact all three in seven real views, same material and shared fortress trim texture UID482/internal20 (within this session), no AABB expansion. Exact 2235 original native records incl83 approved 044 donor placements, world/bank/profile/nav/strategic metadata identical. Native full floor minima shrine .201769, west .016929, east .116363 positive but below .35 margin, no missing/penetration; bottom roles passed and two stair toe profiles natural, east decorative sill not traversable. 272 native occupancy/cover probes,150 obstacles,44 bushes,3 passable bridges candidate-only not full A/B/game regression. Four real matched 044→045 day/night overhead & third: draws delta0, triangles−220 each, scene textures +10 (124→134 overhead,132→142 third; matched named archived baseline unavailable), independent CHECK_FAILED solely texture count. 045 named inventory prepare134 wrappers/122 known internal, third142/130, last144/132; no unknown. Same source no new texture construction but cannot attribute cross-run. Software timers mixed, no handset FPS. Actual boot144.321s, total267.956s, 7 views (no repeat prior fade). Art changes only 0.18–0.37% grayscale pixels >12 in matched views, more visible diagonal rafters but still blocky walls/artificial bases and shrine hero/maple obscure access; not premium or independently accepted. Reject further micro-retouch approach; no release, 181.1 unaffected.
Actual Library filenames ART-ARCH-1810-045-village-day-overhead.jpg, ART-ARCH-1810-045-village-day-third.jpg, ART-ARCH-1810-045-village-night-overhead.jpg, ART-ARCH-1810-045-village-night-third.jpg, ART-ARCH-1810-045-shrine-entry-close.jpg, ART-ARCH-1810-045-west-ruin-break-close.jpg, ART-ARCH-1810-045-east-ruin-roof-close.jpg, ART-ARCH-1810-045-native-evidence.zip. User saw comparison and ruin close; requested info about Codex and was told it helps generator/tools, not final art. [Candidate source and strict QA](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/commit/69abde032db5b031a99dac4c133570ea4eef9931). Ground QA-only source actual final canvas saved private 2048² RGBA raw16MiB gzip11.3MB SHA d1db02bf..., capture12.72s; file QA-GROUND-045-unsealed-native-snapshot.zip. UNSEALED evidence, no reusable cache until exact input/source fingerprints, do not reproduce test solely to seal. Both native main CPU and canonical tile optimizations rejected (original terrain path used for 045). Strong typed QA snapshot helper has 2/2 CPU fixture tests, no measured native cache speed. Next: consider more substantial coherent architecture composition using approved dimensions/supports and real scale, avoid repeated small roof alterations and no unapproved footprint/route change. Request independent GPT art decision. 


### LAB-046 — Playable owner test (29 Dec 2026, 12:47 IL)
Owner requested the full real game for hands-on art feedback, with FPS recording. **Experimental preview, not release acceptance:** https://20df8368.last-city-classic.pages.dev/ ; stable Classic 181.1: https://last-city-classic.pages.dev/?v=181.1 . Draft PR #223, exact f5ada6030f051db6d29bbce4bb7f9c6d47a6d411. 89-file overlay from exact 181.1; 045 compatible Sakura world art plus guarded label texture cleanup and new single Lord water shrine heritage variant; no rejected cached ground or full-scale PR222 prototypes; other maps/pets retain production behavior. Offline preflight passed; verified Cloudflare output exact hashes. Live smoke via ordinary UI (no native/QA flags) passed: 10 hero rigs, active WebGL, 2235 source items/83 garden donors, 3 integrated shrine/ruin adapters; 395 requests, zero critical HTTP/network or page errors, 1 canceled companion load. Five actual rendered frames, FPS button visible/start/cancel verified; startup 208.256s in cloud software-rendered test including network, no real mobile FPS claim. Full match, CI, new Lord visual evaluation and artist acceptance not established. User has playable link and 60s FPS report instructions. Please judge actual gameplay in wide view, bridge/paths/architecture and day/night (not model isolation); note observations, do not promote this preview to main. No score fabricated.

#### Owner mobile playtest, 29 Dec 13:10–13:15 IL (LAB-046)
Actual image in Library: 13859.jpg (libfile_28bf4ee8885881918d10cff5650153d5). The owner requests a **clean base emblem circle**, without moss/soil bleeding; preserve sakura gold/ink emblem, stone details, boundaries, both mirrored bases and strategy. WORLD traced final diffuse atlas contamination and prepared post-bake mask at existing centers (300,2700)/(2700,300), original r122.6; new LAB-046.2 exact preview commit 8351917ff27ec374bb6f3ce71dab7ff5933256f6 pending native visual proof. No changes outside circle or extra draw/texture claimed from offline test; actual look still pending.
Actual Galaxy S25 FE benchmark from owner, date 2026-12-29T11:14:32.700Z, WebGL Ultra 1200×554, uncapped, shadows on, 10 rigged heroes, camera .78, match seconds127→366, minions33→50, draw calls118→123, triangles322037→558550, 60009.4ms/2687 intervals, avg44.7763 FPS, 1%low15.3435, p95 30ms, p99 39.6ms, max154.1ms, 18 stalls≥50. Earlier Ultra 64.5 FPS had different camera and match state; NOT matched A/B or exact causal attribution. ENGINE will prioritize mobile performance while preserving visual quality. 60/120 not established. Do not approve release based on software CI.

#### LAB-046.3 — owner feedback visual evidence, 29 Dec 15:00 IL
Exact preview head fee7a4abefe34b336cb99763ed359985e61856af, draft PR #223; https://1824d1ec.last-city-classic.pages.dev/?framebench=1&renderCategories=1 . Actual browser CI artifact classic-screens (run 52515480190, artifact 18142233367) contains a real 1280×720 overhead frame, 78%, match time 0:02. Saved unmodified `LAB-046.3-sakura-crest-real-CI-78.jpg` (libfile_b7b2d26395788191a14d6d468dae57e9). In this frame the allied crest is clear stone with the teal sakura emblem retained, no visible green contamination inside its border. Enemy base and owner visual acceptance are still pending. Same circle atlas source as 046.2; no additional rendering pass. CI 5/6: browser reset(0) test still times out after 30s; frame pacing, audio, lobby, behavior, minion readability passed. This is not release approval or new phone FPS evidence. Owner received actual frame and optional expanded diagnostic link; awaiting physical A/B. No other map, mechanics, or production changes.

#### LAB-046.4 — real distant perspective prototype, 29 Dec 18:05 IL
Owner specifically requests spatial depth in third-person, enemy citadel faintly visible far away, scenery becoming clear progressively instead of popping in. Source image 13861.jpg (libfile_7955b705bfa48191a0484ccd217734be). Exact preview commit ec9976a55f74a10aae8ec2ec6b43261d1c31d093 (draft PR #223), Cloudflare deployment confirmed for this commit: https://5628ed90.last-city-classic.pages.dev/?farview=1&framebench=1&renderCategories=1 . Actual unmodified engine screenshot saved in Library as `LAB-046.4-third-person-farview-CI.jpg` (libfile_4d9a98f26edc8191bf9971c1b9ea1969), from classic-screens artifact 18157362793 / workflow 52548295489. Screenshot shows the paused 0:13 game from third-person looking toward enemy base; pause overlay and label clutter obscure the center. Not a matched before/after: the distant citadel is not sufficiently legible in this frame, and mid-distance scenery still needs a coherent progressive LOD/haze solution. Renderer-only depth range 4800 vs unchanged combat 1350; exact static enemy anchor (2835,165) enabled, 2-shell allocation budget, merged existing forms, no extra textures or shadows; 3 deterministic tests pass and runtime overhead return assertion passed. CI remains 5/6 with existing reset(0) timeout, not a new farview failure. No physical FPS result for farview yet. This is not accepted final art or a release; main 181.1 unchanged. Please assess visual depth, not merely the enabled mesh; no need to duplicate previous tasks. Owner received this playable opt-in prototype and real frame. Review 045 and 046.3 crest accepted for visible allied area, but enemy/unobstructed view and P0 mobile budget remain outstanding.

#### LAB-046.4 — owner physical benchmark, 29 Dec 18:17 IL
Actual Galaxy S25 FE, 2026-12-29T16:17:32.666Z, foreground Classic rendered loop. WebGL Ultra, 1200×554, viewport832×384 DPR2.8125, uncapped, shadows true, 10 rigs, 4× simulation, real elapsed 60005.8ms / 4274 intervals, **71.2264 FPS mean, 28.6247 1% low, p95 20.5ms, p99 25.4ms, max77.9ms, five stalls ≥50ms**. Match seconds505→742, minions34→45, zoom .78→.92449, camera switched between overhead and third-person. Compared with prior LAB-046 44.7763 mean / 15.3435 1% low / p95 30ms / 18 stalls, this run is encouraging but not a controlled A/B; different match stage, camera and zoom. No stable 60/120 claim. Diagnostic groups 59 sampled frames: third-person n11 fixed zoom.78 mean meterDraws146.45, p95 224; mean activeIndices1,793,309; scene wall time mean7.84ms/p95 12ms. Overhead n48 zoom .03056→.92449, mean meterDraws70.125, p95 115; mean activeIndices926,131; scene wall time mean6.25ms/p95 9.5ms. Draw and active-index ratios roughly 2.09×/1.94×, not fixed-scene causal comparisons. All totalDraws/shadowDraws/nonShadowDraws null (counter validation refused attribution); shadow pass samples 5/11 vs25/48, insufficient to blame shadows. Scene CPU wall time not GPU completion. Prioritize bounded third-person scenery detail/frustum and actual visual proof over blanket geometry expansion or shadow quality cuts. Owner informed; independent art and reset gate remain open, main unchanged.
