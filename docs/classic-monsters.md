# Classic · forest creature releases

## Aoi, shrine Cyberwolf
Original LAST CITY asset: no purchased model or redistributed marketplace source. The watertight/form-fitted body shapes, separate armor pieces, four articulated limbs, paw pads, neck/jaw, ears, and articulated tail were authored for this project. The generator creates the rig, assigns weights and emits **33** independently sampled actions, **24** joints, and approximately **6,080** triangles. Eight textureless PBR materials. The browser reads gzip-wrapped GLB once; two independently animated rigs share materials. Distant units stop animating; events reuse thin-instance particles.

Build/review:
```sh
blender -b --factory-startup -t 4 --python tests/build-cyberwolf.py -- --out /tmp/cyberwolf
gzip -9n -c /tmp/cyberwolf/cyberwolf.glb > arena/classic-monsters/cyberwolf.glb.gz
```
Authored forward +Z in match; use matching Blender -Y. `tests/audit-cyberwolf.py` is the Blender visual/weight/pose review script. Exported GLB SHA-256 `a93f7c6c54bded1a969ad8af66d95d1fd293f95d827c0aaf598551be491584be`.

All two mirrored XP camps use the new model. Existing rewards (five coins worth 40 total, 40 XP when applicable), match geography and camp respawn duration are unchanged. An attack consists of a fixed warning lane, a bounded pounce, and a single distance- and line-of-sight checked bite. Woodland sound cues are original WebAudio synthesis.

PR #12 was already merged (`5909429cdae297a7824de21d1b44a60240e7e7b7`); previous fall, reward and tower code remains in place. This change does not claim a revamp of every creature or performance on real Android/RTX 3060.

## Scarlet bronze shrine Scarab

Second original rig, separate from both the Cyberwolf and the existing Ore Beetle. Six independent articulated legs, opening mandibles and two hinged wing cases. **31** bones, **29** separately authored clips, **7,814** triangles and eight textureless PBR materials. Both mirrored Scarab gold camps use the new creature; the Ore Beetle is unchanged. The guard reflex reduces incoming damage only while the shell is shut. A fixed amber tell signals the charge, and a second collision check at the actual bite cancels late dodges. The kill still drops five coins worth 40 total.

`blender -b --factory-startup -t 4 --python tests/build-scarab.py -- --out /tmp/scarab`
Raw GLB SHA-256 `41e5151616c33aecd6ee569eb1d17b0ed5d8149046d0f0bc5c368dc97dba21af`. Use deterministic `gzip -9n` as with the wolf. The idle/ground/skin audit is in `tests/audit-scarab.py`; the terminal death pose is belly-down, not a rollover.

## Mechanical Lord, keeper of the bronze shrine

Third original textureless PBR rig: **33** joints, **27** distinct authored motions, **8,250** triangles, eight materials. It replaces only the Lord, not the Guardian or the heroes. His guarded stomp, frontal sweep and ring pulse have different fixed visual tells. Phases switch with the Lord's remaining HP; the pulse has a safe center. The original delayed spawn, original 200-gold / 10-drop reward and siege reinforcement remain. The new collapse ends with supported weight against the ground.
Build: `blender -b --factory-startup -t 4 --python tests/build-mechanical-lord.py -- --out /tmp/mechanical-lord`. The corresponding audit is `tests/audit-mechanical-lord.py`; raw GLB SHA-256 `40b9011a8c5c13b623534d0ea947a7f4b0d69fdfae54b9d413ea1bd4c4617026`. Gzip is deterministic and self-contained. Five original WebAudio sound events; no third-party audio.

## Ion-plated Plasma Beast

Fourth original model, a low crystal salamander with four independently weighted legs, a segmented flexible tail, a moving jaw and a swelling, luminous throat at discharge. **30** bones, **26** distinct sampled actions, **7,732** triangles, eight textureless materials. The two mirrored red camps use the new creature. It warns an aimed corridor, releases its charge at the matching .55 marker and recuperates; the victim can evade rather than taking a generic long-range hit. Original red buff, 40 XP and five coins worth 40 total remain.

`blender -b --factory-startup -t 4 --python tests/build-plasma-beast.py -- --out /tmp/plasmabeast`
Raw GLB SHA-256 `964a679c211ea9d84facac49b70bdde530f0f0d7191aa8b2e05c7ac3d252e1dc`; test rig and floor contact with `tests/audit-plasma-beast.py`. Build renders native four-leg motion and a settled belly-down pose.

The current Classic map review covered the six distinct camp labels and both bosses at two camera bearings/zoom levels. The Drone Hunter still uses a fallback body. The Energy Golem uses the older turtle rig, while the Ore Beetle and Guardian use pre-existing GLBs. None of those four has been represented as a completed remodel in this stage.

## Дрон-охотник · Hunter Drone

Original lacquer and copper clockwork crane automaton; no model marketplace or downloaded samples. Real 25-joint articulated native skeleton, 28 authored clips, 5,932 triangles, 423,835-byte deterministically compressed GLB. Source and headless pose audit are `tests/build-hunter-drone.py` and `tests/audit-hunter-drone.py`. Warning .70 sec, Discharge .60 sec with the contact at .55 of clip. The drone patrols its old 105-unit territory, probes around the player, and only damages once on the displayed line, with the old 14 attack. Obstructions, late dodges and leaving the territory negate a shot. Rewards remain five drops worth 40 gold, original XP, and a 24-second wait. Unique positional synthetic chirps, visible cyan beam, sparks and timed reassembly, using the already shipped living camp.
