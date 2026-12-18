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
