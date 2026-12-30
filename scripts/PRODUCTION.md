# Studio production pass for DOT

Base PR #225. No deployment, game file edits or scheduled worker. Use the same private state directory as AI Studio. Keep generated assets, captures and receipts private. Do not use the public client as the test target.

## Run

Python 3.10+, Node 22+, existing Studio Playwright or playwright-core, Chrome and Babylon.js with the matching loaders. Set CHROME_PATH if needed. Local checks used Babylon.js 9.40.0 for the offline fixtures. This does not change the LAB pin.

```sh
python scripts/test-production.py
python scripts/studio-production.py --queue scripts/production-sakura.json --state "$STUDIO_STATE"
python scripts/studio-gallery.py "$STUDIO_STATE" "$STUDIO_STATE/production/summary.json" "$FRAME_DIRECTORY" "$PRIVATE_EXPORT"
node scripts/retro-motion-check.mjs arena/apk-minion.js "$PRIVATE_EXPORT/Retro.glb"
```

FRAME_DIRECTORY is the parent of the frames.json path in the last summary entry. The local gallery embeds the private renders. Its GLB links use adjacent files. The controller needs a map from node names to the loaded meshes. Call bindFace(nodes) once per original robot, then call the returned function with {hp,max,attacking,damaged,moving,victory}, time and delta in seconds. Supply damaged only during the hit reaction. The original brow solids are reindexed into rigid Head children. Test the controller in the actual pose cache before considering integration. Do not replace the existing 110 baked combat poses with these rigged assets.

## Queue and supervision

A pass drains the supplied packages in descending priority. Inputs resolve relative to the queue file. IDs must be unique. Kinds rock, tree, foundation, pedestal and retro target the specific Classic layouts in the example queue. Each produces a candidate, never an in-place edit. Studio jobs use kind studio and an existing Studio queue. The original roles and scheduler remain responsible for internal parallelism. Do not enqueue completed Studio generation again.

Set review to true for one automatic renderer pass followed by QA. Optional job fields include priority, deadline and idle in seconds, memoryMiB, diskMiB and locks. Nested studio and retest processes use their own deadlines, with a longer outer limit. Watch production/active.json and production/summary.json. Blocked inputs generate deduplicated local WATCHDOG_EVENT files and leave the remaining queue runnable. A busy shared lease results in HOLD. A later pass can retry it. No background process runs after the pass. A cached model requires the same source, worker and valid output hashes.

## PLAYER SPY

Use kind inspect with the path of an existing receipt.json or a Studio frames.json. Review packets and PNG files stay under player-spy/review and appear in the private ART_REVIEW_INBOX.md. Import DOT's aliases in state/issue-aliases.json as an object mapping compact JSON strings [map,site,subject,rule] to approved IDs. Unmapped signals are local candidates only. Alias conflicts require DOT review. The SQLite ledger has one observation per canonical key and run. It cannot close an issue or certify an image.

When a fix is ready, supply state/ready-for-retest.json as an array of objects with id, manifest (relative to state) and sha256 (manifest bytes). Each changed build is assigned to PLAYER SPY on the next production pass. The original inspector still requires the exact source and network checks. A repeated defect reopens the issue. Lack of a signal only permits independent review. Use a paired native retest for visual acceptance. GPT receives a local inbox packet, with no automatic public upload or remote verdict.

## Local evidence and integration limits

See production-local-results.json. The 50 input hashes identify the exact local files. Counts measure rewritten primitives, excluding retained beacon meshes. All 102 images are controlled studio views. The detector checks blank, transparent, overexposed and magenta frames, unchanged comparisons, invalid transforms, light/draw state, roster, positions and simulation progress. It does not judge art quality.

Review rocks and tower bases first for triangle growth, contact and path clearance. Check near and distant LOD, wind, original collision boundaries, mobile GPU and actual match lighting before deployment. Keep the branch isolated. No Stable changes.
