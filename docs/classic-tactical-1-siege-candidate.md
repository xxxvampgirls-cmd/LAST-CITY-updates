# Tactical-1 — tested candidate, not released

- A concealed hero outside detection distance cannot acquire a new tower-assist lock or retain the bot's prior target. Offensive bot ultimates require a clear line to the primary target; defensive shield casts are unchanged.
- With a clear legal shot at an exposed base, a healthy bot ignores routine farming. Nearby visible defenders, siege assignments and emergency retreats remain eligible. The experimental extended attack distances are not included.
- Chromium 844×390 with ten loaded 3D hero rigs: 8/8 controlled base scenarios for both teams, including defended and protected bases, no page errors.
- Fixed-step 5×5, Last City, red player proxy, seed 241, cached exact gameplay scripts without 3D rendering: Classic 172.7 ended at 1017.02 s and candidate at 1094.13 s; both reached base destruction without illegal protected-structure damage. The winners differed, so this is not a balance or speed guarantee. No device FPS claim.
- Do not merge or release this checkpoint until the remaining individual AI scope and release validation are complete.

## Close threats: tanks

Both healthy tanks now prioritize an immediate visible threat in mutual attack range over chasing a farther weakened hero. Assassins and fighters retain their target rules. No range, damage, health, cooldown or movement stats changed. Ten role/side cases in rendered Chromium 844×390 passed. Paired fixed-step 5×5 on Chimera Factory, seed 242, reached red victory in both builds (1458.93 s before this change, 597.13 s after); no standard legality flags. These durations are observations from one condition, not a performance or balance generalization.

## Ranged target choice

In Classic field combat, archers and mages prefer a legal basic shot to a farther speculative pursuit. Reach and cooldown are unchanged; defended targets behind rock receive no bonus and exposed-base or reserved siege roles keep their rules. Rendered Chromium 844×390, ten rigs, 16/16 four-role cases: single legal shot, both available, cooldown, obstruction. Cached headless fixed-tick paired Sakura Garden map 0, seed 244, both completed as blue wins: 1718.35 s versus 1789.03 s, with no standard legality flags. No hardware FPS or across-seed balance claim.

## Fighters and assassins: tower edge

In Classic, a wounded enemy under an active tower is de-prioritized only if there is another immediately attackable, safer target. A minion screen still permits pursuit; healthy assassins can execute an unshielded target from outside the tower's shot range. No tower or hero stats changed. Rendered Chromium 844×390: 14/14 cases on both sides. The broad experimental penalty was rejected after a match reached the limit without a winner. The narrower variant and its prior baseline both ended Ice Citadel seed 247 at 1393.08 s with the same winner, score, and towers destroyed. This is not full balance or release coverage.
