# Classic: readable Hunter Drone at the red Sakura camp

At match follow-camera yaw about 81°, one foreground red maple overlapped the lower body and legs of the original Hunter Drone. At the default angle (~21°), neither camp needed this adjustment. The red camp was also obscured in the close DEV inspector at 90°.

The live near-camp filter runs on Sakura Battleground only. It selects no more than one foreground maple and routes that plant to its existing transparent-instance buffer. The maple goes back to its ordinary render path when it stops blocking the view, the player leaves or the Drone dies. No geometry placements, materials, hiding rules, routes or simulated values change. Use `?droneReadability=off` for an exact visual comparison.

```sh
node --test tests/classic-drone-canopy.mjs tests/classic-hunter-drone.cjs
# After installing playwright-core and making a Chromium binary available:
CHROMIUM=/path/to/chromium node tests/classic-drone-canopy-browser.cjs
DEV_CAMERA=1 CHROMIUM=/path/to/chromium node tests/classic-drone-canopy-browser.cjs
```

Optionally set `CLASSIC_DRONE_SCREENSHOTS` to a capture directory; run again with `FOCUS_OFF=1` into that directory for the original rendering path. `CLASSIC_VENDOR` optionally points to the repository's downloaded CDN Babylon libraries.

In mobile-emulated Chromium 844×390, the original 25-bone GLB loaded and the stock route approached to 89 units from both camps. Red at ~81°: one faded instance; red default and blue approach: zero. Red DEV: one; blue DEV: zero. The red canopy returned after leaving and after death. The existing `Warning` clip and cyan projectile still appeared, with 14 damage, 40 reward and the 24-second respawn timer intact. Pure tests cover no focus for other species and free camera without a selected monster. No physical phone/GPU benchmark was performed.
