"""Research-only transfer of actual Quaternius CC0 canine locomotion.
Source foot endpoints are skinned pad measurements, not IK helper positions.
Target original Volchok geometry, skin, closed-mouth facial channels preserved."""
from species_study import *
from donor_motion import GLB,write_channel,sign_continuity,smooth
from behavior_transfer import norm,swing,cap_rot,world_set,world_fit,delta,get_geo,clearance
from scipy.ndimage import gaussian_filter1d,maximum_filter1d
def pads_setup(r,source):
 gs=[g for g in geometries(r) if 'LOD1' not in g['name']];verts=[skin(r.rest[None],g)[0] for g in gs];floor=min(v[:,1].min() for v in verts);height=max(v[:,1].max() for v in verts)-floor
 names=['FF.L_end','FF.R_end','FFB.L_end','FFB.R_end'] if source else ['ForeToe.L','ForeToe.R','HindToe.L','HindToe.R']
 pos=np.array([r.pos(r.rest,n) for n in names]);masks=[[] for _ in range(4)]
 for g,v in zip(gs,verts):
  dist=np.linalg.norm(v[:,None,[0,2]]-pos[None,:,[0,2]],axis=-1);near=dist.argmin(1)
  for k in range(4):
   mask=(near==k)&(dist[:,k]<(.18 if source else .15)*height)&(v[:,1]<floor+(.12 if source else .055)*height)
   if mask.any():masks[k].append((g,mask))
 assert all(sum(m.sum() for g,m in x)>=5 for x in masks)
 def pads(M):
  p=[np.concatenate([skin(M,g,m) for g,m in data],axis=1) for data in masks];return np.stack([x.mean(1) for x in p],1),np.stack([x[:,:,1].min(1) for x in p],1)
 return pads,*pads(r.rest[None]),height,floor
def fit_leg(src,trg,A,t,r,side,front,goal,w):
 if front:
  chain=[f'{x}.{side}' for x in ['Humerus','Forearm','Metacarpus','ForeToe']];source=[f'{x}.{side}' for x in ['FrontUpperLeg','FrontLowerLeg','FrontLowerLeg_end']];source[2]=f'FrontLowerLeg.{side}_end';foot=f'FF.{side}'
 else:
  chain=[f'{x}.{side}' for x in ['Femur','Tibia','Metatarsus','HindToe']];source=[f'{x}.{side}' for x in ['BackLeg','BackUpperLeg','BackLowerLeg']];foot=f'FFB.{side}'
 a,b,c,d=chain;P=np.array([trg.pos(trg.rest,n) for n in chain]);L=np.linalg.norm(np.diff(P,axis=0),axis=1);G=trg.fk(t,r);root=trg.pos(G,a)
 # Distal paw orientation uses the genuine reference posture, but caps twist to avoid crushing the short stylized toe.
 D=cap_rot(delta(src,A,foot),w,42);distal=D@(P[3]-P[2]);ankle=goal-distal;u=norm(ankle-root);l=np.clip(np.linalg.norm(ankle-root),abs(L[0]-L[1])+.018,L[0]+L[1]-.008)
 ankle=root+l*u;sp=src.pos(A,source[1])-src.pos(A,source[0]);sp-=u*(u@sp);rp=P[1]-P[0];rp-=u*(u@rp);pole=norm(.65*norm(rp)+.35*norm(sp))
 if np.linalg.norm(pole)<.1:pole=norm(np.cross(u,[1,0,0]))
 q=(L[0]**2-L[1]**2+l*l)/(2*l);mid=root+q*u+np.sqrt(max(0,L[0]**2-q*q))*pole
 for name,x,y,sn in [(a,P[1]-P[0],mid-root,source[0]),(b,P[2]-P[1],ankle-mid,source[1])]:
  rest=trg.rest[trg.names[name],:3,:3];W=cap_rot(delta(src,A,sn),w*.4,55)@rest;world_set(trg,t,r,name,swing(W@rest.T@x,y)@W)
 world_set(trg,t,r,c,D@trg.rest[trg.names[c],:3,:3]);world_set(trg,t,r,d,D@trg.rest[trg.names[d],:3,:3])
 return float(np.linalg.norm(trg.pos(trg.fk(t,r),d)-goal))
def blend_pose(T,R,i,j,w):
 q=(Rotation.from_quat(R[i]).inv()*Rotation.from_quat(R[j])).as_rotvec();return T[i]+w*(T[j]-T[i]),(Rotation.from_quat(R[i])*Rotation.from_rotvec(q*w)).as_quat()
def close_cycle(T,R,n=6):
 # Exported source has minor seam discontinuity; average boundary poses with matched cyclic crossfade.
 a,b=blend_pose(T,R,0,-1,.5)
 for i in range(n):
  w=float(smooth(i/max(1,n-1)));t=T[i].copy();r=R[i].copy();T[i]=a+w*(t-a);R[i]=(Rotation.from_quat(b)*Rotation.from_rotvec((Rotation.from_quat(b).inv()*Rotation.from_quat(r)).as_rotvec()*w)).as_quat()
  j=len(T)-1-i;t=T[j].copy();r=R[j].copy();T[j]=a+w*(t-a);R[j]=(Rotation.from_quat(b)*Rotation.from_rotvec((Rotation.from_quat(b).inv()*Rotation.from_quat(r)).as_rotvec()*w)).as_quat()
def main():
 src=Rig('open-rig-library/extended/husky.glb');trg=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Anatomy-v4-Review.glb');g.j['animations']=[];srcpads,spr,sgr,sh,sfloor=pads_setup(src,True);tpads,tpr,tgr,th,tfloor=pads_setup(trg,False);spr=spr[0];sgr=sgr[0];tpr=tpr[0];tgr=tgr[0]
 root=trg.names['Root'];hip_ratio=trg.pos(trg.rest,'Pelvis')[1]/src.pos(src.rest,'Back')[1];feet=[('L',True),('R',True),('L',False),('R',False)]
 toe=np.array([trg.pos(trg.rest,('ForeToe.' if f else 'HindToe.')+s) for s,f in feet]);meta=[];geo=get_geo(trg)
 body=[('Pelvis','Back',35),('Lumbar','Torso',42),('Thorax','Torso2',45),('Chest','Torso3',45),('NeckBase','Neck1',43),('NeckUpper','Neck3',43),('Head','Head',42)]
 for clip,name,amp,old,cyclic in [('Walk','walk_husky_fit',.70,'walk',True),('Gallop','run_husky_fit',.65,'run',True),('Gallop_Jump','jump_husky_fit',.68,'jump',False),('Jump_ToIdle','land_husky_fit',.60,'land',False)]:
  source='AnimalArmature|'+clip;duration=max(float(src.g.a(sm['input'])[-1,0]) for a in src.j['animations'] if a['name']==source for sm in a['samplers']);_,ts,_,_,_,M=src.sample(source,max(3,int(np.ceil(duration*90))+1));n=len(ts);sp,sg=srcpads(M);T=np.tile(trg.t,(n,1,1));R=np.tile(trg.r,(n,1,1));errs=[]
  # Calibrate target-to-source leg-size ratios independently. Use target foot-relative data
  # rather than globally scaling a realistic dog by the oversized stylized head.
  ratios=[]
  for s,front in feet:
   t0=trg.pos(trg.rest,('Humerus.' if front else 'Femur.')+s);s0=src.pos(src.rest,('FrontUpperLeg.' if front else 'BackLeg.')+s)
   idx=len(ratios);ratios.append(np.linalg.norm(t0-toe[idx])/np.linalg.norm(s0-spr[idx]))
  ratios=np.array(ratios)
  for i,A in enumerate(M):
   t,r=T[i],R[i];shift=src.pos(A,'Back')-src.pos(src.rest,'Back');t[root]+=amp*shift*np.array([hip_ratio*.6,hip_ratio,hip_ratio*.8])
   for a,b,l in body:world_fit(src,trg,A,t,r,a,b,amp,l)
   for s in ('L','R'):
    world_fit(src,trg,A,t,r,'Scapula.'+s,'FrontShoulder.'+s,amp,40)
    for e in range(1,4):world_fit(src,trg,A,t,r,f'Ear{e}.{s}',f'Ear{e}.{s}',amp,35)
   for k in range(1,7):world_fit(src,trg,A,t,r,f'Tail{k}',f'Tail{k}',amp,45)
   goals=toe.copy()
   for k,(s,front) in enumerate(feet):
    # Map measured pad center fore/aft motion relative rest. Height from lowest
    # surface, with source ground contact clamped rather than transferring source penetration.
    goals[k,0]+=np.clip((sp[i,k,0]-spr[k,0])*ratios[k]*amp,-.045,.045)
    goals[k,2]+=(sp[i,k,2]-spr[k,2])*ratios[k]*amp
    gap=max(0.,float(sg[i,k]-sfloor));restgap=max(0.,float(sgr[k]-sfloor))
    goals[k,1]+=(gap-restgap)*ratios[k]*amp
    errs.append(fit_leg(src,trg,A,t,r,s,front,goals[k],amp))
  if cyclic:close_cycle(T,R,n=max(3,min(7,n//9)))
  floor=clearance(trg,T,R,geo);need=np.maximum(0,.003-floor);mode='wrap' if cyclic else 'nearest';lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,5,mode=mode),1.,mode=mode));T[:,root,1]+=lift
  if cyclic:T[-1]=T[0];R[-1]=R[0]
  a={'name':name,'samplers':[],'channels':[],'extras':{'lcExperiment':{'sourceClip':source,'sourceSha256':src.g.sha256,'amplitude':amp,'method':'canine skinned pads + 3D IK + sagittal and lateral spine/neck + anatomical bend','researchOnly':True}}}
  for j in range(38):write_channel(g,a,j,'rotation',ts,sign_continuity(R[:,j]))
  write_channel(g,a,root,'translation',ts,T[:,root])
  orig=next(z for z in trg.j['animations'] if z['name']==old);dd=max(float(trg.g.a(sm['input'])[-1,0]) for sm in orig['samplers'])
  # reuse only our own facial animation; do not import source mouth movement.
  for c in orig['channels']:
   if c['target']['path']!='weights':continue
   sm=orig['samplers'][c['sampler']];x=trg.g.a(sm['input']).ravel();v=trg.g.a(sm['output']).reshape(len(x),-1);tt=np.clip(ts/duration*dd,x[0],x[-1]);vv=np.stack([np.interp(tt,x,v[:,i]) for i in range(v.shape[1])],1);vv[:,4]=0;vv[:,7]=0
   if cyclic:vv[-1]=vv[0]
   a['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(vv.ravel(),'SCALAR'),interpolation='LINEAR'));a['channels'].append(dict(sampler=len(a['samplers'])-1,target=c['target']))
  g.j['animations'].append(a);row=dict(clip=name,source=source,duration=duration,strength=amp,legRatios=ratios.tolist(),rootClearanceMax=float(lift.max()),endpointRmsHeight=float(np.sqrt(np.mean(np.square(errs)))/th),sourcePadGroundRangeHeight=(np.ptp(sg,axis=0)/sh).tolist(),closedCycle=cyclic);print(row,flush=True);meta.append(row)
 g.save('Volchok-Husky-Lab-Uncompacted.glb');Path('husky-transfer-metrics.json').write_text(json.dumps(meta,indent=2))
if __name__=='__main__':main()
