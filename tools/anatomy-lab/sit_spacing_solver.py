"""Targeted spacing study using actual 3D paw AABBs, not just bone positions."""
from sit_support_solver import *
from husky_adaptive import setup as audit_setup
from itertools import combinations
def separation(r,u,q,profile):
 ids,ib,gs=audit_setup(r,profile);m=r.fk(u,q)[ids]@ib;out=[]
 for mi,P,J,W,D,E,L,masks in gs:
  X=np.c_[P,np.ones(len(P))];v=sum(np.einsum('vij,vj->vi',m[J[:,k],:3,:],X)*W[:,k,None] for k in range(4));lo=np.stack([v[x].min(0) for x in masks]);hi=np.stack([v[x].max(0) for x in masks])
  out.append(dict(lod=mi,closest=float(min(np.maximum(lo[i]-hi[j],lo[j]-hi[i]).max() for i,j in combinations(range(4),2))),padCenters=((lo+hi)/2).tolist()))
 return out
if __name__=='__main__':
 r=Rig('Volchok-Anatomy-v4-Review.glb');support,legs=setup(r);p=json.loads(Path('anatomy_profile_volchok.json').read_text());C=[]
 for y,theta,fz,hz,fx,hx,track in [(.60,36,.62,-.22,.36,.64,True),(.60,36,.70,-.25,.36,.66,True),(.60,36,.70,-.32,.36,.66,True),(.60,36,.62,-.32,.36,.70,True),(.60,36,.70,-.22,.36,.72,True),(.60,36,.64,-.26,.36,.68,False),(.54,36,.66,-.25,.36,.68,True),(.58,32,.68,-.30,.36,.70,True),(.60,32,.72,-.30,.34,.70,True),(.62,34,.75,-.32,.34,.75,True)]:
  u,q,rows,low=solve(r,y,theta,fz,hz,support,legs,fx,hx,.30,track);sep=separation(r,u,q,p);v=min(x['closest'] for x in sep);quality=min(x['p01'] for x in rows)-max(0,max(x['p99'] for x in rows)-1.5)*.25;score=quality+2.4*min(v,0)-.8*max(abs(low-.004))-.15*min(x['rumpMin'] for x in rows)
  item=dict(params=[y,theta,fz,hz,fx,hx,track],score=float(score),separation=sep,rows=rows,padLow=low.tolist(),translation=u.tolist(),rotation=q.tolist());C.append(item);print(item['params'],'sep',round(v,3),'pad',np.round(low,3),'p01',round(quality,3),'rump',round(min(x['rumpMin'] for x in rows),3),'score',round(score,3),flush=True)
 best=max(C,key=lambda x:x['score']);print('BEST',best['params']);Path('sit-spacing-study.json').write_text(json.dumps(dict(candidates=C,best=best),indent=2))
