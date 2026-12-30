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
def check_receipt(dest):
    receipt = dest / 'receipt.json'
    evidence = json.loads(receipt.read_bytes())
    if evidence['commit'] != args.commit or evidence['tree'] != args.tree:
        raise SystemExit('HOLD: cached identity mismatch')
    manifest = (dest / 'manifest.json').read_bytes()
    if hashlib.sha256(manifest).hexdigest() != evidence['digest'] or json.loads(manifest) != json.loads(raw):
        raise SystemExit('HOLD: cached manifest drift')
    if evidence['status'] == 'OBSERVED':
        if (not evidence.get('strictReady') or evidence['errors'] or evidence['candidates']
                or len(evidence['shots']) < 2 or not evidence['match'][-1]['over']
                or evidence['match'][-1]['winner'] not in (0, 1)):
            raise SystemExit('HOLD: incomplete cached observation')
        sources = json.loads(manifest)['sources']
        if {row['path'] for row in evidence['sources']} != set(sources):
            raise SystemExit('HOLD: incomplete source records')
        for row in evidence['sources']:
            if any(row[k] != sources[row['path']][k] for k in ('bytes','sha256')):
                raise SystemExit('HOLD: cached source mismatch')
        images = [('lobby.png', evidence['ui'])]
        for shot in evidence['shots']:
            if not shot['native'] or shot['commit'] != args.commit or not shot['phase']:
                raise SystemExit('HOLD: cached capture invalid')
            images.append((shot['name'],shot['sha256']))
        for name, expected in images:
            path = (dest / name).resolve(strict=True)
            if path.parent != dest.resolve() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise SystemExit('HOLD: image proof mismatch')
    # Preserve the original verdict. Only a validated packet goes to the private inbox.
    if evidence.get('shots') and evidence.get('sources'):
        packet = state/'player-spy'/'review'/hashlib.sha256(receipt.read_bytes()).hexdigest()
        if not (packet/'review.json').exists():
            try:
                runpy.run_path(str(here/'spy-review.py'))['inspect'](receipt,state,dest)
            except Exception as exc:
                raise SystemExit('HOLD: private review transfer failed '+str(exc))
    print(receipt,evidence['status'])
    raise SystemExit(0 if evidence['status']=='OBSERVED' else 2)


# Unchanged polls read completed receipts without contending with another renderer.
for attempt in range(2):
    dest = folder / str(attempt)
    if (dest / 'receipt.json').exists():
        check_receipt(dest)

with studio['lock'](state / 'resource-renderer.lock'):
    for attempt in range(2):
        dest = folder / str(attempt)
        receipt = dest / 'receipt.json'
        if receipt.exists():
            check_receipt(dest)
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
            check_receipt(dest)
    raise SystemExit('HOLD: crash budget exhausted')
