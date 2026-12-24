"""Second hyena contact experiment: constrained phase-dependent elbow/carpus,
stable toes during stance, warm-start adjacent poses. Source rest geometry,
own proportions and original body timing; never increase bone length."""
from hyena_gallop import *
from foreleg_constraint import directions
from behavior_transfer import swing
from scipy.optimize import least_squares
from scipy.spatial.transform import Slerp
LEGS=[('R',False),('R',True),('L',False),('L',True)]
def fit_fore_hyena(r,t,q,side,shift,phaseLift,prev):
 chain=[f'{k}.{side}' for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']];ix=[r.names[k] for k in chain];P=r.rest[ix,:3,3];z=r.fk(t,q);current=z[ix,:3,3];L=np.linalg.norm(np.diff(P,axis=0),axis=1);goal=current[-1]+shift;start=current[0]
 prior=chain_info(current)[0];rest=chain_info(P)[0]
 # Flexion is naturally higher in swing, lower in weight bearing.
 # Significant negative carpal flex is allowed in airborne phase, never a full hook.
 w=phaseLift;lo=np.r_[np.radians([-12,-83,4,-12-23*w]),rest[4:]-.22]
 hi=np.r_[np.radians([54,-35,65+50*w,20+10*w]),rest[4:]+.22]
 prior[2]=abs(prior[2]);prior=np.clip(prior,lo+1e-6,hi-1e-6)
 # Penalize an abrupt change from the preceding frame but prioritize actual endpoint.
 def cost(v):
  A=directions(np.cumsum(v[:4]),v[4:]);pred=start+(A*L[:,None]).sum(0);data=(pred-goal)*np.array([22,34,29]);fidelity=(v-prior)*np.array([.14,.16,.18,.16,.65,.65,.70,.65]);temporal=np.zeros(8) if prev is None else (v-prev)*np.array([.40,.42,.40,.40,.45,.45,.45,.45]);flat=(np.cumsum(v[:4])[-1]-rest[:4].sum())*.35*(1-w)
  return np.r_[data,fidelity,temporal,flat]
 canonical=np.clip(np.r_[np.radians([18,-55,35+63*w,-12*w]),rest[4:]],lo+1e-6,hi-1e-6);seed=canonical if prev is None else np.clip(.35*canonical+.65*prev,lo+1e-6,hi-1e-6)
 v=least_squares(cost,seed,bounds=(lo,hi),max_nfev=42,ftol=2e-6,xtol=2e-6,gtol=2e-6).x
 A=directions(np.cumsum(v[:4]),v[4:]);d0=np.diff(P,axis=0)
 for k,name in enumerate(chain[:-1]):world_set(r,t,q,name,swing(d0[k],A[k])@r.rest[ix[k],:3,:3])
 m=r.fk(t,q);W=m[ix[-2],:3,:3]@r.rest[ix[-2],:3,:3].T@r.rest[ix[-1],:3,:3]
 # Keep paw pad planar on ground; blend into natural toe follow during flight.
 target=Rotation.from_matrix(r.rest[ix[-1],:3,:3]);follow=Rotation.from_matrix(W);tr=(target*Rotation.from_rotvec((target.inv()*follow).as_rotvec()*w)).as_matrix();world_set(r,t,q,chain[-1],tr)
 return v

def set_hind_toe(r,t,q,side,w):
 i=r.names['HindToe.'+side];m=r.fk(t,q);base=Rotation.from_matrix(r.rest[i,:3,:3]);follow=Rotation.from_matrix(m[i,:3,:3]);world_set(r,t,q,'HindToe.'+side,(base*Rotation.from_rotvec((base.inv()*follow).as_rotvec()*w)).as_matrix())

def generate():
 r=Rig(SOURCE);p=profile(r);H=p['height'];ids,ib,geo=setup(r,p);g=GLB(SOURCE);g.j['animations']=[];idle,_,IT,IR,IS,IM=r.sample('idle',2);base=pads(r,geo,ids,ib,IM[0]);report=[]
 for name,starts,duty,stride,frontLift,hindLift in [('run',[0,.32,.13,.44],.30,.36,.23,.23)]:
  a0=next(a for a in r.j['animations'] if a['name']==name);duration=dur(r.g,a0);n=int(np.ceil(duration*120))+1;a,t,T,R,S,M=r.sample(name,n);f=np.linspace(0,1,n);U=T.copy();Q=R.copy();body=[1,2,3,4,5,6];DR=(Rotation.from_quat(np.broadcast_to(IR[0,body],(n,len(body),4)).reshape(-1,4)).inv()*Rotation.from_quat(Q[:,body].reshape(-1,4))).as_rotvec().reshape(n,len(body),3);Q[:,body]=(Rotation.from_quat(np.broadcast_to(IR[0,body],(n,len(body),4)).reshape(-1,4))*Rotation.from_rotvec((DR*.42).reshape(-1,3))).as_quat().reshape(n,len(body),4)
  U[:,0,1]=IT[0,0,1]-.012+.014*np.cos(4*np.pi*f)
  if name=='run':
   end=max(starts)+duty;air=smooth(np.clip((f-end)/(.5*(1-end)),0,1))*smooth(np.clip((1-f)/(.5*(1-end)),0,1));U[:,0,1]+=.105*air
  target=np.tile(base,(n,1,1));target[:,:,1]=.009
  for k,start in enumerate(starts):
   for i,phase in enumerate(f):
    dz,gap=swing_profile(phase,start,duty,stride,frontLift if k%2 else hindLift)
    target[i,k,2]+=dz;target[i,k,1]+=gap+(air[i]*.095 if name=='run' else 0)
  idsLimb=[r.names[k+'.'+side] for side,front in LEGS for k in (['Scapula','Humerus','Forearm','Metacarpus','ForeToe'] if front else ['Femur','Tibia','Metatarsus','HindToe'])]
  # Warm up one full cycle before measuring the second cycle. Both front
  # limbs are held on the same anatomical shoulder branch.
  prev=[None]*4;last=None
  for loop in range(3):
   for i in range(n):
    if i>0:Q[i,idsLimb]=Q[i-1,idsLimb]
    elif last is not None:Q[i,idsLimb]=last
    wi=smooth((target[i,:,1]-.009)/.15);current_prev=prev.copy()
    for _ in range(7):
     pos=pads(r,geo,ids,ib,r.fk(U[i],Q[i]));err=target[i]-pos
     if np.max(np.abs(err))<.008 and _>0:break
     for k,(side,front) in enumerate(LEGS):
      shift=np.clip(err[k]*.94,-.24,.24)
      if front:current_prev[k]=fit_fore_hyena(r,U[i],Q[i],side,shift,wi[k],prev[k])
      else:
       z=r.fk(U[i],Q[i]);current_prev[k],_=hindfit(r,U[i],Q[i],z,side,prev[k],goalShift=shift,stifleMax=82+28*wi[k],hockMax=76+13*wi[k],lateralDev=.22);set_hind_toe(r,U[i],Q[i],side,wi[k])
    prev=current_prev
   last=Q[-1,idsLimb].copy()
   print(name,'warm cycle',loop+1,flush=True)
  dif=(Rotation.from_quat(Q[-1]).inv()*Rotation.from_quat(Q[0])).as_rotvec()
  # The remaining exact seam closure is distributed across the last 3 keys.
  for j in range(1,4):
   k=n-1-j;v=smooth((4-j)/4);Q[k]=(Rotation.from_quat(Q[k])*Rotation.from_rotvec(dif*v)).as_quat()
  U[-1]=U[0];Q[-1]=Q[0]
  Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.005-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='wrap'),.75,mode='wrap'));U[:,0,1]+=lift;U[-1]=U[0]
  b=copy.deepcopy(a);b['name']=name+'_hyena_contact_v4';b['extras']={'lcExperiment':{'method':'anatomical phase dependent IK, stable planted toe, warm starts, actual skin pad goal, cyclic in-place','stanceStart':starts,'duty':duty,'stride':stride,'researchOnly':True}}
  for j in range(38):write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
  write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b)
  measured=np.stack([pads(r,geo,ids,ib,r.fk(u,q)) for u,q in zip(U,Q)]);m=measure(r,a,t,U,Q,S,p,geo,ib,ids);e=measured-target;support=target[:,:,1]<.02
  row=dict(clip=b['name'],phase=f.tolist(),duration=duration,stanceStarts=starts,stanceDuty=duty,padTargets=target.tolist(),padPositions=measured.tolist(),maxFloorLift=float(lift.max()),positionRMSError=float(np.sqrt(np.mean(e**2))),stanceRMSError=float(np.sqrt(np.mean(e[support]**2))),actualAirFraction=float((measured[:,:,1].min(1)>.025*H).mean()),seamInitialDegrees=float(np.degrees(np.linalg.norm(dif,axis=1)).max()),metrics=m)
  report.append(row);print(b['name'],'air',row['actualAirFraction'],'all error',row['positionRMSError'],'stance error',row['stanceRMSError'],'root lift',row['maxFloorLift'],'skin',[(v['primaryPass'],round(v['p01'],3),round(v['p99'],3),v['overlap']) for v in m['geometry']],flush=True)
 g.save('actual-pet-studies/Hohotala-Contact-v4-Uncompacted.glb');Path('hyena-contact-v4-fit.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__':generate()
