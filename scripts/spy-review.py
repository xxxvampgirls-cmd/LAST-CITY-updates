from contextlib import closing
"""Offline PLAYER SPY intake. Inspection never changes an acceptance verdict."""
import hashlib
import json
import math
from pathlib import Path
import runpy
import sqlite3
import struct
import sys
import zlib

studio=runpy.run_path(str(Path(__file__).with_name('ai-studio-batch.py')))
load,atomic,lock,digest,encode=(studio[k] for k in ('load','atomic','lock','digest','encode'))

def png_metrics(raw):
    if raw[:8]!=b'\x89PNG\r\n\x1a\n':
        raise ValueError('not PNG')
    offset=8
    packed=bytearray()
    while offset<len(raw):
        n,tag=struct.unpack_from('>I4s',raw,offset)
        data=raw[offset+8:offset+8+n]
        if zlib.crc32(tag+data)!=struct.unpack_from('>I',raw,offset+8+n)[0]:
            raise ValueError('PNG CRC')
        offset+=12+n
        if tag==b'IHDR':
            w,h,bits,fmt,comp,filt,interlace=struct.unpack('>IIBBBBB',data)
            if not (0<w<=8192 and 0<h<=8192 and w*h<=16000000 and bits==8
                    and fmt in (2,6) and not (comp or filt or interlace)):
                raise ValueError('unsupported PNG profile')
            step=4 if fmt==6 else 3
        if tag==b'IDAT':
            packed.extend(data)
        if tag==b'IEND':
            break
    if tag!=b'IEND' or offset!=len(raw):
        raise ValueError('PNG trailer')
    stride=w*step
    dec=zlib.decompressobj()
    pixels=dec.decompress(packed,h*(stride+1)+1)
    if not dec.eof or len(pixels)!=h*(stride+1):
        raise ValueError('PNG size')
    previous=bytearray(stride)
    dark=bright=magenta=transparent=total=0
    for y in range(h):
        start=y*(stride+1)
        ft=pixels[start]
        row=bytearray(pixels[start+1:start+stride+1])
        if ft>4:
            raise ValueError('PNG filter')
        if ft:
            for j,x in enumerate(row):
                a=row[j-step] if j>=step else 0
                b=previous[j]
                c=previous[j-step] if j>=step else 0
                if ft==4:
                    p=a+b-c
                    pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
                    val=a if pa<=pb and pa<=pc else b if pb<=pc else c
                else:
                    val=a if ft==1 else b if ft==2 else (a+b)//2
                row[j]=(x+val)&255
        previous=row
        if y%3==0:
            for j in range(0,stride,3*step):
                r,g,b=row[j:j+3]
                dark+=max(r,g,b)<6
                bright+=min(r,g,b)>249
                magenta+=r>235 and b>235 and g<24
                transparent+=step==4 and row[j+3]<5
                total+=1
    return dict(size=[w,h],dark=dark/total,bright=bright/total,magenta=magenta/total,transparent=transparent/total)

def analyze(path):
    rec=load(path)
    offline=path.name=='frames.json'
    frames=rec if offline else rec.get('shots',[])
    if not frames:
        raise ValueError('no evidence')
    sources={}
    if not offline:
        raw=(path.parent/'manifest.json').read_bytes()
        m=json.loads(raw)
        if (digest(raw)!=rec['digest'] or m['commit']!=rec['commit'] or m['tree']!=rec['tree']
            or not m['sources'] or not rec['sources']):
            raise ValueError('manifest drift')
        for r in rec['sources']:
            if any(m['sources'][r['path']][k]!=r[k] for k in ('bytes','sha256')):
                raise ValueError('unverified response')
            sources[r['path']]=r['sha256']
        if sources.keys()!=m['sources'].keys():
            raise ValueError('incomplete sources')
    issues=[]
    stats=[]
    images={}
    def flag(site,subject,rule):
        issues.append([site,subject,rule])
    for f in frames:
        if not offline and (not f.get('native') or f['commit']!=rec['commit'] or not f['phase']):
            raise ValueError('unbound capture')
        p=(path.parent/f['name']).resolve(strict=True)
        if p.parent!=path.parent.resolve() or p.suffix!='.png':
            raise ValueError('unsafe frame path')
        raw=p.read_bytes()
        if digest(raw)!=f['sha256']:
            raise ValueError('frame drift')
        images[f['sha256']]=p
        metrics=png_metrics(raw)
        site=p.stem.rsplit('-',1)[0] if offline else f.get('site','spawn')
        stats.append(dict(name=p.name,sha256=f['sha256'],metrics=metrics))
        for key,threshold in [('dark',.985),('bright',.985),('magenta',.015),('transparent',.99)]:
            if metrics[key]>threshold:
                flag(site,'canvas',key)
        if not offline:
            if f['resolution']!=metrics['size']:
                raise ValueError('resolution mismatch')
            if not f['light']['lights'] or f.get('draws')==0:
                flag(site,'renderer','no-light-or-draw')
            if any(len(f['camera'][k])!=16 or not all(map(math.isfinite,f['camera'][k]))
                   for k in ('view','projection')):
                flag(site,'camera','invalid-transform')
    if offline:
        pairs={s['name']:s['sha256'] for s in stats}
        for name,h in pairs.items():
            if name.endswith('-after.png') and pairs.get(name.replace('-after.png','-before.png'))==h:
                flag(name[:-10],'geometry','unchanged-frame')
        return 'offline',digest(encode(frames)),stats,images,issues
    for entry in rec.get('candidates',[]):
        arena,site,subject,rule=json.loads(entry['key'])
        if arena!=m['map']:
            raise ValueError('map mismatch')
        flag(site,subject,rule)
    last=-1
    for sample in rec.get('match',[]):
        if sample['time']<=last and not sample['over']:
            flag('match','simulation','stalled')
        last=sample['time']
        if len(sample['heroes'])!=10:
            flag('match','heroes','roster')
        for x,y,hp,*_ in sample['heroes']:
            if not all(map(math.isfinite,(x,y,hp))) or not (0<=x<=3000 and 0<=y<=3000):
                flag('match','heroes','invalid-position')
    if rec.get('errors'):
        flag('match','runtime','browser-errors')
    return m['map'],rec['commit'],stats,images,issues

def inspect(path,state,out):
    arena,build,stats,images,issues=analyze(path)
    review=state/'player-spy'/'review'
    review.mkdir(parents=True,exist_ok=True)
    aliases=load(state/'issue-aliases.json') if (state/'issue-aliases.json').exists() else {}
    run=digest(path.read_bytes())
    local=arena=='offline' and any(f.get('scenario')=='LOCAL_GAMEPLAY' for f in load(path))
    if local:
        evidence=load(path.parent/'local-game.json')
        if (evidence.get('status')!='LOCAL_ONLY' or evidence.get('acceptance') is not False
                or not evidence.get('sources') or evidence['frames']!=load(path)
                or evidence.get('displacement',0)<=0):
            raise ValueError('local gameplay metadata mismatch')
        for frame in evidence['frames']:
            if frame.get('scenario')!='LOCAL_GAMEPLAY':
                raise ValueError('mixed scene classes')
            for side in ['before','after']:
                sample=frame[side]
                if (sample['heroes']!=10 or sample['backend']!='babylon'
                    or not all(math.isfinite(sample[k]) for k in ['time','x','y'])):
                    raise ValueError('unverified local game state')
    elif arena!='offline':
        evidence=load(path)
    with lock(state/'resource-review.lock'),closing(sqlite3.connect(review/'issues.sqlite')) as db,db:
        db.executescript("""
          CREATE TABLE IF NOT EXISTS issues(id TEXT PRIMARY KEY,status TEXT,latest TEXT);
          CREATE TABLE IF NOT EXISTS aliases(k TEXT PRIMARY KEY,id TEXT);
          CREATE TABLE IF NOT EXISTS observations(id TEXT,run TEXT,k TEXT,build TEXT,PRIMARY KEY(id,run,k));
          CREATE TABLE IF NOT EXISTS retests(id TEXT,build TEXT,status TEXT,PRIMARY KEY(id,build));
        """)
        ids=set()
        for site,subject,rule in issues:
            key=json.dumps([arena,site,subject,rule],ensure_ascii=False,separators=(',',':'))
            found=db.execute('SELECT id FROM aliases WHERE k=?',(key,)).fetchone()
            ident=aliases.get(key,found[0] if found else 'candidate-'+digest(key.encode())[:24])
            if found and found[0]!=ident:
                raise ValueError('alias conflict, DOT review required')
            ids.add(ident)
            db.execute('INSERT OR IGNORE INTO aliases VALUES(?,?)',(key,ident))
            new=db.execute('INSERT OR IGNORE INTO observations VALUES(?,?,?,?)',(ident,run,key,build)).rowcount
            if new:
                db.execute("INSERT INTO issues VALUES(?,'OPEN',?) ON CONFLICT(id) DO UPDATE SET latest=excluded.latest",(ident,build))
        if arena!='offline':
            for ident, in db.execute("SELECT id FROM retests WHERE build=? AND status='QUEUED'",(build,)).fetchall():
                if ident in ids:
                    db.execute("UPDATE issues SET status='REOPENED' WHERE id=?",(ident,))
                    db.execute("UPDATE retests SET status='FAILED' WHERE id=? AND build=?",(ident,build))
                elif load(path).get('status')=='OBSERVED':
                    # Absence of a signal is never authority to close a visual issue.
                    db.execute("UPDATE retests SET status='PENDING_QA' WHERE id=? AND build=?",(ident,build))
        packet=review/run
        packet.mkdir(exist_ok=True)
        for h,p in images.items():
            target=packet/(h+'.png')
            if not target.exists() or digest(target.read_bytes())!=h:
                data=p.read_bytes()
                if digest(data)!=h:
                    raise ValueError('frame changed during staging')
                atomic(target,data)
        result=dict(run=run,build=build,scenario=arena,observations=issues,ids=sorted(ids),
                    frames=stats,verdict='PENDING_GPT',sourceGate='offline' if arena=='offline' else 'response-verified')
        if local:
            result.update(scenario='LOCAL_GAMEPLAY',sourceGate='LOCAL_ONLY',acceptance=False,
                          events=evidence['events'],sourceManifest=evidence['sources'],
                          originalHTML=evidence['originalHTML'],errors=evidence['errors'])
        if local or arena!='offline':
            records=evidence['frames' if local else 'shots']
            for metrics,f in zip(stats,records):
                metrics['context']={k:f[k] for k in ('before','after','actor','camera','phase','time','resolution','dayNight','checkpoint','quality') if k in f}
            if not local:
                result.update(tree=evidence['tree'],manifest=evidence['digest'],runStatus=evidence['status'])
        for metrics in stats:
            metrics['privateFile']=metrics['sha256']+'.png'
        atomic(packet/'review.json',result)
        atomic(out/'review.json',result)
        # Single private Studio inbox, no uploads, game acceptance or duplicate task creation.
        inbox=state/'ART_REVIEW_INBOX.md'
        old=inbox.read_text('utf8') if inbox.exists() else '# Studio review\n'
        if run not in old:
            links=' '.join(f'[{i+1}](player-spy/review/{run}/{f["privateFile"]})' for i,f in enumerate(stats[:6]))
            line=f'\n- [ ] GPT / {result["sourceGate"]} / {len(stats)} PNG / {len(ids)} candidates / [private evidence](player-spy/review/{run}/review.json) / {links}\n'
            atomic(inbox,(old+line).encode())
        print('inspected',len(stats),'frames,',len(ids),'candidates',flush=True)

def retests(state):
    fixes=state/'ready-for-retest.json'
    if not fixes.exists():
        return []
    result={}
    with lock(state/'resource-review.lock'),closing(sqlite3.connect(state/'player-spy'/'review'/'issues.sqlite')) as db,db:
        for item in load(fixes):
            ident=item['id']
            m=(state/item['manifest']).resolve(strict=True)
            if not m.is_relative_to(state.resolve()) or digest(m.read_bytes())!=item['sha256']:
                raise ValueError('unverified fix manifest')
            build=load(m)['commit']
            if len(build)!=40 or any(c not in '0123456789abcdef' for c in build):
                raise ValueError('invalid build')
            old=db.execute('SELECT latest FROM issues WHERE id=?',(ident,)).fetchone()
            if not old:
                raise ValueError('unknown issue')
            if old[0]==build:
                continue
            db.execute("INSERT OR IGNORE INTO retests VALUES(?,?,'QUEUED')",(ident,build))
            if db.execute("SELECT status FROM retests WHERE id=? AND build=?",(ident,build)).fetchone()[0]=='QUEUED':
                key='retest-'+item['sha256'][:20]
                result[key]=dict(id=key,input=str(m),priority=10000,kind='retest')
                db.execute("UPDATE issues SET status='READY_FOR_RETEST' WHERE id=?",(ident,))
    return list(result.values())

if __name__=='__main__':
    inspect(*map(Path,sys.argv[1:]))
