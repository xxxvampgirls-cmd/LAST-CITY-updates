"""Bounded production pass sharing AI Studio cache, atomic writes and OS leases."""
import argparse
import contextlib
import ctypes
import os
from pathlib import Path
import re
import runpy
import shutil
import sqlite3
import subprocess
import sys
import time
import uuid

HERE = Path(__file__).resolve().parent
studio = runpy.run_path(str(HERE / 'ai-studio-batch.py'))
atomic, load, lock, digest, encode = (studio[k] for k in ('atomic','load','lock','digest','encode'))
KINDS = {'rock','tree','foundation','pedestal','retro','studio','inspect','retest'}

def resources():
    if os.name == 'nt':
        info = (ctypes.c_uint64 * 8)()
        info[0] = ctypes.sizeof(info)
        if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(info)):
            raise OSError('GlobalMemoryStatusEx')
        return info[2] >> 20
    if Path('/proc/meminfo').exists():
        for line in Path('/proc/meminfo').read_text().splitlines():
            if line.startswith('MemAvailable:'):
                return int(line.split()[1]) // 1024
    return os.sysconf('SC_AVPHYS_PAGES') * os.sysconf('SC_PAGE_SIZE') >> 20

def supervise(cmd, out, deadline, idle, event):
    start = progress = time.monotonic()
    log = out / 'worker.log'
    previous = -1
    with log.open('wb') as output:
        child = subprocess.Popen(cmd,stdout=output,stderr=subprocess.STDOUT)
        try:
            while child.poll() is None:
                now = time.monotonic()
                size = log.stat().st_size
                if size != previous:
                    previous, progress = size, now
                if now-start >= deadline or now-progress >= idle:
                    raise TimeoutError('deadline' if now-start>=deadline else 'idle')
                if shutil.disk_usage(out).free < 64*1024**2:
                    raise OSError('disk reserve')
                event(pid=child.pid,idle_s=round(now-progress,2),bytes=size)
                try:
                    child.wait(timeout=.25)
                except subprocess.TimeoutExpired:
                    pass
            if child.returncode:
                raise RuntimeError('worker exit '+str(child.returncode))
        finally:
            if child.poll() is None:
                child.kill()
                child.wait()

def driver(kind, path, out, state, limit):
    if kind=='studio':
        # Studio owns its own child processes, retries and per-resource leases.
        return [sys.executable,str(HERE/'ai-studio-batch.py'),'--queue',str(path),
                '--state',str(state),'--timeout',str(max(1,limit//6))]
    if kind=='inspect':
        return [sys.executable,str(HERE/'spy-review.py'),str(path),str(state),str(out)]
    if kind=='retest':
        m=load(path)
        return [sys.executable,str(HERE/'player-spy.py'),'--state',str(state),
                '--manifest',str(path),'--commit',m['commit'],'--tree',m['tree']]
    return ['node',str(HERE/'studio-assets.mjs'),kind,str(path),str(out)]

def ingest_retest(path,state,attempt):
    m=load(path)
    probe=digest(encode([m,m['commit'],m['tree']]))
    results=list((state/'player-spy'/probe).glob('*/receipt.json'))
    if len(results)!=1:
        raise ValueError('ambiguous or missing retest evidence')
    runpy.run_path(str(HERE/'spy-review.py'))['inspect'](results[0],state,attempt)

def run(queue,state):
    state.mkdir(parents=True,exist_ok=True)
    work=state/'production'
    work.mkdir(exist_ok=True)
    plan=load(queue)
    tasks=plan['packages'][:]
    intake_hold=None
    if (state/'ready-for-retest.json').exists():
        try:
            tasks.extend(runpy.run_path(str(HERE/'spy-review.py'))['retests'](state))
        except Exception as error:
            intake_hold=dict(id='retest-intake',status='HOLD',reason=str(error))
            print('HOLD retest intake',error,file=sys.stderr)
            atomic(work/'retest-hold.json',dict(reason=str(error)))
    seen=set()
    for job in tasks:
        name=job['id']
        if (not re.fullmatch('[A-Za-z0-9_-]{1,80}',name) or name in seen or
            job['kind'] not in KINDS or not isinstance(job.get('priority',0),int)):
            raise ValueError('invalid package '+str(name))
        seen.add(name)
    summary=[intake_hold] if intake_hold else []
    with lock(work/'dispatch.lock'):
        ordered=sorted(tasks,key=lambda t:-t.get('priority',0))
        for job in ordered:
            name,kind=job['id'],job['kind']
            row=dict(id=name,kind=kind,status='HOLD')
            summary.append(row)
            start=time.monotonic()
            try:
                path=(queue.parent/job['input']).resolve(strict=True)
                source=digest(path.read_bytes())
                worker=HERE/('spy-review.py' if kind=='inspect' else 'studio-assets.mjs')
                key=digest(encode([kind,source,digest(worker.read_bytes())]))
                dest=work/key
                dest.mkdir(exist_ok=True)
                receipt=dest/'receipt.json'
                row.update(key=key,source=source)
                if kind not in ('inspect','studio','retest') and receipt.exists():
                    stored=load(receipt)
                    if stored['key']==key and stored['files'] and all(
                        (dest/f).is_file() and digest((dest/f).read_bytes())==h
                        for f,h in stored['files'].items()):
                        row.update(status='CACHED',files=stored['files'])
                        continue
                with contextlib.ExitStack() as leases:
                    for resource in sorted(set(job.get('locks',[]))):
                        if not re.fullmatch('[a-z0-9_-]{1,48}',resource) or kind in ('retest','studio'):
                            raise ValueError('lease configuration')
                        leases.enter_context(lock(state/('resource-'+resource+'.lock')))
                    mem=resources()
                    disk=shutil.disk_usage(work).free>>20
                    row.update(memoryMiB=mem,diskMiB=disk)
                    if mem<max(256,job.get('memoryMiB',512)) or disk<max(128,job.get('diskMiB',256)):
                        raise OSError('resource reserve')
                    attempt=dest/uuid.uuid4().hex
                    attempt.mkdir()
                    limit=max(2,min(3600,int(job.get('deadline',180))))
                    idle=max(1,min(limit,int(job.get('idle',45))))
                    def event(**fields):
                        atomic(work/'active.json',dict(id=name,key=key,updated=time.time(),**fields))
                    cmd=driver(kind,path,attempt,state,limit)
                    if kind in ('studio','retest'):
                        # Nested Studio CLI has its own timeout and may not log until the end.
                        limit=max(1800,limit)
                        idle=limit
                    try:
                        supervise(cmd,attempt,limit,idle,event)
                    except RuntimeError:
                        if kind=='retest':
                            # A failed retest may still contain verified evidence of a recurrence.
                            ingest_retest(path,state,attempt)
                        raise
                    if kind=='retest':
                        ingest_retest(path,state,attempt)
                    if digest(path.read_bytes())!=source:
                        raise ValueError('source changed during run')
                    files={f.relative_to(dest).as_posix():digest(f.read_bytes()) for f in attempt.iterdir()
                           if f.is_file() and f.name!='worker.log'}
                    if kind not in ('studio','retest') and not files:
                        raise RuntimeError('empty output')
                    row.update(status='PROCESSED',files=files)
                    atomic(receipt,row)
            except (OSError,RuntimeError,ValueError,KeyError,TypeError,sqlite3.Error,subprocess.SubprocessError) as exc:
                row.update(reason=str(exc))
            finally:
                row['seconds']=round(time.monotonic()-start,3)
                atomic(work/'active.json',dict(id=name,status=row['status'],updated=time.time()))
                atomic(work/'summary.json',summary)
                if row['status']=='HOLD':
                    events=work/'WATCHDOG_EVENT'
                    events.mkdir(exist_ok=True)
                    signature=digest(encode([name,row.get('source'),row.get('reason')]))
                    if not (events/signature).exists():
                        atomic(events/signature,row)
                print(name,row['status'],row.get('reason',''),flush=True)
        if plan.get('review') and any(r.get('files') for r in summary):
            # Capture only changed inputs, or reuse a completed private contact set.
            ready=[r for r in summary if r.get('kind') in ('rock','tree','foundation','retro','pedestal') and r.get('files')]
            if ready:
                selection=','.join(r['id'] for r in ready)
                key=digest(encode([[(r['id'],r['key']) for r in ready],
                    digest((HERE/'studio-contact.mjs').read_bytes()),
                    digest((HERE/'retro-personality.mjs').read_bytes())]))
                frames=work/'frames'/key
                frames.mkdir(parents=True,exist_ok=True)
                report=frames/'frames.json'
                try:
                    if not report.exists():
                        with lock(state/'resource-renderer.lock'):
                            def pulse(**fields):
                                atomic(work/'active.json',dict(id='frames',updated=time.time(),**fields))
                            if resources()<512 or shutil.disk_usage(work).free<256*1024**2:
                                raise OSError('renderer reserve')
                            supervise(['node',str(HERE/'studio-contact.mjs'),str(state),str(queue),str(frames),selection],
                                      frames,1800,120,pulse)
                    supervisor=runpy.run_path(str(HERE/'spy-review.py'))
                    supervisor['inspect'](report,state,frames)
                    summary.append(dict(id='frames',status='PROCESSED',path=str(report)))
                except Exception as exc:
                    summary.append(dict(id='frames',status='HOLD',reason=str(exc)))
                atomic(work/'summary.json',summary)
                atomic(work/'active.json',dict(id='frames',status=summary[-1]['status'],updated=time.time()))
    return summary

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--queue',type=Path,required=True)
    p.add_argument('--state',type=Path,required=True)
    args=p.parse_args()
    sys.exit(2 if any(r['status']=='HOLD' for r in run(args.queue.resolve(),args.state.resolve())) else 0)
