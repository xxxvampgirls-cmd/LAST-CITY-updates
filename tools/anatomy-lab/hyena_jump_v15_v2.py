"""One coherent in-place jump: anticipatory crouch, hind push, aerial gather,
front landing then hind landing, settle into corrected neutral. No game timing
changes; duration is the prior land clip's duration. Authored lab experiment."""
from hyena_gait_v4 import fit_fore_hyena,set_hind_toe,LEGS,pads
from hyena_transfer import *
from behavior_transfer import world_set
from scipy.interpolate import PchipInterpolator
from hyena_pose_volume import make_weld,relax_hyena
from pose_volume_corrective import local_delta
from species_study import geometries
from dq_skin_study import linear
def build():
 r=Rig(SOURCE);p=profile(r);H=p['height'];ids,ib,geo=setup(r,p);g=GLB(SOURCE);g.j['animations']=[];idle,t0,IT,IR,IS,IM=r.sample('idle',2);base=pads(r,geo,ids,ib,IM[0]);d=dur(r.g,next(a for a in r.j['animations'] if a['name']=='land'));t=np.linspace(0,d,int(np.ceil(d*120))+1);f=t/d;n=len(t)
 phase=np.array([0,.12,.23,.36,.51,.64,.72,.82,.91,1.])
 y=np.array([0,-.10,.065,.28,.37,.21,.035,-.075,-.023,0])
 pitch=np.array([0,4,-8,-9,-2,6,11,4,0,0])
 fg=np.array([0,0,.10,.22,.30,.12,0,0,0,0]);hg=np.array([0,0,0,.23,.28,.25,.13,0,0,0])
 fz=np.array([0,-.03,.05,-.12,.15,.20,.19,.02,-.02,0]);hz=np.array([0,.02,-.12,.15,.18,.06,-.03,-.13,-.05,0])
 F=lambda v:PchipInterpolator(phase,v)(f)
 U=np.tile(IT[0],(n,1,1));Q=np.tile(IR[0],(n,1,1));S=np.tile(IS[0],(n,1,1));U[:,0,1]+=F(y)
 target=np.tile(base,(n,1,1));target[:,:,1]=.009
 for k,(side,front) in enumerate(LEGS):
  target[:,k,1]+=F(fg if front else hg);target[:,k,2]+=F(fz if front else hz)
  # subtle independent lateral placement, return to original shape
  target[:,k,0]+=(1 if side=='L' else -1)*.025*np.sin(np.pi*f)**2
 idsLimb=[r.names[k+'.'+s] for s,fr in LEGS for k in (['Scapula','Humerus','Forearm','Metacarpus','ForeToe'] if fr else ['Femur','Tibia','Metatarsus','HindToe'])]
 prev=[None]*4;last=None
 for loop in range(2):
  for i in range(n):
   theta=float(F(pitch)[i])
   for name,scale in [('Pelvis',.55),('Lumbar',.7),('Thorax',.85),('Chest',1),('NeckBase',.4),('NeckUpper',.2),('Head',.12)]:
    j=r.names[name];world_set(r,U[i],Q[i],name,Rotation.from_euler('x',theta*scale,degrees=True).as_matrix()@IM[0,j,:3,:3])
   if i>0:Q[i,idsLimb]=Q[i-1,idsLimb]
   elif last is not None:Q[i,idsLimb]=last
   wi=smooth((target[i,:,1]-.009)/.15);current=prev.copy()
   for _ in range(8):
    pos=pads(r,geo,ids,ib,r.fk(U[i],Q[i]));err=target[i]-pos
    if np.max(abs(err))<.008 and _>0:break
    for k,(side,front) in enumerate(LEGS):
     shift=np.clip(err[k]*.94,-.24,.24)
     if front:current[k]=fit_fore_hyena(r,U[i],Q[i],side,shift,wi[k],prev[k])
     else:
      z=r.fk(U[i],Q[i]);current[k],_=hindfit(r,U[i],Q[i],z,side,prev[k],goalShift=shift,stifleMax=82+28*wi[k],hockMax=76+13*wi[k],lateralDev=.22);set_hind_toe(r,U[i],Q[i],side,wi[k])
   prev=current
  last=Q[-1,idsLimb].copy()
  print("jump warm pass",loop+1,flush=True)
 # End exactly at the independently corrected initial stance instead of restoring the broken idle.
 endDelta=(Rotation.from_quat(Q[-1]).inv()*Rotation.from_quat(Q[0])).as_rotvec()
 for j in range(1,9):
  k=n-1-j;w=smooth((9-j)/9);Q[k]=(Rotation.from_quat(Q[k])*Rotation.from_rotvec(endDelta*w)).as_quat()
 Q[-1]=Q[0];U[-1]=U[0]
 Mw={i:np.tile(np.zeros(8),(n,1)) for i in range(2)};floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.004-floor);U[:,0,1]+=need;U[-1]=U[0]
 # Keep raw prototype for shape review.
 b=copy.deepcopy(idle);b['name']='jump_hyena_full_raw';b['extras']={'lcExperiment':{'method':'single contact-continuous jump and landing, neutral correction, authored motion','researchOnly':True}}
 for j in range(38):write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
 write_channel(g,b,0,'translation',t,U[:,0])
 for c in b['channels']:
  if c['target']['path']!='weights':continue
  c0=next(cc for cc in idle['channels'] if cc['target']==c['target']);sm=idle['samplers'][c0['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);vv=np.tile(v[0],(n,1));vv[:,4]=0;vv[:,7]=0;c['sampler']=len(b['samplers']);b['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(vv.ravel(),'SCALAR'),interpolation='LINEAR'))
 # Remove old unused samplers (idle duration otherwise lengthens the new clip).
 ix=sorted(set(c['sampler'] for c in b['channels']));mp={old:i for i,old in enumerate(ix)}
 b['samplers']=[b['samplers'][i] for i in ix]
 for c in b['channels']:c['sampler']=mp[c['sampler']]
 g.j['animations']=[b]
 g.save('actual-pet-studies/Hohotala-FullJump-v2-Raw-Uncompacted.glb')
 measured=np.stack([pads(r,geo,ids,ib,r.fk(u,q)) for u,q in zip(U,Q)])
 print('full jump pose RMSE',float(np.sqrt(np.mean((measured-target)**2))),'end degrees before taper',float(np.degrees(np.linalg.norm(endDelta,axis=1)).max()),'air',float((measured[:,:,1].min(1)>.025*H).mean()),flush=True)
 Path('hyena-full-jump-v2-fit.json').write_text(json.dumps(dict(phases=f.tolist(),time=t.tolist(),target=target.tolist(),measured=measured.tolist(),endDeltaDegrees=float(np.degrees(np.linalg.norm(endDelta,axis=1)).max())),indent=2))
if __name__=='__main__':build()
