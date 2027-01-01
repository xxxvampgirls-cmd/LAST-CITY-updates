"""Offline negative tests. Temporary receipts are never exported."""
import json
import runpy
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

here = Path(__file__).parent
lock = runpy.run_path(str(here / 'ai-studio-batch.py'))['lock']
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    bad = root / 'invalid.json'
    bad.write_bytes(b'{}')
    cmd = [sys.executable,str(here/'player-spy.py'),'--state',tmp,'--manifest',str(bad),
           '--commit','a'*40,'--tree','b'*40]
    def hold(reason):
        p = subprocess.run(cmd,capture_output=True,text=True,timeout=10)
        assert p.returncode==2 or p.returncode==1
        assert reason in p.stdout+p.stderr,(p.stdout,p.stderr)
    hold('HOLD')
    receipt, = root.rglob('receipt.json')
    with lock(root/'resource-renderer.lock'):
        hold('HOLD')
    evidence = json.loads(receipt.read_text())
    evidence['commit']='c'*40
    receipt.write_text(json.dumps(evidence))
    hold('identity mismatch')
    evidence['commit']='a'*40
    evidence['status']='OBSERVED'
    receipt.write_text(json.dumps(evidence))
    hold('incomplete cached observation')
    (receipt.parent/'manifest.json').write_bytes(b'{"changed":true}')
    hold('manifest drift')
    assert len(list(root.rglob('receipt.json')))==1
    print('PASS: unchanged poll under lease, identity, false observation and manifest tamper')
