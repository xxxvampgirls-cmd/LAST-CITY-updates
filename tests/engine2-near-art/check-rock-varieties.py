import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
for k in ['crag','limestone','basalt','peak']:
 d=json.loads((p/(k+'-moss-rock.json')).read_text());orig=json.loads((p/((k if k=='peak' else 'crag')+'-sculpt.json')).read_text());B=np.array(orig['bounds'])
 P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);UV=np.array(d['uvs']).reshape(-1,2)
 assert len(P)==len(N)==len(C)==len(UV)<65535 and np.isfinite(P).all() and np.min(np.linalg.norm(N,axis=1))>.997
 for q,b in zip(d['levels'],[416,208,104,104]):
  I=np.array(q).reshape(-1,3);V=P[np.unique(I)];assert len(I)<=b and I.min()>=0 and I.max()<len(P)
  assert np.max(abs(V.min(0)-B[0]))<1e-4 and np.max(abs(V.max(0)-B[1]))<1e-4
  area=np.linalg.norm(np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]),axis=1);assert area.min()>1e-10
  u=np.unique(I);moss=(C[u,1]-C[u,0])>.1;assert moss.sum()>0 and moss.sum()<len(u)*.65
  print(k,len(I),moss.sum(),'moss-weighted vertices')
