# Classic: release of the Lava Golem’s Ember Seal

The normal 3D attack used a generic fixed point on the character and started drawing immediately. In the mobile Chromium match probe that was 42.8 canvas units from the crystal even while the hand had not fired. The existing hand attachment is retained; lobby and four angles of the battle pose did not justify changing its fit.

Only the Lava Golem’s basic ranged attack changes visually. Its release key now coincides with a short visual windup (60 ms). Babylon provides the tip of the animated crystal; the effect locks it in world space once, so recoil cannot drag the shot. It arrives at the existing 200 ms hit. Generic 2D geometry, damage, cooldowns, other basic attacks, abilities, audio events and Evolution are unchanged.

Run `node tests/classic-lava-release-browser.cjs` with Playwright Chromium. Repeat with `LAVA_TOUCH=1` for touch layout, and optionally `LAVA_FOCUS_SCREEN=/tmp/ember` to capture rendered frames. The scenario selects the real 3D hero, starts a match, makes a normal attack and measures the actual Canvas projectile stroke against the skinned prop. The controlled camera and clock are test instrumentation, not performance or live device evidence.
