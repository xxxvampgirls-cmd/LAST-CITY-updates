import json,numpy as np,pathlib
p=pathlib.Path(__file__).resolve().parent
for n,base in [('sakura','sakura-tiered-uv.json'),('maple','maple-tiered.json')]:
 f=p/(n+'-tiered-fringe.json');assert f.exists();d=json.loads(f.read_text());b=json.loads((p/base).read_text());P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2)
 assert len(P)==len(N)==len(C)==len(UV)<6558 and np.isfinite(P).all() and np.isfinite(N).all()
 assert np.min(np.linalg.norm(N,axis=1))>.998 and np.min(UV)>=0 and np.max(UV)<=1
 assert np.max(abs(P.min(0)-d['bounds'][0]))<1e-4 and np.max(abs(P.max(0)-d['bounds'][1]))<1e-4
 for i,(a,o,t) in enumerate(zip(d['levels'],b['levels'],d['oldTriangles'])):
  assert a[:len(o)]==o and len(a)//3<=t and (len(a)-len(o))//6==d['fringeCards'][i]
  I=np.array(a).reshape(-1,3);assert I.max()<len(P) and I.min()>=0
  assert np.min(np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1))>1e-10
 assert d['levels'][3]==b['levels'][3]
 print(n,d['fringeCards'],len(P),'triangles',[len(a)//3 for a in d['levels']])
