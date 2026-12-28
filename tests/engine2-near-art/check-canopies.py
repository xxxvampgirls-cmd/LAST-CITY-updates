import json, pathlib, numpy as np
p=pathlib.Path(__file__).resolve().parent
for name in ['sakura','maple']:
 f=p/(name+'-sculpt.json')
 assert f.exists(), f"missing sculpted canopy {name}"
 d=json.loads(f.read_text()); P=np.array(d['positions']).reshape(-1,3); N=np.array(d['normals']).reshape(-1,3); C=np.array(d['colors']).reshape(-1,3)
 assert len(P)==len(N)==len(C)<6558
 assert np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(C).all()
 assert np.all(abs(np.linalg.norm(N,axis=1)-1)<.002)
 assert len(d['levels'])==4
 assert np.max(abs(P.min(0)-d['bounds'][0]))<.0001 and np.max(abs(P.max(0)-d['bounds'][1]))<.0001
 for a,b in zip(d['levels'],d['oldTriangles']):
  assert len(a)%3==0 and max(a)<len(P) and min(a)>=0 and len(a)//3<=b
  I=np.array(a).reshape(-1,3);assert np.min(np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1))>1e-10
 print(name, 'vertices',len(P),'tris', [len(a)//3 for a in d['levels']], 'original',d['oldTriangles'])
