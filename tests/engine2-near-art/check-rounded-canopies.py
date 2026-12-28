import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
names=['sakura-airy','sakura-rich','maple-airy','maple-rich']
budgets=[2000,1500,950,520]
for key in names:
 d=json.loads((p/(key+'-round-canopy.json')).read_text());b=np.array(json.loads((p/(key.split('-')[0]+'-tiered.json')).read_text())['bounds'])
 P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2)
 assert len(P)==len(N)==len(C)==len(UV)<65535 and np.isfinite(P).all() and np.isfinite(N).all()
 assert np.min(np.linalg.norm(N,axis=1))>.998 and UV.min()>=0 and UV.max()<=1
 assert d['fringeCards']=='round-canopy-'+key
 for l,(q,budget) in enumerate(zip(d['levels'],budgets)):
  I=np.array(q).reshape(-1,3);V=P[np.unique(I)]
  assert len(I)<=budget and I.max()<len(P) and I.min()>=0
  assert np.max(abs(V.min(0)-b[0]))<1e-4 and np.max(abs(V.max(0)-b[1]))<1e-4
  area=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1)
  assert area.min()>1e-10
  # Opaque geometry only bark; no sphere cores. Distinct canopy card charts.
  uv=UV[I];leaf=(uv[:,:,1]>.50).all(axis=1);assert leaf.sum()>=len(I)*.35
  assert (uv[~leaf,:,0]<.50).all() and (uv[~leaf,:,1]<.50).all()
  # Ground-contact roots must remain compact, not elongated spikes.
  root=P[np.unique(I[~leaf])];root=root[root[:,1]<b[0,1]+.04*(b[1,1]-b[0,1])]
  center=(b[0]+b[1])*.5
  span=max(b[1,0]-b[0,0],b[1,2]-b[0,2])
  assert np.max(np.linalg.norm(root[:,[0,2]]-center[[0,2]],axis=1))<span*.34
  print(key,l,len(I),'tris',leaf.sum(),'botanical tris')
