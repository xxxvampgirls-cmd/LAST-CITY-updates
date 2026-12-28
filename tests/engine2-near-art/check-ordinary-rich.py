import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
for key,budgets in [('sakura',[2376,1988,1226,570]),('maple',[2376,1970,1212,608])]:
 d=json.loads((p/f'{key}-ordinary-rich.json').read_text())
 old=json.loads((p/f'{key}-tiered.json').read_text());b=np.array(old['bounds'])
 P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2)
 assert len(P)==len(N)==len(C)==len(UV)<65535 and np.isfinite(P).all() and np.isfinite(N).all()
 assert np.min(np.linalg.norm(N,axis=1))>.998 and UV.min()>=0 and UV.max()<=1
 assert d['fringeCards']=='ordinary-rich'
 for level,(q,budget) in enumerate(zip(d['levels'],budgets)):
  I=np.array(q).reshape(-1,3);V=P[np.unique(I)]
  assert len(I)<=budget and I.max()<len(P) and I.min()>=0
  assert np.max(abs(V.min(0)-b[0]))<1e-4 and np.max(abs(V.max(0)-b[1]))<1e-4
  area=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)
  assert area.min()>1e-10
  # Separate bark and alpha cards, no opaque crown region.
  uv=UV[I];leaf=(uv[:,:,1]>.50).all(axis=1)
  assert leaf.sum()>=len(I)*.45
  assert (uv[~leaf,:,0]<.50).all() and (uv[~leaf,:,1]<.50).all()
  assert (uv[leaf,:,1]>.75).all() if key=='sakura' else ((uv[leaf,:,1]>=.509)&(uv[leaf,:,1]<.75)).all()
  print(key,level,len(I),'of',budget,'tris;',leaf.sum(),'botanical cards tris')
