# Axe Ninja: combat motion
The Classic axe Ninja (`mayk.glb`, hero 1) previously bound five named clips that had only one unique packed pose. The shared Quaternius CC0 bank and other hero rigs are deliberately unchanged. The repaired groups retain their IDs and source frame lengths for the live renderer and DEV picker.

- Combo 2 winds up into a high cut; combo 3 follows through with a distinct heavy sweep. The two explicit combo commands select their own clips; ordinary strikes can still vary.
- «Буря» uses a full-body pivot and axe sweep. «Раскол» chains takeoff, swing and landing poses, around the existing contact point. Block braces with the weapon held in both hands.
- Existing two-handed IK, weapon model, hit scheduling and cooldowns are retained. A planted stance is grounded; the jump alone can leave the surface.

## Regression
Run `CLASSIC_BABYLON=/path/to/babylon.js node --test tests/classic-axe-motion.mjs` using Babylon.js 9.39.0 (same version as Classic). This checks actual bound Babylon groups, motion in the arm and leg chains, finite tracks, original frame ranges, unchanged other rigs and unchanged combat timing. The live touch probe verifies the same groups on the real MAYK model, plus original combat inputs and contact times. The control check may be run with `TEST_CLASSIC_URL=<origin> node tests/classic-axe-motion-browser.cjs` after installing Playwright Chromium. An optional `CHROMIUM` points to an existing Chromium binary. This is browser coverage, not a physical Android FPS test.
