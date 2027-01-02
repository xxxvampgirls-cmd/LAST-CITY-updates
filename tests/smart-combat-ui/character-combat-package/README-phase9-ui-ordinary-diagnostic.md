# Phase9 ordinary native UI diagnostic, prior terrain parity stays HOLD

Artifact source: actual run 53288716520 targeted job 165027990889 artifact 18461659083, 11/12 HOLD only exactPriorPixels. The ordinary diagnostic candidate is detached b1f8ae0402845832a0ad5650028cfbb3bc2e09ee tree 969d0ba5dfb60c2ad49ec361459edd624cbfb3f6, parent 806429f31ae19d00cc7bcf3a0cdfbd03ef4b1c37. Connector compare verifies only arena/terrain-prebake/sakura-ultra2048.png and .json replaced with the genuine original capture bytes. Prior canonical artifacts in 806 and live/release refs remain unchanged. The combined UI index remains exact e269c894682d2275a2309568d4c3cf1fb099b162.

A original PNG blob 7fba63184f6956328b220c847def216e1dea06e0, SHA256 d728a254369fb6fb27e8daef20068aac63a7a0f91a090eac9257bb26f30a88bb, 11237048 bytes. A original JSON blob 88e245572c912dabf74d2069de7457b03d48abf1, SHA256 cc75eec62b95245772f8b73b5b78ca49dc7dbb923ce9e5a2aefa216fe27c8287, 93166 bytes. Exact native identity 65ca8223965fe5da5f51ee3c8c9118c23ac07d80124660bdb886039b60856fd7, raw 1540e8f060e22c63997db98c9aed775cbfae0eb68320ccc827d7eb5456cb0116, paint 70bcc905dd220409061c20cdfb1ea34a7eab7572736019077634cfb6813feb5b. Old accepted comparison identity e8c8ffb81ede3fc7194b0e47730e4b69be5a6f6edaca4b2f9a4f3a6ba3028165; raw/paint differ. No new capture, no retag, no recompression, no regrade. The runner pins all actual bytes and the entire A receipt summary, and requires the prior-pixel gate false regardless of UI result.

## Fixed scoped-followup dispatcher child

Use the exact detached diagnostic-only worktree. Do not check out or modify the active release branch. The runner must see detached HEAD and exact committed arena bytes, and it verifies that only the two genuine A artifact files differ versus 806429f; no source or runtime route override is accepted.

```sh
candidate=b1f8ae0402845832a0ad5650028cfbb3bc2e09ee
git worktree add --detach "$WORKTREE" "$candidate"
test "$(git -C "$WORKTREE" rev-parse HEAD)" = "$candidate"
child="$GITHUB_WORKSPACE/tests/smart-combat-ui/character-combat-package/run-phase9-ui-ordinary-diagnostic.cjs"
node --test "$GITHUB_WORKSPACE/tests/smart-combat-ui/character-combat-package/diagnostic-ui-hold.test.cjs"
QA_REPO_ROOT="$WORKTREE" QA_ECONOMY_OUT="$QA_ECONOMY_OUT/ui-ordinary-diagnostic" node "$child" --verify-routes
QA_REPO_ROOT="$WORKTREE" QA_ECONOMY_OUT="$QA_ECONOMY_OUT/ui-ordinary-diagnostic" node "$child"
```

Preflight may pass, but native process exits 1 intentionally because release prior-pixel HOLD is never accepted. Inspect receipt.json and original native PNGs instead of using a successful exit code as a release decision. The exact existing stock capture-phase9-ui-native.mjs SHA a5b1c6b29d69b8d63edbaa8001d7631a8b00ef7ce42850bfba2b3995541fec89 stays unchanged.

Ordinary root loads with the exact A software startup profile 832×384, DPR1.44, Ultra. Before any UI evidence, production static terrain replay must actually load A PNG exactly once, identity/raw/png match and no manual parameters/capture mode. Only then resize the same scene to 844×390 for actual stock held Oni aim and paired no-aim/aim screenshots; the same natural bot-assisted match can resize to 667/844/915 for real earned ward/pierce counter offers and try legitimate held-joystick purchase. Missing encounter, pixel/layout/stock input witness or replay mismatch remains incomplete; never inject counters, gold or game state. Software browser only, no physical device or final ART claim.

Receipt is always status HOLD, releaseEligible false, priorPixelParityAccepted false, gates.exactPriorPixels false. Separate nativeUiEvidence.trustedSourceAndReplay and aim/ward/pierce/earnedBuy/all distinguish proven diagnostic results; strictReady90s is separately retained, and slow readiness adds its own HOLD reason. Actual release status never changes even if all hypothetical UI evidence and readiness are green (unit tests). Partial native proof can be inspected without falsely accepting the prior pixel gate.

No new source system, no extra A capture, no full match or all-ten ultimate suite repeated, no remote ref/deployment. Moving inline aim/shop functions outside the hashed index would require changing index dispatch or runtime override; do not bypass the canonical source identity merely to avoid this gate.
