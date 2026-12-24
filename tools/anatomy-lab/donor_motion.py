"""Research-only CC0 fox-to-Volchok anatomical transfer. No game code.
Evaluate source on its own rig, use rest-relative segment angles & normalized
pad paths, solve target limb chains, keep original mesh and all bone lengths."""
import copy,json,hashlib,sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter1d,maximum_filter1d
from audit import GLB as Reader,audit
exec(Path('retarget_volchok.py').read_text().split("g=GLB('Volchok-anatomical-bind.glb')")[0])
class Rig:
 def __init__(self,file):
  self.g=Reader(file);self.j=self.g.j;self.nodes=self.j['nodes'];self.names={n['name']:i for i,n in enumerate(self.nodes)};self.par={c:i for i,n in enumerate(self.nodes) for c in n.get('children',[])}
  self.t=np.array([n.get('translation',[0,0,0]) for n in self.nodes]);self.r=np.array([n.get('rotation',[0,0,0,1]) for n in self.nodes]);self.s=np.array([n.get('scale',[1,1,1]) for n in self.nodes])
  self.order=[];seen=set()
  def visit(i):
   if i in seen:return
   if i in self.par:visit(self.par[i])
   self.order.append(i);seen.add(i)
  for i in range(len(self.nodes)):visit(i)
  self.rest=self.fk(self.t,self.r,self.s)
 def fk(self,t,r,s=None):
  s=self.s if s is None else s;M=np.tile(np.eye(4),(len(t),1,1));M[:,:3,:3]=Rotation.from_quat(r).as_matrix()*s[:,None,:];M[:,:3,3]=t
  for i in self.order:
   if i in self.par:M[i]=M[self.par[i]]@M[i]
  return M
 def sample(self,clip,n):
  a=next(a for a in self.j['animations'] if a['name']==clip);d=max(float(self.g.a(s['input'])[-1,0]) for s in a['samplers']);times=np.linspace(0,d,n);T=np.tile(self.t,(n,1,1));R=np.tile(self.r,(n,1,1));S=np.tile(self.s,(n,1,1))
  for c in a['channels']:
   k=c['target']['path'];i=c['target']['node'];s=a['samplers'][c['sampler']];x=self.g.a(s['input']).ravel();v=self.g.a(s['output']);tt=np.clip(times,x[0],x[-1]);step=v[np.clip(np.searchsorted(x,tt,side='right')-1,0,len(v)-1)]
   if k=='rotation':R[:,i]=step if s.get('interpolation')=='STEP' else (Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0])
   if k in ('translation','scale'):(T if k=='translation' else S)[:,i]=step if s.get('interpolation')=='STEP' else np.stack([np.interp(tt,x,v[:,u]) for u in range(3)],1)
  return a,times,T,R,S,np.stack([self.fk(t,r,s) for t,r,s in zip(T,R,S)])
 def pos(self,M,name):return M[self.names[name],:3,3]
 def direction(self,M,a,b):return self.pos(M,b)-self.pos(M,a)
 def angle(self,M,a,b):
  v=self.direction(M,a,b);return np.arctan2(v[2],-v[1])
 def change(self,M,a,b):return wrap(self.angle(M,a,b)-self.angle(self.rest,a,b))
 def set_angle(self,t,r,a,b,angle):
  i=self.names[a];M=self.fk(t,r);delta=wrap(angle-self.angle(M,a,b));w=Rotation.from_rotvec([-delta,0,0]).as_matrix()@M[i,:3,:3];p=self.par.get(i);r[i]=Rotation.from_matrix(M[p,:3,:3].T@w if p is not None else w).as_quat()
def wrap(x):return (x+np.pi)%(2*np.pi)-np.pi
def dur(g,a):return max(float(g.a(s['input'])[-1,0]) for s in a['samplers'])
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def write_channel(g,b,i,k,t,v):
 c=next((c for c in b['channels'] if c['target']=={'node':i,'path':k}),None)
 if c is None:c={'target':{'node':i,'path':k}};b['channels'].append(c)
 c['sampler']=len(b['samplers']);b['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(v,'VEC4' if k=='rotation' else 'VEC3'),interpolation='LINEAR'))
def sign_continuity(q):
 for k in range(1,len(q)):
  if np.dot(q[k],q[k-1])<0:q[k]*=-1
 return q
def spine_span(r,M,links):
 a,b,c=links;return float(np.linalg.norm(r.direction(M,a,c))/(np.linalg.norm(r.direction(M,a,b))+np.linalg.norm(r.direction(M,b,c))))
def main():
 src=Rig('open-rig-library/fox-reference.glb');trg=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Anatomy-v4-Review.glb');g.j['animations']=[];meta=[]
 for clip in ['run','jump']:
  a,tt,T,R,S,B=trg.sample(clip,121);_,st,_,_,_,D=src.sample(clip.title(),121);g.j['animations'].append(copy.deepcopy(a))
  # Donor time remapped to original duration, preserve target facial morphs.
  # source spine arc changes in anatomical world coordinates, not absolute Euler.
  spine=[('Pelvis','Lumbar','hips','spine_1'),('Lumbar','Thorax','spine_1','spine_2'),('Thorax','Chest','spine_2','spine_3'),('Chest','NeckBase','spine_3','spine_4'),('NeckBase','NeckUpper','spine_4','spine_5'),('NeckUpper','Head','spine_5','head')]
  chains=[]
  for side in ['L','R']:
   s=side.lower()
   chains.extend([([f'{x}.{side}' for x in ['Humerus','Forearm','Metacarpus','ForeToe']], [f'front_leg_{x}_{s}' for x in ['upper','lower','ankle','tip']]),([f'{x}.{side}' for x in ['Femur','Tibia','Metatarsus','HindToe']], [f'back_leg_{x}_{s}' for x in ['upper','lower','ankle','tip']])])
  for amp in [.20,.30,.45,.75]:
   U=T.copy();Q=R.copy();changed=set();errors=[];source_hips=src.names['hips'];target_root=trg.names['Root'];ratio=(trg.rest[trg.names['Pelvis'],1,3]/src.rest[source_hips,1,3])
   for f in range(len(tt)):
    w=amp*(1 if clip=='run' else float(smooth(f/120/.13)*smooth((1-f/120)/.13)))
    t=U[f];r=Q[f];A=D[f];base=B[f]
    # Preserve in-place X/Z whilst reflecting donor vertical pelvis timing.
    dy=(src.pos(A,'hips')[1]-src.rest[source_hips,1,3])*ratio
    t[target_root,1]=T[f,target_root,1]*(1-w)+(trg.t[target_root,1]+dy)*w
    for x,y,a0,b0 in spine:
     # Limit donor arc so compact stylized torso doesn't fold into the neck.
     delta=np.clip(src.change(A,a0,b0),-.55,.55);goal=trg.angle(trg.rest,x,y)+delta
     phi=trg.angle(base,x,y);trg.set_angle(t,r,x,y,phi+w*wrap(goal-phi));changed.add(trg.names[x])
    for names,donor in chains:
     # Donor tip trajectory in limb-root coordinates, length-normalized.
     lens=np.array([np.linalg.norm(trg.direction(trg.rest,x,y)) for x,y in zip(names,names[1:])])
     slens=sum(np.linalg.norm(src.direction(src.rest,x,y)) for x,y in zip(donor,donor[1:]))
     btip=trg.direction(base,names[0],names[-1])[[1,2]];resttip=trg.direction(trg.rest,names[0],names[-1])[[1,2]]
     dtip=src.direction(A,donor[0],donor[-1])[[1,2]];srest=src.direction(src.rest,donor[0],donor[-1])[[1,2]]
     target=btip+w*(resttip+(dtip-srest)*lens.sum()/slens-btip)
     # Keep actual donor segment phasing as IK's angle prior, fit Y/Z end target.
     orig=np.array([trg.angle(base,x,y) for x,y in zip(names,names[1:])]);rest=np.array([trg.angle(trg.rest,x,y) for x,y in zip(names,names[1:])]);dd=np.array([src.change(A,x,y) for x,y in zip(donor,donor[1:])]);prior=orig+w*wrap(rest+dd-orig)
     # Projected segment lengths retain lateral spread approximately. Positive/negative
     # bending branch must be inherited from anatomical rest -- not flip knees.
     ll=np.array([np.linalg.norm(trg.direction(trg.rest,x,y)[[1,2]]) for x,y in zip(names,names[1:])])
     def residual(q):
      yz=np.array([-np.sum(ll*np.cos(q)),np.sum(ll*np.sin(q))])
      bend=wrap(q[1]-q[0]);sign=np.sign(wrap(rest[1]-rest[0]));pen=min(0.,sign*bend-.05)*2
      return np.r_[(yz-target)*4,wrap(q-prior)*.32,pen]
     q=least_squares(residual,prior,bounds=(prior-.8,prior+.8),max_nfev=20).x
     for x,y,angle in zip(names,names[1:],q):trg.set_angle(t,r,x,y,float(angle));changed.add(trg.names[x])
     M=trg.fk(t,r);errors.append(float(np.linalg.norm(trg.direction(M,names[0],names[-1])[[1,2]]-target)))
   # Real skin clearance (both LOD, no morph movement affecting feet).
   ib=trg.g.a(trg.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);ids=trg.j['skins'][0]['joints'];M=np.stack([trg.fk(t,r,s)[ids] for t,r,s in zip(U,Q,S)])@ib;floor=np.full(len(tt),np.inf)
   for mesh in trg.j['meshes']:
    at=mesh['primitives'][0]['attributes'];P=trg.g.a(at['POSITION']);J=trg.g.a(at['JOINTS_0']).astype(int);W=trg.g.a(at['WEIGHTS_0']);h=np.c_[P,np.ones(len(P))]
    for i in range(0,len(tt),16):
     e=min(i+16,len(tt));p=sum(np.einsum('tvij,vj->tvi',M[i:e,J[:,k],:3,:],h)*W[None,:,k,None] for k in range(4));floor[i:e]=np.minimum(floor[i:e],p[:,:,1].min(1))
   need=np.maximum(0,.003-floor);mode='wrap' if clip=='run' else 'nearest'
   lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,5,mode=mode),1.2,mode=mode));U[:,target_root,1]+=lift
   b=copy.deepcopy(a);b['name']=f'{clip}_cc0_fox_fit_{int(amp*100)}';b['extras']={'lcExperiment':{'source':'Mesh2Motion CC0 fox '+clip.title(),'sourceSha256':src.g.sha256,'amplitude':amp,'kind':'rest-relative source trajectories and species-specific sagittal IK','originalDuration':float(tt[-1]),'researchOnly':True}}
   for i in sorted(changed):write_channel(g,b,i,'rotation',tt,sign_continuity(Q[:,i]))
   write_channel(g,b,target_root,'translation',tt,U[:,target_root]);g.j['animations'].append(b)
   M=np.stack([trg.fk(t,r,s) for t,r,s in zip(U,Q,S)])
   meta.append({'clip':b['name'],'samples':len(tt),'sourceDuration':float(st[-1]),'targetDuration':float(tt[-1]),'rootClearanceMax':float(lift.max()),'padTrajectoryRmsHeight':float(np.sqrt(np.mean(np.square(errors)))/2.8893669),'baseTorsoFlexSpan':float(np.ptp([spine_span(trg,m,['Pelvis','Thorax','Chest']) for m in B])),'fitTorsoFlexSpan':float(np.ptp([spine_span(trg,m,['Pelvis','Thorax','Chest']) for m in M]))})
   print(meta[-1],flush=True)
 g.save('Volchok-CC0-Fox-Fit-Uncompacted.glb');Path('donor-fit-metrics.json').write_text(json.dumps(meta,indent=2))
if __name__=='__main__':main()
