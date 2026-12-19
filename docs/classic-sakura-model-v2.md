# Classic: Sakura model pass

Scope: [#71](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/issues/71). The original shrine duelist now has a rounder sculpted head, separately layered eyes and forehead locks, lacquered shoulder plates, a shaped chest guard, split waist plates and greaves. The embroidered dress and glazed naginata preserve the character's identity. The portrait is rendered from the same rig.

Original game-owned/created source only. KayKit Adventurers was reviewed for stylization and Mint Female Samurai Warrior for armor and polearm reference; no geometry or textures from those libraries are included.

- Blender 4.3.2 source: tests/build-sakura.py; provenance: tests/sakura-source.json.
- GLB gzip: 487,582 B; 11,492 tris; six primitives, 32 joints.
- 22 animation groups' channel times and values identical to the previous public GLB; Blender audit sampled 176 poses. Strike sockets, weapon, floor, and ability data unchanged. No game logic, balance, menus, or Evolution edits.
- Build: `blender -b --python-exit-code 1 --python tests/build-sakura.py -- --out /tmp/sakura`; compress with `gzip -n -9 -c`.
- Do not publish without visual review of the actual mobile lobby and Babylon 5×5 battle with the updated GLB, plus exact green CI.
