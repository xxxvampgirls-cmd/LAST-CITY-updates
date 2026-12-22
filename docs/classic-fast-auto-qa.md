# FAST AUTO QA · comparison without another simulation

The existing runner is the source of truth. It still advances the actual Classic fixed-step simulation; no public runtime, player controls, visual settings or artificial outcome changes are introduced.

- Default host: Cloudflare Pages (Sakura Garden, map 0). The default companion is the existing fox. Match preparation is advanced through the existing kickoff logic before issuing a pet command.
- Optional `QA_MEMORY=1` records Chromium's reported before/after JS heap, not GPU memory, a physical phone FPS measurement or proof of leak absence. Unavailable measurements are null and excluded from deterministic comparison.
- Pair comparison reads existing successful logs without starting Playwright or repeating a match. Supply exact expected HTML Git blobs (not release labels). Log identity and matched scenario, seed, map, orientation, step, speed, initial state and, in new logs, pet and cap must agree.
- Exit 0: no newly detected gating violation; 1: regression flags; 2: incomparable or incomplete evidence. Protected structure damage, protected wolf damage, increased blocked/overlap samples, sustained movement/overlap spikes, invalid result or pet state are flagged. Changed winner, duration, wall time, route workload, economy and heap differences remain diagnostics, not automatic balance/performance judgments.
- Legacy logs may omit pet identity/cap/heap; those fields cannot be reconstructed. The comparison does not replace real visual, animation, audio, touch and device FPS checks.

```sh
QA_BASELINE_INDEX=<stable-html-blob> EXPECT_INDEX=<candidate-html-blob> \
  node scripts/classic-fast-auto-qa.cjs --compare stable.log candidate.log
node --test tests/classic-fast-auto-qa-compare.test.cjs
```

Use an exact stable/candidate snapshot and captured successful logs. For feature toggles, identical expected HTML blob hashes are appropriate. Use the report before rerunning any expensive test. Fix the cause of a real failure before any rerun.
