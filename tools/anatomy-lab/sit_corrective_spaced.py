"""Bake a supported, genuinely seated pose plus smooth approach/rise, using
five localized pose-space shape corrections on our original LBS mesh.
No game changes, no run-time DQS shader; optional morphs only on lab duplicate."""
from pose_volume_corrective import relax,local_delta
from sit_support_solver import setup,solve,contact
from dq_skin_study import linear
from foreleg_constraint import fit,floor_skin
from hindleg_constraint import hindfit
from donor_motion import *
from husky_adaptive import setup as audit_setup,morphs
from scipy.ndimage import gaussian_filter1d,maximum_filter1d
r=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Anatomy-v4-Review.glb');g.j['animations']=[];p=json.loads(Path('anatomy_profile_volchok.json').read_text());H=p['height'];supports,legs=setup(r);ids,ib,oldgeo=audit_setup(r,p);idle,it,IT,IR,IS,IM=r.sample('idle',2);U,Q,rows,low=solve(r,.60,36,.43,-.16,supports,legs)
# Separate visible fore and hind paws without changing the seated pelvis height.
for side in ['L','R']:
 m=r.fk(U,Q);fit(r,U,Q,m,Q.copy(),side,None,[0,0,.31],elbowMax=72,wristMax=28)
 m=r.fk(U,Q);hindfit(r,U,Q,m,side,None,[.32 if side=='L' else -.32,0,0],stifleMax=132,hockMax=98,lateralDev=.32)
for _ in range(12):
 low,_=contact(r,U,Q,supports)
 for k,(side,front) in enumerate(legs):
  m=r.fk(U,Q);dy=float(np.clip(.004-low[k],-.12,.12))*.9
  if front:fit(r,U,Q,m,Q.copy(),side,None,[0,dy,0],elbowMax=72,wristMax=28)
  else:hindfit(r,U,Q,m,side,None,[0,dy,0],stifleMax=132,hockMax=98,lateralDev=.32)
baseT=IT[0];baseR=IR[0];D=(Rotation.from_quat(baseR).inv()*Rotation.from_quat(Q)).as_rotvec();alpha=np.linspace(0,1,21);TT=[];RR=[]
for k,w in enumerate(alpha):
 t=baseT+w*(U-baseT);q=(Rotation.from_quat(baseR)*Rotation.from_rotvec(D*w)).as_quat()
 if 0<k<len(alpha)-1:
  for _ in range(6):
   low,floor=contact(r,t,q,supports)
   if np.max(abs(low-.004))<.005:break
   for j,(side,front) in enumerate(legs):
    m=r.fk(t,q);dy=float(np.clip(.004-low[j],-.08,.08))*.9
    if front:fit(r,t,q,m,q.copy(),side,None,[0,dy,0],elbowMax=72,wristMax=28)
    else:hindfit(r,t,q,m,side,None,[0,dy,0],stifleMax=132,hockMax=98,lateralDev=.32)
  if k%4==0:print('approach key',k,'actual pad min',np.round(contact(r,t,q,supports)[0],3),flush=True)
 TT.append(t);RR.append(q)
TT=np.array(TT);RR=np.array(RR);keys=[.2,.4,.6,.8,1.];newgeo=[]
for mi,(geo,_,E,L,reg,rump) in enumerate(supports):
 P=geo['X'][:,:3];J=geo['J'];W=geo['W'];m=g.j['meshes'][mi];prim=m['primitives'][0];allD=[r.g.a(z['POSITION']) for z in prim['targets']]
 for k,w in enumerate(keys):
  i=int(round(w*20));M=r.fk(TT[i],RR[i])[ids]@ib;pos=linear(M,P,J,W);v,mob=relax(P,geo['F'],pos,J,W,r,geo,H);delta=local_delta(M,P,J,W,v-pos,H)*.90
  # position-only shape corrections; preserve rest positions, normals, UV and weights.
  accessor=g.add(delta,'VEC3');g.j['accessors'][accessor]['min']=delta.min(0).astype(float).tolist();g.j['accessors'][accessor]['max']=delta.max(0).astype(float).tolist();prim['targets'].append({'POSITION':accessor});m['weights'].append(0.);m['extras']['targetNames'].append('SitVolume_'+str(int(w*100)));allD.append(delta)
  print(m['name'],'shape',k,'max local shift',float(np.linalg.norm(delta,axis=1).max()),flush=True)
 old=oldgeo[mi];newgeo.append((old[0],old[1],old[2],old[3],np.array(allD),old[5],old[6],old[7]))
# 0.75 sit, 1.30 hold, 0.75 rise, exact source idle pose both ends.
ts=np.linspace(0,2.8,int(np.ceil(2.8*60))+1);a=smooth(ts/.75)*smooth((2.8-ts)/.75);T=np.stack([np.stack([np.interp(a,alpha,TT[:,j,k]) for k in range(3)],1) for j in range(len(r.nodes))],1);R=np.stack([Slerp(alpha,Rotation.from_quat(RR[:,j]))(a).as_quat() for j in range(len(r.nodes))],1);S=np.tile(IS[0],(len(ts),1,1))
# Piecewise-linear blend weights between successive pose-space shape keys.
basis=np.r_[0.,keys];Wc=np.stack([np.interp(a,basis,np.eye(len(basis))[k]) for k in range(1,len(basis))],1)
b={'name':'sit_supported_volume_spaced','samplers':[],'channels':[],'extras':{'lcExperiment':{'method':'supported true sitting pose, articulated pad feedback, 5 localized pose-space skin volume correctives, no engine changes','researchOnly':True}}};Mw={}
for c in idle['channels']:
 if c['target']['path']!='weights':continue
 sm=idle['samplers'][c['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);tt=np.mod(ts,x[-1]);vv=np.stack([np.interp(tt,x,v[:,i]) for i in range(v.shape[1])],1);vv[:,4]=0.;vv[:,7]=0.;vv=np.c_[vv,Wc]
 Mw[r.nodes[c['target']['node']]['mesh']]=vv;b['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(vv.ravel(),'SCALAR'),interpolation='LINEAR'));b['channels'].append(dict(sampler=len(b['samplers'])-1,target=c['target']))
floor=floor_skin(r,T,R,S,Mw,ids,ib,newgeo);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.9,mode='nearest'));T[:,0,1]+=lift
for i in range(38):write_channel(g,b,i,'rotation',ts,sign_continuity(R[:,i]))
write_channel(g,b,0,'translation',ts,T[:,0]);g.j['animations'].append(b);g.save('Volchok-True-Sit-Spaced-Uncompacted.glb')
print('final max root clearance',lift.max(),'seat root',T[len(ts)//2,0,1],flush=True)
Path('sit-spaced-volume-metrics.json').write_text(json.dumps(dict(rootClearanceMax=float(lift.max()),rootSeatY=float(T[len(ts)//2,0,1]),seatPads=low.tolist(),staticRows=rows,correctives=len(keys)),indent=2))
