# Classic match retry
The result screen's «Повторить» keeps the same match type, hero, map and selected orientation. In a guided match it restarts the tutorial rather than silently launching an ordinary battle. If the player already accepted portrait play during the match, the retry stays unlocked in portrait and does not request landscape again. Returning to the lobby and starting another match still uses the existing first-launch orientation behavior.

No scoring, rewards or saved data format changed. The browser regression completes two rounds in one profile through the ordinary result handler, confirms one reward per round, checks a challenge egg, and validates persistence on refresh. It covers guided defeat at 390×844, challenge victory at 390×720, classic victory at 844×390, and desktop defeat.

Run with `TEST_CLASSIC_URL=<origin> node tests/classic-match-retry-browser.cjs`. The deterministic verification disables 3D; a separate rendered-browser smoke test repeats the portrait guided case in Babylon.
