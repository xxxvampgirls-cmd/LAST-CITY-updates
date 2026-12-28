import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
for key in ('sakura-rich','maple-airy'):
 old=json.loads((p/(key+'-round-canopy.json')).read_text())
 new=json.loads((p/(key+'-spray-canopy.json')).read_text())
 assert new['bounds']==old['bounds']
 P=np.array(new['positions']).reshape(-1,3);U=np.array(new['uvs']).reshape(-1,2);N=np.array(new['normals']).reshape(-1,3)
 assert len(P)==len(U)==len(N)<65535 and np.isfinite(P).all() and np.isfinite(N).all()
 assert np.min(np.linalg.norm(N,axis=1))>.998 and U.min()>=0 and U.max()<=1
 oldP=np.array(old['positions']).reshape(-1,3);oldU=np.array(old['uvs']).reshape(-1,2);bounds=np.array(new['bounds'])
 for l,(o,n) in enumerate(zip(old['levels'],new['levels'])):
  tri=np.array(n).reshape(-1,3);oldTri=np.array(o).reshape(-1,3);v=P[np.unique(tri)]
  assert len(n)<=len(o) and tri.max()<len(P)
  assert np.max(abs(v.min(0)-bounds[0]))<1e-4 and np.max(abs(v.max(0)-bounds[1]))<1e-4
  q=np.cross(P[tri[:,1]]-P[tri[:,0]],P[tri[:,2]]-P[tri[:,0]])
  area=np.linalg.norm(q,axis=1)*.5
  assert area.min()>1e-10
  leaf=(U[tri][:,:,1]>.50).all(axis=1);oldLeaf=(oldU[oldTri][:,:,1]>.50).all(axis=1)
  oldArea=np.linalg.norm(np.cross(oldP[oldTri[:,1]]-oldP[oldTri[:,0]],oldP[oldTri[:,2]]-oldP[oldTri[:,0]]),axis=1)*.5
  assert leaf.sum()==oldLeaf.sum()
  ratio=area[leaf].sum()/oldArea[oldLeaf].sum()
  assert ratio < (0.96 if l<2 else 1.08), (key,l,ratio)
  assert ratio>.50, (key,l,ratio)
  assert (U[tri[~leaf],:,] if False else U[tri[~leaf]][:,:,0]<.5).all()
  print(key,l,len(tri),'triangles; foliage triangle area ratio',round(ratio,3))
