# Phase9 combined UI canonical terrain A-only target

This is the existing native A-source capture path from run-phase9-terrain-diagnostic.cjs, with the later Oni, B ordinary replay, C fallback and full-match work removed. It does not simulate or alter terrain painting or the worker.

Exact runtime source: detached 806429f31ae19d00cc7bcf3a0cdfbd03ef4b1c37, tree fa07c3382e6ebd1fb35de8d3df9bba6428e4d30e (combined UI e269c894 index). Connector compare 0b0ef282...806429f shows only arena/index.html changed; all other arena bytes, including prior PNG/manifest, are still exact accepted 0b0ef. The new index is 631977 bytes, SHA-256 a23cd5b4549b863a2943cc239274925288e41e96cb0b235ea395918448de1d57.

The 54 old route pins and actual external pins are inherited from the exact all-ten package. Only index pin changes. Prior canonical identity e8c8ffb81ede3fc7194b0e47730e4b69be5a6f6edaca4b2f9a4f3a6ba3028165 is deliberately old; expected raw and paint are prior parity gates, *not* newly generated output. New identity/bytes remain unknown until real native capture.

## Existing fixed scoped-followup dispatcher

Use the dispatcher checkout for the pinned test script and the existing terrain-png.cjs encoder; use an isolated detached worktree with exact 806429f runtime, not the published or release-candidate arena. Verify/fetch that known detached commit first. Since the runner checks HEAD:arena against the exact detached candidate root tree, test-only additions in its worktree are acceptable; any runtime change is not.

```sh
candidate=806429f31ae19d00cc7bcf3a0cdfbd03ef4b1c37
git worktree add --detach "$WORKTREE" "$candidate"
test "$(git -C "$WORKTREE" rev-parse HEAD)" = "$candidate"
child="$GITHUB_WORKSPACE/tests/smart-combat-ui/character-combat-package/run-phase9-ui-terrain-capture.cjs"
QA_REPO_ROOT="$WORKTREE" QA_ECONOMY_OUT="$QA_ECONOMY_OUT/ui-terrain-capture" node "$child" --verify-routes
QA_REPO_ROOT="$WORKTREE" QA_ECONOMY_OUT="$QA_ECONOMY_OUT/ui-terrain-capture" node "$child"
```

Run the existing Chromium installation once; keep other child results independent. No need to replay the full match, all-ults, or notice fixture. No release route is changed. Output must be outside worktree arena. Clean the disposable worktree only after preserving its artifacts.

## Required receipt before updating candidate pins

Exactly one native A boot at prior software profile (832×384, DPR1.44, Ultra, capture flag only; normal production defaults internally active). Actual canonical-native-worker metadata and 2048² RGBA chunks reconstruct real raw bytes; exact current hash compared to metadata. Unchanged existing terrain-png encoder writes actual PNG and generated manifest. Compare all 34 source identity rows to exact bytes actually served from committed tree and to prior source order/rows; only index source entry and identityInputs.sources may change. Retain prior exact raw and paint hashes. The actual production loadPrebake function is invoked in same page with actual new worker identity and exact old committed manifest; it must reject before PNG fetch (manifest identity mismatch, zero old PNG requests). No second boot, no source override. Preserve original native scene image and exact source/hash receipts.

Only use new PNG/manifest artifacts if receipt.status is PHASE9_UI_CANONICAL_CAPTURE_PASS_REPLAY_REQUIRED and all gates true. A HOLD stays diagnostic; never retag old metadata or invent new identifiers. Artifact names sakura-ultra2048.png, sakura-ultra2048.json, phase9-ui-canonical-native-A.png, receipt.json. Receipt reports PNG and manifest Git blob SHA, SHA-256, byte length, actual worker identity/raw/paint, source rows, nav and scene witnesses, old reject. Native UI runner then needs these verified artifacts and freshly generated route pins in its isolated candidate. Ordinary replay, actual UI evidence, ART and mobile hardware release acceptance remain separate.

Runner SHA-256 11a464b0ebef66c032add0ab51a67c9fb3366a2912e89c5621571709e9d69732; pins SHA-256 1c22a63fbf980b169b53f60364d61962568005584e6b43b7b94bff483ee74a69. Existing terrain-png.cjs SHA-256 b81999b13035a50175ee2d1c13faaf498e5c5d2fc75ab002590a6866ebe7ce54.
