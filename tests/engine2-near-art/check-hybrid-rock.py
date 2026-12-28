import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
for key in ('crag','limestone','basalt','peak'):
 a=json.loads((p/(key+'-moss-rock.json')).read_text());b=json.loads((p/(key+'-hybrid-rock.json')).read_text())
 assert a['bounds']==b['bounds']
 P=np.array(b['positions']).reshape(-1,3);U=np.array(b['uvs']).reshape(-1,2);N=np.array(b['normals']).reshape(-1,3);C=np.array(b['colors']).reshape(-1,3);bounds=np.array(b['bounds'])
 assert len(P)==len(U)==len(N)==len(C)<65535 and np.isfinite(P).all() and np.isfinite(N).all()
 assert np.min(np.linalg.norm(N,axis=1))>.998 and U.min()>=0 and U.max()<=1
 for i,(old,new) in enumerate(zip(a['levels'],b['levels'])):
  I=np.array(new).reshape(-1,3);V=P[np.unique(I)]
  assert len(new)<=len(old) and I.max()<len(P)
  assert np.max(abs(V.min(0)-bounds[0]))<1e-4 and np.max(abs(V.max(0)-bounds[1]))<1e-4
  cross=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
  assert np.linalg.norm(cross,axis=1).min()>1e-10
  assert b['partsPerLOD'][i]>=(2 if i<2 else 1)
  print(key,i,len(I),'tris',b['partsPerLOD'][i],'stone masses')
