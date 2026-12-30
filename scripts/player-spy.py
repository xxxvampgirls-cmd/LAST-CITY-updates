"""Invoke the inspector in the existing Studio state directory."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import runpy
import subprocess

here = Path(__file__).resolve().parent
studio = runpy.run_path(str(here / 'ai-studio-batch.py'))
parser = argparse.ArgumentParser()
for arg in ('state','manifest','commit','tree'):
    parser.add_argument('--'+arg, required=True)
args = parser.parse_args()
state = Path(args.state).resolve(strict=True)
raw = Path(args.manifest).read_bytes()
digest = hashlib.sha256(raw).hexdigest()
key = hashlib.sha256(studio['encode']([json.loads(raw),args.commit,args.tree])).hexdigest()
folder = state / 'player-spy' / key
folder.mkdir(parents=True,exist_ok=True)
with studio['lock'](state / 'resource-renderer.lock'):
    for attempt in range(2):
        dest = folder / str(attempt)
        receipt = dest / 'receipt.json'
        if receipt.exists():
            status = json.loads(receipt.read_bytes())['status']
            print(receipt,status)
            raise SystemExit(0 if status=='OBSERVED' else 2)
        if dest.exists():
            continue
        dest.mkdir()
        (dest/'manifest.json').write_bytes(raw)
        try:
            result = subprocess.run(['node',str(here/'player-spy-run.mjs'),str(dest),
                                     args.commit,args.tree,digest],timeout=1500,
                                    env={**os.environ,'STUDIO_RENDERER_LEASE':str(state)})
        except subprocess.TimeoutExpired:
            print('HOLD timeout',dest)
            raise SystemExit(2)
        if receipt.exists():
            print(receipt)
            raise SystemExit(result.returncode)
    raise SystemExit('HOLD: crash budget exhausted')
