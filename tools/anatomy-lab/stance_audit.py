"""Measure in-place locomotion's stance velocity, find matching world travel stride.
Checks real skinned paw contact vertices and toe root motion separately."""
import json,sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
from audit import GLB
def audit_stance(file,profile):
 g=GLB(file);j=g.j;prof=profile;H=prof['height'];N=38;T0=np.array([n['translation'] for n in j['nodes'][:N]]);R0=np.array([n['rotation'] for n in j['nodes'][:N]]);par={c:i for i,n in enumerate(j['nodes'][:N]) for c in n.get('children',[]) if c<N};ib=g.a(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 result=[]
 for a in j['animations']:
  if a['name'] not in ('walk','trot','run'):continue
  dur=max(float(g.a(s['input'])[-1,0]) for s in a['samplers']);n=int(np.ceil(dur*120))+1;t=np.linspace(0,dur,n);T=np.tile(T0,(n,1,1));R=np.tile(R0,(n,1,1))
  for c in a['channels']:
   i=c['target']['node'];p=c['target']['path'];s=a['samplers'][c['sampler']];x=g.a(s['input']).ravel();v=g.a(s['output']);tt=np.clip(t,x[0],x[-1])
   if p=='rotation':R[:,i]=Slerp(x,Rotation.from_quat(v))(tt).as_quat()
   elif p=='translation':T[:,i]=np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1)
  M=np.tile(np.eye(4),(n,N,1,1));M[:,:,:3,:3]=Rotation.from_quat(R.reshape(-1,4)).as_matrix().reshape(n,N,3,3);M[:,:,:3,3]=T
  for i,p in par.items():M[:,i]=M[:,p]@M[:,i]
  M=M@ib
  for mi,m in enumerate(j['meshes']):
   p=m['primitives'][0]['attributes'];P=g.a(p['POSITION']);J=g.a(p['JOINTS_0']);W=g.a(p['WEIGHTS_0']);x,y,z=P.T;mask=[]
   for sign,front in [(-1,False),(1,False),(-1,True),(1,True)]:
    mask.append((sign*x>prof['pawMasks']['xMin'])&(y<.11)&((z>prof['pawMasks']['frontZ']) if front else (z<prof['pawMasks']['backZ'])))
   feet=[];gaps=[]
   for q in mask:
    X=np.c_[P[q],np.ones(q.sum())];pos=np.zeros((n,q.sum(),3))
    for k in range(4):pos+=np.einsum('tvij,vj->tvi',M[:,J[q,k],:3,:],X)*W[None,q,k,None]
    feet.append(pos.mean(1));gaps.append(pos[:,:,1].min(1))
   feet=np.array(feet);gaps=np.array(gaps);vel=np.diff(feet[:,:,2],axis=1)/np.diff(t)
   contact=(gaps[:,:-1]<.025*H)&(gaps[:,1:]<.025*H);contact &= (np.abs(np.diff(gaps,axis=1)/np.diff(t))<.35*H)
   if not contact.any():continue
   # Robust median of backward stance travel; all contact velocities retained in residual, including wrong direction.
   v=-np.median(vel[contact]);err=vel[contact]+v;res={'clip':a['name'],'lod':mi,'duration':dur,'speed':float(v),'worldStrideForFit23':float(v*dur*23/H),'contactSamples':int(contact.sum()),'stanceResidualRmsHeightPerSecond':float(np.sqrt(np.mean(err**2))/H),'stanceResidualP95HeightPerSecond':float(np.quantile(abs(err),.95)/H),'contactFractions':contact.mean(1).tolist()}
   result.append(res)
 return result

if __name__=='__main__':
 results=audit_stance(sys.argv[1],json.loads(Path(sys.argv[2]).read_text()))
 Path(sys.argv[3]).write_text(json.dumps(results,indent=2))
 for r in results:print(json.dumps(r))
