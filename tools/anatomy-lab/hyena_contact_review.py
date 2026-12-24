"""Actual skinned ground clearance contact (not physics force) for both LODs.
Compare identical timestamps, source and final lab duplicate."""
from hyena_transfer import *
def contacts(r,clip):
 p=profile(r);ids,ib,geo=setup(r,p);a0=next(a for a in r.j['animations'] if a['name']==clip);d=dur(r.g,a0);a,t,T,R,S,M=r.sample(clip,int(np.ceil(d*120))+1);N=M[:,ids]@ib;mw=morphs(r,a,t);rows=[]
 for mi,P,J,W,D,E,L,masks in geo:
  pad_gaps=[];centers=[]
  for k in range(0,len(t),12):
   e=min(k+12,len(t));h=np.broadcast_to(P,(e-k,*P.shape)).copy()
   if mi in mw and len(D):h+=np.einsum('tm,mvc->tvc',mw[mi][k:e],D)
   X=np.concatenate([h,np.ones((*h.shape[:2],1))],-1);pos=sum(np.einsum('tvij,tvj->tvi',N[k:e,J[:,j],:3,:],X)*W[None,:,j,None] for j in range(4));pad_gaps.extend(np.stack([pos[:,m,1].min(1) for m in masks],1));centers.extend(np.stack([pos[:,m].mean(1) for m in masks],1))
  q=np.array(pad_gaps);c=np.array(centers);support=q<.025*p['height'];rows.append(dict(lod=mi,frames=len(t),contactFrac=support.mean(0).tolist(),noGeometricSupportFrac=float((~support.any(1)).mean()),maxMinPadGap=float(q.min(1).max()),supportCountHistogram=np.bincount(support.sum(1),minlength=5).tolist(),gaps=q.tolist(),times=t.tolist(),centers=c.tolist()))
 return rows
if __name__=='__main__':
 r=Rig(SOURCE);f=Rig('actual-pet-studies/Hohotala-Reduced-half-Lab.glb');rows=[]
 for old,new in [('walk','walk_lab_fit'),('run','run_lab_volume'),('jump','jump_lab_volume'),('land','land_lab_volume')]:
  before=contacts(r,old);after=contacts(f,new);row=dict(clip=old,before=before,after=after);rows.append(row);print(old,'before',[(q['noGeometricSupportFrac'],q['supportCountHistogram']) for q in before],'after',[(q['noGeometricSupportFrac'],q['supportCountHistogram']) for q in after],flush=True)
 Path('hyena-contact-review.json').write_text(json.dumps(rows,indent=2))
