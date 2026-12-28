import struct,json,numpy as np,collections,hashlib
from pathlib import Path
def parse(file):
 b=Path(file).read_bytes();l,k=struct.unpack_from('<II',b,12);j=json.loads(b[20:20+l]);bin=b[28+l:];p=j['meshes'][0]['primitives'][0]
 def a(i):
  ac=j['accessors'][i];v=j['bufferViews'][ac['bufferView']];d={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[ac['componentType']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[ac['type']];off=v.get('byteOffset',0)+ac.get('byteOffset',0);a=np.frombuffer(bin,d,count=ac['count']*n,offset=off).reshape((ac['count'],n));return a
 return a(p['attributes']['POSITION']),a(p['attributes']['NORMAL']),a(p['attributes']['COLOR_0']),a(p['indices']).reshape(-1,3)
def components(P,I):
 parent=list(range(len(P)))
 def root(a):
  while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
  return a
 def unite(a,b):
  a,b=root(a),root(b)
  if a!=b:parent[b]=a
 coords={}
 for i,p in enumerate(P):
  key=tuple(np.round(p,5))
  if key in coords:unite(i,coords[key])
  else:coords[key]=i
 for a,b,c in I:unite(int(a),int(b));unite(int(a),int(c))
 groups=collections.defaultdict(list)
 for k,t in enumerate(I):groups[root(int(t[0]))].append(k)
 return list(groups.values())
out={}
for f in ['House1-original.glb','Temple1_Ruin-original.glb']:
 P,N,C,I=parse(f);g=components(P,I);report=[]
 for ids in g:
  v=np.unique(I[ids].ravel());p=P[v];rgb=C[v][:,:3].mean(0)
  report.append(dict(tris=len(ids),vertices=len(v),min=p.min(0).tolist(),max=p.max(0).tolist(),center=p.mean(0).tolist(),rgb=rgb.tolist(),first=ids[0]))
 report.sort(key=lambda x:x['tris'],reverse=True)
 out[f]={'sha256':hashlib.sha256(Path(f).read_bytes()).hexdigest(),'verts':len(P),'triangles':len(I),'components':len(g),'largest':report[:25],'componentsAll':report}
 print(f,len(P),len(I),'components',len(g),'largest:',[(q['tris'],np.round(q['center'],2).tolist(),np.round(q['rgb'],2).tolist()) for q in report[:16]])
 print('roof component count',sum(q['center'][1]>2.3 for q in report))
Path('smart-ruins-source-audit.json').write_text(json.dumps(out,indent=2))
