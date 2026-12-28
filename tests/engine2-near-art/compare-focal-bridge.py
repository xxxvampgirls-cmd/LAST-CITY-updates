from pathlib import Path
from collections import defaultdict, Counter
import json
import numpy as np
from PIL import Image
p=Path('rendered-focal-bridge')
r={v:json.loads((p/v/'report.json').read_text()) for v in ('off','A','B')}
s={v:json.loads((p/v/'snapshot.json').read_text()) for v in r}
assert s['off']['w']==s['A']['w']==s['B']['w']
assert s['off']['bank']==s['A']['bank']==s['B']['bank']
assert s['off']['items']==s['A']['items']
def by_coordinate(items):
    out=defaultdict(list)
    for v in items: out[(round(v['x'],6),round(v['y'],6),str(v['shoreToken']))].append(v)
    return out
a,b=[by_coordinate(s[k]['items']) for k in ('off','B')]
assert {k:len(v) for k,v in a.items()}=={k:len(v) for k,v in b.items()}
changes=[]
for k,xx in a.items():
    old,new=list(xx),list(b[k])
    for v in xx:
        if v in new: old.remove(v);new.remove(v)
    for x,y in zip(old,new):
        diff={f:[x.get(f),y.get(f)] for f in set(x)|set(y) if x.get(f)!=y.get(f)}
        assert set(diff)=={'key'},(k,diff)
        changes.append({'position':k,'from':x['key'],'to':y['key']})
assert Counter((v['from'],v['to']) for v in changes)=={('lantern','lantern-focal'):4,('grass','reed-focal'):20}
assert all(x['actualClear'] for x in s['B']['items'] if x['decorative'])
assert r['off']['geometry']['meshes']==r['A']['geometry']['meshes']
g0,gb=[{(m['name'],m['p']):m for m in r[k]['geometry']['meshes']} for k in ('off','B')]
assert g0.keys()==gb.keys()
uv_changes=[]
for k in g0:
    x,y=g0[k],gb[k]
    assert {f:v for f,v in x.items() if f!='uv'}=={f:v for f,v in y.items() if f!='uv'}
    if x['uv']!=y['uv']:uv_changes.append(k)
assert len(uv_changes)==1 and uv_changes[0][0]=='vermilion stone crossing'
assert all(not v['errors'] for v in r.values())
assert all(r[k]['focalMat']['shader']['ready'] for k in r)
assert r['A']['focalMat']['depths']==r['B']['focalMat']['depths']
assert r['B']['focalMat']['depths']['bytes']==63536
assert r['B']['focalMat']['atlas']=='Nature fortress trim'
assert r['B']['focalMat']['lanterns']==[{'v':388,'i':220}]
assert r['B']['full']['over'] and r['B']['full']['settled'] and r['B']['full']['rigs']==10 and r['B']['full']['passable']==3
metrics=[]
for label in ['bridge-day','bridge-night','bridge-motion','shore-third-day','shore-third-night']:
    frames={k:next(x for x in r[k]['frames'] if x['label']==label) for k in r}
    base=frames['off']
    for key,f in frames.items():
        assert f['time']==base['time'] and f['mode']==base['mode'] and f['lighting']==base['lighting']
        assert f['counts'][2]==base['counts'][2]
        for attr in ('eye','target'):assert max(abs(a-b) for a,b in zip(base[attr],f[attr]))<.04
        if key=='A':assert f['counts']==base['counts']
    metrics.append({'label':label,'counts':{k:f['counts'] for k,f in frames.items()},'cpuRenderMs':{k:f['cpuRenderMs'] for k,f in frames.items()},'intervalMs':{k:f['intervalMs'] for k,f in frames.items()},'heap':{k:f['heap'] for k,f in frames.items()}})
# Static water region (left of central bridge) excludes HUD and shoreline. Pixel change is only a proxy for visible animation, not fluid simulation.
def region(p):
    return np.asarray(Image.open(p).convert('RGB'),dtype=np.int16)[265:285,195:365]
motion={k:float(np.abs(region(p/k/'bridge-day.png')-region(p/k/'bridge-motion.png')).mean()) for k in r}
report={'status':'technical pass; partial artistic progress only; reject as final river','source':'5aa764d2f29e8bdfca931d4fa44d28140237c9db','positionsExact':True,'strategicExact':True,'bankExact':True,'allPhysicalMeshPositionsNormalsIndicesExact':True,'uvChanges':uv_changes,'objects':len(s['B']['items']),'keyChanges':changes,'decorClear':sum(x['decorative'] for x in s['B']['items']),'focalDepth':r['B']['focalMat']['depths'],'textureCount':r['B']['focalMat']['textureCount'],'nativeLantern':r['B']['focalMat']['lanterns'],'nativeReed':r['B']['focalMat']['reed'],'motionPixelDelta':motion,'frames':metrics,'bootstrapMs':{k:v['enabled']['wallMs'] for k,v in r.items()},'gpuTimerSupported':False,'full':r['B']['full'],'errors':r['B']['errors']}
Path('focal-bridge-v1.0-comparison.json').write_text(json.dumps(report,indent=2))
print(json.dumps({k:v for k,v in report.items() if k!='keyChanges'},indent=2))
