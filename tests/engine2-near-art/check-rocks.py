import pathlib,json,numpy as np
p=pathlib.Path(__file__).resolve().parent
for name in ['crag','peak']:
 f=p/(name+'-sculpt.json');assert f.exists(),f'missing {name}'
 d=json.loads(f.read_text());P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);U=np.array(d['uvs']).reshape(-1,2);b=np.array(d['bounds'])
 assert len(P)==len(N)==len(C)==len(U)<1600
 assert np.isfinite(P).all() and np.isfinite(N).all() and np.isfinite(C).all() and np.isfinite(U).all()
 assert np.min(np.linalg.norm(N,axis=1))>.998
 assert len(d['levels'])==4
 for a,t in zip(d['levels'],[416,208,104,104]):
  I=np.array(a).reshape(-1,3);assert len(I)<=t and I.min()>=0 and I.max()<len(P)
  V=P[np.unique(I)];assert max(np.abs(V.min(0)-b[0]))<1e-4 and max(np.abs(V.max(0)-b[1]))<1e-4
  assert np.min(np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1))>1e-10
  assert U.min()>=0 and U.max()<=1
 print(name,len(P),[len(a)//3 for a in d['levels']], 'valid')
