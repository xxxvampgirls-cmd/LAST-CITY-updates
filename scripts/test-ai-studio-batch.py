"""Integration checks and interleaved benchmark with real Studio jobs."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import statistics
import subprocess
import sys
import tempfile
import time

HERE = Path(__file__).resolve().parent
RUN = HERE / 'ai-studio-batch.py'
SPEC = importlib.util.spec_from_file_location("runner", RUN)
runner = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(runner)
QUEUE = HERE / 'ai-studio-batch.json'
BATCH = runner.load(QUEUE)
ID = BATCH["id"]


def command(state, slots, *extra):
    return [sys.executable, '-I', str(RUN), '--state', str(state),
            '--jobs', str(slots), *map(str, extra)]


def run(state, slots, *extra, code=0):
    start = time.perf_counter()
    p = subprocess.run(command(state, slots, *extra), capture_output=True, timeout=90)
    seconds = round(time.perf_counter()-start, 5)
    assert p.returncode == code, (p.stdout, p.stderr)
    if code:
        return
    data = runner.load(state / ID / "manifest.json")
    assert data['status'] == 'DOT_REVIEW'
    return seconds, data


def cached(data):
    return {role for role,r in data['jobs'].items() if r['cached']}


def artifacts(data):
    return {role:r['artifacts'] for role,r in data['jobs'].items()}


def exercise(tmp, rounds):
    roles = set(runner.ROLES)
    times = {1: [], 4: []}
    baseline = None
    for i in range(rounds):
        for slots in ([1,4] if i%2==0 else [4,1]):
            state = tmp / f"run-{i}-{slots}"
            seconds, data = run(state, slots)
            assert not cached(data)
            jobs = list(data['jobs'].values())
            assert len({r['pid'] for r in jobs}) == 4
            if slots == 4 and (runner.os.cpu_count() or 1)>=4:
                assert max(r['started_ns'] for r in jobs)<min(r['finished_ns'] for r in jobs)
            if baseline is None:
                baseline = artifacts(data)
            assert baseline == artifacts(data)
            times[slots].append(seconds)
            print(i, slots, seconds, data['integration_seconds'],data['package']['sha256'][:12], flush=True)
    print("medians", *(statistics.median(v) for v in times.values()))
    seconds, d = run(state, 4)
    assert cached(d) == roles
    print("resume", seconds)
    j = d['jobs']['WORLD']
    file = state/'cache'/'WORLD'/j['key']/j['attempt']/'out'/'garden-721.glb'
    file.write_bytes(file.read_bytes()[:-7])
    seconds,d = run(state, 4)
    assert cached(d) == roles-{'WORLD'} and artifacts(d) == baseline
    print("corrupt WORLD repaired", seconds)
    queue = runner.load(QUEUE)
    queue['tasks'][1]['seeds'][0] += 99
    local = tmp/'queue.json'
    runner.atomic(local, queue)
    _,changed = run(state, 4, '--queue',local)
    assert cached(changed) == roles-{'ARCHITECT'}
    assert artifacts(changed)['ARCHITECT'] != baseline['ARCHITECT']
    queue['tasks'].append(queue['tasks'][0])
    runner.atomic(local, queue)
    run(state,4,'--queue',local,code=2)
    with runner.lock(state/ID/'batch.lock'):
        run(state,4,code=2)
    print("selective invalidation, duplicate & busy lock passed")
    interrupted = tmp/'interrupted'
    p = subprocess.Popen(command(interrupted,1),stdout=subprocess.DEVNULL)
    try:
        start = time.monotonic()
        while time.monotonic()-start < 15:
            manifest = interrupted / ID / 'manifest.json'
            if manifest.exists() and runner.load(manifest)['jobs']['WORLD']['status']=='validated':
                receipts=list((interrupted/'cache'/'ARCHITECT').glob('*/receipt.json'))
                if receipts and runner.load(receipts[0]).get('pid'):
                    time.sleep(.18)
                    break
            time.sleep(.01)
        assert p.poll() is None
    finally:
        p.kill()
        p.wait()
    seconds,restored = run(interrupted,4)
    assert 'WORLD' in cached(restored) and artifacts(restored)==baseline
    assert len(list((interrupted/'cache'/'ARCHITECT').glob('*/*/out/result.json')))==1
    print("forced stop resumed", sorted(cached(restored)), seconds)
    run(state,4,'--queue',QUEUE,'--timeout',0,'--state',tmp/'timeout',code=1)
    assert runner.load(tmp/'timeout'/ID/'manifest.json')['status']=='HOLD'
    print("timeout HOLD passed")
    queue=runner.load(QUEUE)
    world,arch,engine,qa=queue["tasks"]
    world.update(priority=10,locks=["renderer"])
    arch.update(priority=90,locks=["renderer"])
    qa.update(needs=["WORLD","ARCHITECT"])
    runner.atomic(local,queue)
    _,chain=run(tmp/'chain',4,'--queue',local)
    assert chain["order"][0]=='ARCHITECT'
    jobs=chain["jobs"]
    assert jobs["ARCHITECT"]["finished_ns"]<=jobs["WORLD"]["started_ns"]
    assert jobs["WORLD"]["finished_ns"]<=jobs["QA"]["started_ns"]
    queue["tasks"][0]["needs"]=["QA"]
    runner.atomic(local,queue)
    run(tmp/'chain',4,'--queue',local,code=2)
    del world['needs']
    engine["retries"]=1
    runner.atomic(local,queue)
    run(tmp/'failed',4,'--queue',local,'--timeout',0,code=1)
    failed=runner.load(tmp/'failed'/ID/'manifest.json')['jobs']
    assert failed['ENGINE']['tries']==2 and failed['QA']['status']=='blocked' and 'pid' not in failed['QA']
    print('priority, exclusion, prerequisites, cycle and retries passed')
    # Synthetic evidence exercises the inbox adapter in temporary directories only.
    import struct,zlib
    def chunk(tag,content):
        return struct.pack('>I',len(content))+tag+content+struct.pack('>I',zlib.crc32(tag+content))
    pic=(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',2,1,8,2,0,0,0))
         +chunk(b'IDAT',zlib.compress(bytes(range(7))))+chunk(b'IEND',b''))
    frames=[]
    for name in ['test.png','after.png']:
        (tmp/name).write_bytes(pic)
        frames.append(dict(name=name,native=True,backend='TEST',checkpoint='test',resolution=[2,1],
                           camera=dict(view=list(range(16)),projection=list(range(16))),
                           light=dict(lights=['test']),sha256=hashlib.sha256(pic).hexdigest(),
                           commit=BATCH['source'],draws=2,indices=6))
    ev={'ticket':d['ticket'],'commit':BATCH['source'],'version':'TEST','prior':'TEST','scope':'performance',
        'performance':'not measured','limits':'adapter fixture','selected':{'WORLD':'garden-721.glb'},
        'frames':frames}
    inbox=tmp/'ART_REVIEW_INBOX.md'
    inbox.write_bytes(b'')
    path=tmp/'evidence.json'
    runner.atomic(path,ev)
    assert run(state,4,'--evidence',path)[1]['art']=='DRAFT_FOR_DOT'
    for k, bad in [('light',{}),('camera',{}),('draws',3)]:
        original=frames[1][k]
        frames[1][k]=bad
        runner.atomic(path,ev)
        run(state,4,'--evidence',path,code=2)
        frames[1][k]=original
    runner.atomic(path,ev)
    inbox.write_text(d['ticket'])
    assert run(state,4,'--evidence',path)[1]['art']=='ALREADY_QUEUED'
    (tmp/'test.png').write_bytes(b'bad')
    run(state,4,'--evidence',path,code=2)
    assert (state/ID/'ART_REVIEW_INBOX.md').read_text().startswith('HOLD')
    print("art draft, deduplication and stale frame rejection passed")


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--rounds',type=int,choices=range(1,6),default=1)
    with tempfile.TemporaryDirectory() as temp:
        exercise(Path(temp),parser.parse_args().rounds)
