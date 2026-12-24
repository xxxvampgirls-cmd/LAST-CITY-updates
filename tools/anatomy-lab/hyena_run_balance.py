"""Use the hyena's own gait phase and an amplitude-limited trunk, not a copy
of canine animation. Match source toe path relative to the hyena's quiet pose.
Retain physical widths and bone lengths. Compare all candidates on two LODs."""
from hyena_transfer import *
r=Rig(SOURCE);p=profile(r);ids,ib,geos=setup(r,p);g=GLB('actual-pet-studies/Hohotala-Anatomical-Lab.glb');g.j['animations']=[a for a in g.j['animations'] if a['name']=='run'];an=next(a for a in r.j['animations'] if a['name']=='run');d=dur(r.g,an);n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample('run',n);_,_,IT,IR,IS,IM=r.sample('idle',2);meta=[]
base=IR[0];body=[1,2,3,4,5,6];D=(Rotation.from_quat(np.broadcast_to(base[body],(n,len(body),4)).reshape(-1,4)).inv()*Rotation.from_quat(R[:,body].reshape(-1,4))).as_rotvec().reshape(n,len(body),3)
for torso,feet in [(0.8,.90),(.65,.82),(.50,.75),(.35,.68)]:
 U=T.copy();Q=R.copy()
 Q[:,body]=(Rotation.from_quat(np.broadcast_to(base[body],(n,len(body),4)).reshape(-1,4))*Rotation.from_rotvec((D*torso).reshape(-1,3))).as_quat().reshape(n,len(body),4)
 # retain original phase, soften vertical root oscillation, preserve horizontal root.
 U[:,0,1]=U[:,0,1].mean()+torso*(U[:,0,1]-U[:,0,1].mean())
 for side in ['L','R']:
  prev=None;hp=None
  for i in range(n):
   z=r.fk(U[i],Q[i]);fore=r.names['ForeToe.'+side];hind=r.names['HindToe.'+side]
   goal=IM[0,fore,:3,3]+feet*(M[i,fore,:3,3]-IM[0,fore,:3,3])
   prev,err,_=fit(r,U[i],Q[i],z,Q[i].copy(),side,prev,goalShift=goal-z[fore,:3,3],elbowMax=51,wristMax=21)
   z=r.fk(U[i],Q[i]);goal=IM[0,hind,:3,3]+feet*(M[i,hind,:3,3]-IM[0,hind,:3,3])
   hp,err=hindfit(r,U[i],Q[i],z,side,hp,goalShift=goal-z[hind,:3,3],stifleMax=86,hockMax=76)
 U[-1]=U[0];Q[-1]=Q[0];Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geos);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='wrap'),.9,mode='wrap'));U[:,0,1]+=lift;U[-1]=U[0]
 b=copy.deepcopy(g.j['animations'][0]);b['name']=f'run_balanced_{int(torso*100)}';b['extras']={'lcExperiment':{'method':'hyena own movement phase, reduce excessive body excursions before contact constraints','torsoAmplitude':torso,'footAmplitude':feet,'researchOnly':True}}
 for j in range(38):write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
 write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b)
 result=measure(r,a,t,U,Q,S,p,geos,ib,ids);print(b['name'],[(v['primaryPass'],round(v['p01'],3),round(v['p99'],3),{k:np.round(x,3).tolist() for k,x in v['regional'].items()}) for v in result['geometry']],flush=True);meta.append(dict(name=b['name'],torso=torso,feet=feet,rootLift=float(lift.max()),metrics=result))
g.save('actual-pet-studies/Hohotala-Balanced-Uncompacted.glb');Path('hyena-run-balance-metrics.json').write_text(json.dumps(meta,indent=2))
