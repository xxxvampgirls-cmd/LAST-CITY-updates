# Scoped P9 shrine surface A/B — fixture prepared, native NOT RUN

This is an additional test-only fixture in the existing Living Shrine native QA suite. Parent is detached exact surface candidate 8333f989d1d065fa86c26c79b78e1844e01f45af. Baseline exact P9 dcf2e39d13e5f6f13f022d7b3ce58e9958fbe0a5. No modifications to any arena path; no production/ref/CI updates. The previous five source tests were not repeated because their inputs had not changed.

## Why the old capture is insufficient
The earlier native artifact run53071031399/18373527569 (ZIP SHA256 fb7515f1b9b6c0b192ef6d2186cbf10404dbdcdb431262658469649612256202) recorded genuine controlled stock authority and 233 culled fragments, but the previous visual expiry checkpoint did not advance genuine stock ticks: 0 settled. The current support method needs actual motion and static settle evidence, not another center-box diagnostic. Existing old controlled nav/strategy/mirror/material/ground/authority/expiry gates are preserved; new gates are additive. The baseline arm uses the original native center diagnostic only to confirm prior gate, not to accept its actual geometry.

## Execution on existing QA infrastructure
Use the existing Playwright native Chromium/WebGL SwiftShader profile (832×384, DPR1.44, raw1198×552) with exact cached/verified CDN dependencies as historical pins; no device FPS claim. The fixture checkout must contain this detached test-only commit. Use a separate worktree checked out at exact baseline dcf2... and candidate fixture worktree whose arena tree exactly equals 8333... . Native runtime content is served unchanged from each target's git tree, every response checked to exact tracked blob; no overrides. Ordinary P9 production defaults are used (no phase feature switches; only existing hero/Ulta/native/world audit diagnostics). No paid resources.
```
# In the existing repository, isolate two worktrees, preserve main:
git worktree add --detach /tmp/lc-shrine-baseline dcf2e39d13e5f6f13f022d7b3ce58e9958fbe0a5
# fixture checkout = detached test-only commit containing this file
F=/path/to/fixture-checkout
R="$F/tests/factory-real-production-living-shrine/run-phase9-shrine-surface.cjs"
QA_SHRINE_ARM=baseline QA_REPO_ROOT=/tmp/lc-shrine-baseline QA_SHRINE_OUT=/tmp/lc-shrine-A node "$R" --verify-routes
QA_SHRINE_ARM=candidate QA_REPO_ROOT="$F" QA_SHRINE_OUT=/tmp/lc-shrine-B node "$R" --verify-routes
# Source-only preflight above must pass before native, use fresh output directories:
QA_SHRINE_ARM=baseline QA_REPO_ROOT=/tmp/lc-shrine-baseline QA_SHRINE_OUT=/tmp/lc-shrine-A-native node "$R"
QA_SHRINE_ARM=candidate QA_REPO_ROOT="$F" QA_SHRINE_OUT=/tmp/lc-shrine-B-native node "$R"
node "$F/tests/factory-real-production-living-shrine/compare-phase9-shrine-surface.cjs" /tmp/lc-shrine-A-native/receipt.json /tmp/lc-shrine-B-native/receipt.json
```
A new matching native run of each exact runtime is required; old source tests need not be repeated. Preserve strict ready≤90s and all original checks; no fake successes if exact arms differ or either native run holds. If actual stock progression terminates naturally, target unavailable/hidden, or loses visual readiness, HOLD; do not change actor HP/positions after collapse, fabricate damage, reset authority or bypass checks to get a frame.

## Required witness
- Passive RAF prep availability/preparing/ready brackets before accepted receipt 1; baseline versus candidate readiness and actual first/second stock resolve CPU measurements. Candidate direct native terrain index CPU, chunked warm max slice/warm coverage from actual visual status. These are software browser measurements, not phone FPS. A missed observer event yields HOLD, not a guessed duration.
- Original controlled Tanuki setup uses legal actor positions and test clock solely to arrange stock cast eligibility (as historical approved shrine fixture), never writes HP, cooldown, damage, pending hits, resistance or authority. Real heroUltimate and resolveHits consume existing queue: 145 absorbed then 95 absorbed/50 residual. Actual rendered intact/first-damage/collapse day, original east mirror.
- After last controlled pose and genuine collapse, advance 600 exact stock updates with stock interpolation preparation and stock drawFrame every6 ticks, set paused only for controlled capture; no assignments to match clock or actor positions. Check renderClock parity, actual authority unchanged, visible moving mesh hashes evolve, settled count and actual mesh topology. Capture actual day at stock ages .0/.1/.5/1.3/3/6/10; actual trace expiry, no synthetic fragment injection.
- Actual terrain meshes/vertices/indices/matrices are read once from native scene, exact terrain SHA recorded; actual merged rubble geometry read from active renderer at same held time and camera after raw PNG frame (geometry raw is not persisted). Source part IDs, original index topology, actual instance matrix and each part range verified. Independently compute exact terrain triangle support and dense vertex/edge/centroid contacts outside game from actual packed rendered geometry; baseline defect versus candidate no penetration/float tolerance. Only report hashes and numerical geometry witness, no standalone source model files.
- Select nearest actual settled roof/beam by XZ bounds, verify actual projected screen coordinates and use existing free overhead camera at normal maximum zoom (never move actor after collapse). Capture same real static fragment day, then advance actual stock ticks to night without changing game clock, no fake lighting/game state. Require unchanged selected ID, XZ/index/pose hashes and whole rubble pose. Projection is evidence of framing only, actual visible art still requires visual review.
- 16 raw native PNGs per arm, all hash/size verified, controlled context and actual draw/active index/resource parity compared; candidate exact min/max within .02 world units and no new material/texture/visual batches, stock strategic footprint/navigation at same checkpoints equal, same actual game authority. Actual source/scene identity must pass; no fabricated context or data.
- Final comparator can only mark technical native A/B pass with art/device HOLD. Release requires owner artistic acceptance and actual handset measurements; current release unaffected.

## Current status
Fixture source prepared from exact existing runner/capture, no new runtime or lab. Static V8 JS syntax parsing completed for each of the three files (ESM imports stripped only for parser check); no native browser launch, no source/route preflight execution, no PNGs, no new CPU/device metrics. Executor went offline/reconnected during preparation. This is a checkpoint for future native QA, not evidence that the release candidate has passed.
