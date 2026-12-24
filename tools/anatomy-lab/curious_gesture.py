"""Lab-only expressive three-legged alert: real grounded skin supports,
asymmetric head/ear attention, signed limb IK, seamless return to idle.
No morphs or rig changes, jaw stays shut."""
from donor_motion import *
from sit_support_solver import setup as support_setup
from foreleg_constraint import fit, floor_skin
from hindleg_constraint import hindfit
from husky_adaptive import setup as audit_setup,morphs
from species_study import skin
from behavior_transfer import world_set

BASE='Volchok-Anatomy-v4-Review.glb'
def actual_pads(r,t,q,supports):
 M=r.fk(t,q);data=[];minima=[]
 for g,masks,*_ in supports:
  p=skin(M[None],g)[0];data.append(np.array([p[m].mean(0) for m in masks]));minima.append(np.array([p[m,1].min() for m in masks]))
 pos=np.mean(data,0);pos[:,1]=np.min(minima,axis=0)
 return pos,np.array(data),np.array(minima)

def pose(r,T,Q,M,supports,legs,base,weight,lift,look,variant):
 t=T.copy();q=Q.copy()
 if weight<1e-6 and lift<1e-6 and abs(look)<1e-6:return t,q
 # Lift left forepaw; shift weight toward the triangle of other three feet.
 t[0]+=np.array([-.16*weight, -.035*weight,-.10*weight])
 for n,z in [('Pelvis',-2.5),('Lumbar',-3.5),('Thorax',-5.),('Chest',-5.)]:
  i=r.names[n];world_set(r,t,q,n,Rotation.from_euler('z',z*weight,degrees=True).as_matrix()@M[i,:3,:3])
 # Gently point the nose toward a sound (not copied face animation).
 for n,mul in [('NeckBase',.28),('NeckUpper',.58),('Head',1.)]:
  i=r.names[n];rot=Rotation.from_euler('yxz',[12*look*mul,-6*look*mul,10*look*mul],degrees=True);world_set(r,t,q,n,rot.as_matrix()@M[i,:3,:3])
 for side,mul in [('L',1.),('R',-.40)]:
  for n,k in [('Ear1',1),('Ear2',.65),('Ear3',.30)]:
   i=r.names[n+'.'+side];rot=Rotation.from_euler('yxz',[7*look*mul*k,-9*look*mul*k,6*look*mul*k],degrees=True);m=r.fk(t,q);world_set(r,t,q,n+'.'+side,rot.as_matrix()@m[i,:3,:3])
 target=base.copy()
 target[0]+=np.array([.02*lift,variant*lift,.035*lift])
 # Start from current pose, solve against skin pads instead of assuming bone tip is ground.
 for k in range(5):
  cur,_,_=actual_pads(r,t,q,supports)
  for i,(side,front) in enumerate(legs):
   shift=np.clip((target[i]-cur[i])*.9,-.13,.13)
   if np.linalg.norm(shift)<.001:continue
   m=r.fk(t,q)
   if front:fit(r,t,q,m,q.copy(),side,None,shift,elbowMax=76,wristMax=28)
   else:hindfit(r,t,q,m,side,None,shift,stifleMax=100,hockMax=82)
  if np.max(abs(target-cur))<.007:break
 return t,q

def build():
 r=Rig(BASE);g=GLB(BASE);g.j['animations']=[];profile=json.loads(Path('anatomy_profile_volchok.json').read_text());supports,legs=support_setup(r);ids,ib,geo=audit_setup(r,profile)
 idle,it,IT,IR,IS,IM=r.sample('idle',2);base=actual_pads(r,IT[0],IR[0],supports)[0];rows=[]
 # Same key-phase timing for both candidate amplitudes: weight first, then raise, settle, lower, recover.
 duration=2.8;ts=np.linspace(0,duration,71);weight=smooth((ts-.12)/.50)*smooth((2.7-ts)/.48);lift=smooth((ts-.60)/.38)*smooth((2.24-ts)/.45);look=smooth((ts-.24)/.40)*smooth((2.62-ts)/.56)*(1+.12*np.sin((ts-.64)*9)*lift)
 for variant in [.20,.31]:
  TT=[];QQ=[]
  for k,w in enumerate(weight):
   t,q=pose(r,IT[0],IR[0],IM[0],supports,legs,base,w,lift[k],look[k],variant)
   # taper tiny initial/final solver deviation back into exactly original idle.
   a=smooth(min(ts[k],duration-ts[k])/.35)
   t=IT[0]+(t-IT[0])*a;q=(Rotation.from_quat(IR[0])*Rotation.from_rotvec((Rotation.from_quat(IR[0]).inv()*Rotation.from_quat(q)).as_rotvec()*a)).as_quat()
   TT.append(t);QQ.append(q)
  T=np.array(TT);R=np.array(QQ);S=np.tile(IS[0],(len(ts),1,1));a={'name':'curious_paw_'+str(round(variant*100)),'samplers':[],'channels':[],'extras':{'lcExperiment':{'method':'three supporting paws and independent head/ear attention, contact solve using skinned mesh; no size or jaw changes','researchOnly':True}}}
  Mw={}
  for c in idle['channels']:
   if c['target']['path']!='weights':continue
   sm=idle['samplers'][c['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);vv=np.stack([np.interp(np.mod(ts,x[-1]),x,v[:,i]) for i in range(v.shape[1])],1);vv[:,4]=0;vv[:,7]=0;vv[-1]=vv[0];mi=r.nodes[c['target']['node']]['mesh'];Mw[mi]=vv
   a['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(vv.ravel(),'SCALAR'),interpolation='LINEAR'));a['channels'].append(dict(sampler=len(a['samplers'])-1,target=c['target']))
  floor=floor_skin(r,T,R,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);T[:,0,1]+=need
  for i in range(38):write_channel(g,a,i,'rotation',ts,sign_continuity(R[:,i]))
  write_channel(g,a,0,'translation',ts,T[:,0]);g.j['animations'].append(a)
  measured=np.stack([actual_pads(r,t,q,supports)[0] for t,q in zip(T,R)])
  delta=measured-base
  row=dict(name=a['name'],poseKeys=len(ts),maxSkinFloorCorrection=float(need.max()),threePadXzErrorMax=float(np.linalg.norm(delta[:,1:,[0,2]].transpose(1,2,0),axis=1).max()),supportFloorMin=measured[:,1:,1].min(0).tolist(),supportFloorMax=measured[:,1:,1].max(0).tolist(),liftMax=float(delta[:,0,1].max()),base=base.tolist(),pads=measured.tolist(),times=ts.tolist())
  rows.append(row);print({k:v for k,v in row.items() if k not in ('pads','times')},flush=True)
 g.save('Volchok-Curious-Uncompacted.glb');Path('curious-gesture-fit.json').write_text(json.dumps(rows,indent=2))
if __name__=='__main__':build()
