# Targeted water-only effect contrast A/B

Historical PR257 legal dry-bank stock Oni fixture (exact source 8fbdd7338e9c00869b8be3deb15a350e1f78eca7, run 53224771847) adapted, not a second effect system. Exact isolated detached worktrees A=0b0ef2821201b0bee0fda9f9f32f912c35fbde4c and B=172688250e82fc4d29395164c02ef39ff2ff4eb1. Both objects must be available locally. **Only arena/atmosphere.mjs differs.** Original index, canonical native terrain manifest/PNG and expected identity remain exact. All pinned route bytes, external JS, serving committed files, no source override, blocked media; ordinary root with ordinary auto flags. Existing seeded RNG/fullscreen test instrumentation from PR257 retained. No release change, no device benchmark.

From the existing dispatcher test checkout, not either arena worktree:

```sh
D=tests/smart-combat-ui/character-combat-package
QA_WATER_VARIANT=A QA_REPO_ROOT="$A_WORKTREE" QA_ECONOMY_OUT="$OUT/A" node "$D/run-phase9-water-ab-leg.cjs" --verify-routes
QA_WATER_VARIANT=B QA_REPO_ROOT="$B_WORKTREE" QA_ECONOMY_OUT="$OUT/B" node "$D/run-phase9-water-ab-leg.cjs" --verify-routes
QA_WATER_VARIANT=A QA_REPO_ROOT="$A_WORKTREE" QA_ECONOMY_OUT="$OUT/A" node "$D/run-phase9-water-ab-leg.cjs"
QA_WATER_VARIANT=B QA_WATER_A_RECEIPT="$OUT/A/receipt.json" QA_REPO_ROOT="$B_WORKTREE" QA_ECONOMY_OUT="$OUT/B" node "$D/run-phase9-water-ab-leg.cjs"
node "$D/compare-phase9-water-ab.cjs" "$OUT/A/receipt.json" "$OUT/B/receipt.json" "$OUT/paired.json"
```

Preserve both receipts and all original PNGs even on HOLD. Native leg anchors stock ticks to 2s, uses the same legal isolated water channel dry bank, B must use A's recorded station, stock act and drawFrame. Normal HUD page screenshots are taken with the stock clock paused and checked before/after, alongside raw actual WebGL PNGs at warning and 18/26/34 fixed ticks (~.120/.253/.387 water age); no synthetic scene rendering. Legal positioning is existing QA test instrumentation, not a naturally occurring match encounter. No direct HP/gold/ability cooldown writes. Pair gates compare exact cast/warning/actor state, same nav/view/clock, water wave and spray radial sx×2 only, other blue-bolt transforms/material/count, same measured draw/active-index counters. Fail closed on unmatched evidence; no frame manipulation or exact pixel parity claim. Native actual matching and art acceptance remain pending. Fill rate/device FPS not measured.

Source-only comparator tests: node --test "$D/water-ab.test.cjs" (9/9 run locally), CJS/ESM syntax checked. Native Chromium not available locally.
