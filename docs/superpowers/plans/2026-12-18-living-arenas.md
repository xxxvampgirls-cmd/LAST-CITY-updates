# Classic Living Arenas Implementation Plan

Classic only. Preserve boss, camp, AI, loot, movement and cooldown state.
1. Bind every countdown to the real match clock and spawn schedule, with separately testable stage boundaries.
2. Pair this with per-camp world geometry, visibility-budgeted UI, particles and audio. Keep all gameplay footprints unchanged.
3. Verify natural timed and DEV spawn for all roster labels, at least two camera angles, and desktop / mobile emulation; rerun the 5×5 browser smoke test and leave Evolution untouched.
4. Audit original heroes before replacement. Keep character replacements independently reviewable.
