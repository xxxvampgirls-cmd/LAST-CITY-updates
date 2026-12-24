"""Actual sampled segment angles (engineering cue, not veterinary limits)."""
import sys,json
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
from audit import GLB
def angles(file,hz=120):
 g=GLB(file);j=g.j;nodes=j['nodes'];jointids=j['skins'][0]['joints'];idx={k:i for i,k in enumerate(jointids)};names={nodes[k]['name']:i for i,k in enumerate(jointids)};N=len(jointids)
 T0=np.array([nodes[k].get('translation',[0,0,0]) for k in jointids]);R0=np.array([nodes[k].get('rotation',[0,0,0,1]) for k in jointids]);par={idx[c]:idx[k] for k in jointids for c in nodes[k].get('children',[]) if c in idx}
 def fk(T,R):
  n=len(T);M=np.tile(np.eye(4),(n,N,1,1));M[:,:,:3,:3]=Rotation.from_quat(R.reshape(-1,4)).as_matrix().reshape(n,N,3,3);M[:,:,:3,3]=T
  done=set()
  def calc(i):
   if i in done:return
   if i in par:calc(par[i]);M[:,i]=M[:,par[i]]@M[:,i]
   done.add(i)
  for i in range(N):calc(i)
  return M[:,:,:3,3]
 chains={}
 for side in ('L','R'):
  for lab,nms in [('front',['Scapula','Humerus','Forearm','Metacarpus','ForeToe']),('hind',['Femur','Tibia','Metatarsus','HindToe'])]:
   key=lab+'.'+side;ns=[x+'.'+side for x in nms]
   if all(x in names for x in ns):chains[key]=[names[x] for x in ns]
 def getangles(V,ix):
  d=np.diff(V[:,ix],axis=1);d/=np.maximum(1e-12,np.linalg.norm(d,axis=2,keepdims=True));return np.degrees(np.arccos(np.clip((d[:,1:]*d[:,:-1]).sum(2),-1,1)))
 rest=fk(T0[None],R0[None])[0];restrows={}
 for k,ix in chains.items():
  seg=np.diff(rest[ix],axis=0);restrows[k]={'lengths':np.linalg.norm(seg,axis=1).tolist(),'angles':getangles(rest[None],ix)[0].tolist()}
 out=[]
 for a in j['animations']:
  dur=max(float(g.a(z['input'])[-1,0]) for z in a['samplers']);ts=np.linspace(0,dur,int(np.ceil(dur*hz))+1);n=len(ts);T=np.tile(T0,(n,1,1));R=np.tile(R0,(n,1,1))
  for c in a['channels']:
   p=c['target']['path'];i=c['target']['node'];s=a['samplers'][c['sampler']];x=g.a(s['input']).ravel();v=g.a(s['output']);tt=np.clip(ts,x[0],x[-1])
   if i not in idx or p=='weights':continue
   if p=='rotation':R[:,idx[i]]=Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0]
   elif p=='translation':T[:,idx[i]]=np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1)
  V=fk(T,R);row={'clip':a['name'],'sampleHz':hz,'chains':{}}
  for k,ix in chains.items():
   ang=getangles(V,ix);row['chains'][k]={'min':ang.min(0).tolist(),'max':ang.max(0).tolist(),'maxTime':ts[ang.argmax(0)].tolist()}
  out.append(row)
 return {'rest':restrows,'clips':out,'note':'Segment bend angles; not universal anatomical limits. View together with silhouette, contact and deformation.'}
if __name__=='__main__':
 r=angles(sys.argv[1]);Path(sys.argv[2]).write_text(json.dumps(r,indent=2))
