"""Drop unused GLB accessors and bufferViews after iterative revisions.
All reachable decoded arrays, images, animation channels and node transforms verified."""
from pathlib import Path
import json,struct,hashlib,sys,copy
exec(Path('retarget_volchok.py').read_text().split("g=GLB('Volchok-anatomical-bind.glb')")[0])
g=GLB(sys.argv[1]);j=copy.deepcopy(g.j);old=copy.deepcopy(g.j)
refs=[]
for m in j['meshes']:
 for p in m['primitives']:
  refs.extend((p['attributes'],k) for k in p['attributes'])
  if 'indices'in p:refs.append((p,'indices'))
  for t in p.get('targets',[]):refs.extend((t,k) for k in t)
for s in j['skins']:refs.append((s,'inverseBindMatrices'))
for a in j['animations']:
 for s in a['samplers']:refs.extend((s,k) for k in ['input','output'])
used=sorted(set(o[k] for o,k in refs));mp={a:i for i,a in enumerate(used)}
for o,k in refs:o[k]=mp[o[k]]
j['accessors']=[j['accessors'][i] for i in used]
vr=[]
for a in j['accessors']:
 if 'bufferView'in a:vr.append((a,'bufferView'))
 if 'sparse'in a:vr.extend([(a['sparse']['indices'],'bufferView'),(a['sparse']['values'],'bufferView')])
for i in j['images']:
 if 'bufferView'in i:vr.append((i,'bufferView'))
views=sorted(set(o[k] for o,k in vr));vm={a:i for i,a in enumerate(views)}
for o,k in vr:o[k]=vm[o[k]]
chunks=[];new=bytearray()
for i in views:
 v=copy.deepcopy(old['bufferViews'][i]);b=g.raw[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];new.extend(b'\0'*(-len(new)%4));v['byteOffset']=len(new);v['buffer']=0;new.extend(b);chunks.append(v)
j['bufferViews']=chunks
g2=GLB(sys.argv[1]);g2.j=j;g2.raw=new;g2.save(sys.argv[2])
out=GLB(sys.argv[2]);assert out.j['nodes']==old['nodes']
for a,i in mp.items():assert np.array_equal(g.a(a),out.a(i)),a
for a,b in zip(g.j['images'],out.j['images']):
 v=g.j['bufferViews'][a['bufferView']];w=out.j['bufferViews'][b['bufferView']];assert g.raw[v['byteOffset']:v['byteOffset']+v['byteLength']]==out.raw[w['byteOffset']:w['byteOffset']+w['byteLength']]
print('verified exact arrays',len(used),'views',len(views),'clips',len(j['animations']),'bytes',Path(sys.argv[1]).stat().st_size,'->',Path(sys.argv[2]).stat().st_size,hashlib.sha256(Path(sys.argv[2]).read_bytes()).hexdigest())
