import pathlib,json,numpy as np
p=pathlib.Path(__file__).resolve().parent
d=json.loads((p/'landmark-tree-rounded.json').read_text());P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2);bounds=np.array(d['bounds'])
assert len(P)==len(N)==len(C)==len(UV)<65535 and np.isfinite(P).all() and np.isfinite(N).all()
assert np.min(np.linalg.norm(N,axis=1))>.998 and UV.min()>=0 and UV.max()<=1
for q,b in zip(d['levels'],[8000,3600,2200,1100]):
 I=np.array(q).reshape(-1,3);assert len(I)<=b and I.max()<len(P) and I.min()>=0
 V=P[np.unique(I)];assert np.max(abs(V.min(0)-bounds[0]))<1e-4 and np.max(abs(V.max(0)-bounds[1]))<1e-4
 area=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)
 assert np.min(area)>1e-10, np.where(area<=1e-10)
 print('valid landmark LOD',len(I),'tris')
