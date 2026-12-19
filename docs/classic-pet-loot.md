# Classic companion coin pickup

This stage gives a nearby companion a second opportunity to gather an **existing** coin from its owner's credited neutral kill, after the original closest living hero pickup has had priority. Camp/Guardian/Lord values, the 0.55 s landing animation, the 45 s unclaimed expiry, original hero eligibility, XP, cooldowns, shop and combat stats are unchanged. A fallen or threatened owner cannot use the pet fallback. A creature with no valid hero final blow remains open to normal hero pickup only.

Passive companions may briefly approach one already-landed coin in unobstructed reach while their owner rests. They use the existing terrain/body checks, abort when combat, movement or a summon intervenes, and never teleport to a coin. A summoned companion only collects when its real idle body reaches the coin; its hidden passive visual does not count. Both types share the original settlement, wallet/guide cue and flight. A short gold glint marks a pet-assisted pickup; neither it nor the flight pays again.

Regressions: `node --test tests/classic-pet-loot.cjs tests/classic-fox-party.cjs tests/classic-fox-pose.cjs`, `node tests/classic-pet-loot-browser.cjs` (the real 844×390 Classic 5×5 simulation, controlled coin fixtures), and the pre-existing `tests/classic-treasure.cjs`.
