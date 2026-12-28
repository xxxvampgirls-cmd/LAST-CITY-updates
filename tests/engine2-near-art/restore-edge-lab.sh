#!/usr/bin/env bash
# Rehydrate isolated native Sakura experiment after a disposable runner reset.
# No repo checkout or production mutation. Explicit new target directory only.
set -euo pipefail
target=${1:?usage: restore-edge-lab.sh NEW_DIRECTORY}
test ! -e "$target" || { echo "Refusing to overwrite $target" >&2; exit 1; }
mkdir -p "$target/near-art" "$target/materials" "$target/public-1810"
root=$(cd "$target" && pwd)
repo=https://raw.githubusercontent.com/xxxvampgirls-cmd/LAST-CITY-updates
main=cf3b3fdc22030f3d519e8f4a0436f75dadad8172
lab=958503feffee37942c05c0b913edbb6a7323e1c5
fetch(){ curl -LfsS --retry 2 --connect-timeout 20 --max-time 120 "$repo/$1/$2" -o "$3"; }
export repo main lab root
export -f fetch
files=(classic-world-nature-preview-v2.mjs classic-world-nature-composition.patch classic-terrain-nature-composition.patch babylon-engine-nature-composition.patch classic-third-horizon-nature-night.mjs nature-composition-sha256.json nature-edge-band.mjs nature-edge-band.test.mjs nature-local-contrast.mjs nature-local-contrast.test.mjs classic-world-nature-edge-reconstructed.patch classic-terrain-nature-edge-reconstructed.patch classic-world-nature-edge-final.patch babylon-engine-nature-edge-final.patch nature-edge-final-sha256.json nature-edge-reconstructed-sha256.json nature-pack.mjs nature-ground-loader.mjs nature-ground-kernel.mjs nature-ground-worker.mjs classic-nature-hybrid-pack.bin.gz rounded-foliage-atlas.webp green-foliage-atlas.webp nature-horizon.mjs nature-contact.mjs nature-meadow.mjs nature-meadow-decor-v2.mjs nature-ridge.mjs nature-night.mjs nature-fortress-art.mjs nature-fortress-uv.mjs ground-microdetail.png stone-moss-albedo-atlas.jpg terrain-albedo-atlas.jpg test-native-nature-edge-final.cjs)
printf '%s\n' "${files[@]}" | xargs -P 5 -n 1 bash -c 'fetch "$lab" "tests/engine2-near-art/$0" "$root/near-art/$0"'
for f in sakura-horizon-painted.jpg sakura-fortress-emission.png sakura-fortress-trim.jpg; do fetch "$lab" "tests/engine2-materials/$f" "$root/materials/$f"; done
for f in babylon-engine.mjs classic-terrain.mjs; do fetch "$main" "arena/$f" "$root/public-1810/$f"; sed 's/\r$//' "$root/public-1810/$f" >"$root/near-art/$f"; done
cd "$root/near-art"
patch --batch -o classic-world-nature-preview-v9.mjs classic-world-nature-preview-v2.mjs classic-world-nature-composition.patch
patch --batch -o classic-terrain-nature-v3.mjs classic-terrain.mjs classic-terrain-nature-composition.patch
patch --batch -o babylon-engine-nature-composition.mjs babylon-engine.mjs babylon-engine-nature-composition.patch
python3 - <<'PY'
from pathlib import Path
import json,hashlib
for name,expected in json.loads(Path('nature-composition-sha256.json').read_text()).items():
 data=Path(name).read_bytes();assert hashlib.sha256(data).hexdigest()==expected,(name,'V9 SHA256 mismatch')
print('V9 exact source/assets verified')
PY
patch --batch -o classic-world-nature-edge-reconstructed.mjs classic-world-nature-preview-v9.mjs classic-world-nature-edge-reconstructed.patch
patch --batch -o classic-terrain-nature-edge-reconstructed.mjs classic-terrain-nature-v3.mjs classic-terrain-nature-edge-reconstructed.patch
patch --batch -o classic-world-nature-edge-final.mjs classic-world-nature-edge-reconstructed.mjs classic-world-nature-edge-final.patch
patch --batch -o babylon-engine-nature-edge-final.mjs babylon-engine-nature-composition.mjs babylon-engine-nature-edge-final.patch
python3 - <<'PY'
from pathlib import Path
import json,hashlib
for name,expected in json.loads(Path('nature-edge-final-sha256.json').read_text()).items():
 if name=='nature-edge-reconstructed-render-report.json':continue # historical evidence, not runtime
 data=Path(name).read_bytes();assert hashlib.sha256(data).hexdigest()==expected,(name,'007 SHA256 mismatch')
print('007 exact runtime/source verified')
PY
node nature-edge-band.test.mjs
node nature-local-contrast.test.mjs
echo "Restored $root; browser launch remains separate."
