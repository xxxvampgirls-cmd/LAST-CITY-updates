import json,struct,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
limits={'pine':[2376,1758,1068,546],'bamboo':[2448,1810,1100,562],'bush':[1168,864,524,268],'grass':[216,158,108,108],'flower':[1224,904,550,280]}
for key,budget in limits.items():
 b=(p/(key.title()+'1.glb')).read_bytes();n=struct.unpack_from('<I',b,12)[0];gl=json.loads(b[20:20+n]);a=gl['accessors'][gl['meshes'][0]['primitives'][0]['attributes']['POSITION']]
 bounds=np.array([a['min'],a['max']]);d=json.loads((p/(key+'-soft-green-plant.json')).read_text());P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2);C=np.array(d['colors']).reshape(-1,3)
 assert len(P)==len(N)==len(UV)==len(C)<65535 and np.isfinite(P).all() and np.min(np.linalg.norm(N,axis=1))>.998 and UV.min()>=0 and UV.max()<=1
 for l,(q,lim) in enumerate(zip(d['levels'],budget)):
  I=np.array(q).reshape(-1,3);V=P[np.unique(I)]
  assert len(I)<=lim and I.max()<len(P) and I.min()>=0
  assert np.max(abs(V.min(0)-bounds[0]))<1e-4 and np.max(abs(V.max(0)-bounds[1]))<1e-4
  area=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)
  assert area.min()>1e-10
  print(key,l,len(I),'of',lim,'tris')
