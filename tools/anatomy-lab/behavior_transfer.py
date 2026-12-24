"""Private experiment: transfer genuine CC0 quadruped behaviors into the
original Volchok rig by 3D world-relative rotations and target-limb IK.
No copying movie assets, no changes to the game or mesh, no jaw channel."""
from donor_motion import *
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
def norm(v):
 return v/max(np.linalg.norm(v),1e-12)
def swing(a,b):
 a,b=norm(a),norm(b);cross=np.cross(a,b);mag=np.linalg.norm(cross);d=np.clip(a@b,-1,1)
 if mag<1e-8:
  if d>0:return np.eye(3)
  ax=norm(np.cross(a,np.eye(3)[np.argmin(abs(a))]));return Rotation.from_rotvec(np.pi*ax).as_matrix()
 return Rotation.from_rotvec(cross/mag*np.arctan2(mag,d)).as_matrix()
def cap_rot(R,amp,limit):
 v=Rotation.from_matrix(R).as_rotvec();return Rotation.from_rotvec(v*min(amp,np.radians(limit)/max(np.linalg.norm(v),1e-9))).as_matrix()
def world_set(rig,t,r,name,W):
 i=rig.names[name];M=rig.fk(t,r);p=rig.par.get(i);r[i]=Rotation.from_matrix(M[p,:3,:3].T@W if p is not None else W).as_quat()
def delta(rig,M,name):
 i=rig.names[name];return Rotation.from_matrix(M[i,:3,:3]@np.linalg.inv(rig.rest[i,:3,:3])).as_matrix()
def world_fit(src,trg,A,t,r,tn,sn,w,limit):
 i=trg.names[tn];W=cap_rot(delta(src,A,sn),w,limit)@trg.rest[i,:3,:3];world_set(trg,t,r,tn,W)
def ik_leg(src,trg,A,t,r,side,front,w,xzscale):
 ss=side.lower()
 if front:chain=[f'{x}.{side}' for x in ['Humerus','Forearm','Metacarpus','ForeToe']];source=[f'front_leg_{x}_{ss}' for x in ['upper','lower','ankle','tip']];foot=f'front_leg_foot_{ss}'
 else:chain=[f'{x}.{side}' for x in ['Femur','Tibia','Metatarsus','HindToe']];source=[f'back_leg_{x}_{ss}' for x in ['upper','lower','ankle','tip']];foot=f'back_leg_foot_{ss}'
 i,j,k,l=chain;orig=np.array([trg.pos(trg.rest,x) for x in chain]);sp=np.array([src.pos(A,x) for x in source]);sr=np.array([src.pos(src.rest,x) for x in source]);L=np.linalg.norm(np.diff(orig,axis=0),axis=1);ls=sum(np.linalg.norm(np.diff(sr,axis=0),axis=1));scale=L.sum()/ls
 # Foot target is expressed in the fixed ground/world coordinate system, rather than the moving shoulder.
 toe=orig[-1]+w*(sp[-1]-sr[-1])*np.array([.90,scale,xzscale])
 foot_rot=cap_rot(delta(src,A,foot),w,52)
 distal=foot_rot@(orig[3]-orig[2]);ankle=toe-distal;M=trg.fk(t,r);root=trg.pos(M,i);v=ankle-root;d=np.clip(np.linalg.norm(v),abs(L[0]-L[1])+.018,L[0]+L[1]-.010);u=norm(v);ankle=root+u*d
 # Source joint plane and rest joint plane are blended in world space, anatomically preserving bend.
 basepole=orig[1]-orig[0];basepole-=u*(u@basepole);spole=sp[1]-sp[0];spole-=u*(u@spole)
 pole=norm((1-w)*norm(basepole)+w*norm(spole))
 if np.linalg.norm(pole)<.1:pole=norm(basepole)
 if np.linalg.norm(pole)<.1:pole=norm(np.cross(u,[1,0,0]))
 q=(L[0]**2-L[1]**2+d*d)/(2*d);elbow=root+q*u+np.sqrt(max(0.,L[0]**2-q*q))*pole
 for name,x,y,dr in [(i,orig[1]-orig[0],elbow-root,source[0]),(j,orig[2]-orig[1],ankle-elbow,source[1])]:
  rest=trg.rest[trg.names[name],:3,:3];desired=cap_rot(delta(src,A,dr),w,85)@rest;pred=desired@rest.T@x;world_set(trg,t,r,name,swing(pred,y)@desired)
 world_set(trg,t,r,k,foot_rot@trg.rest[trg.names[k],:3,:3]);world_set(trg,t,r,l,cap_rot(delta(src,A,source[-1]),w,48)@trg.rest[trg.names[l],:3,:3])
 return float(np.linalg.norm(trg.pos(trg.fk(t,r),l)-toe))
def get_geo(rig):
 p=[]
 for mesh in rig.j['meshes']:
  x=mesh['primitives'][0];a=x['attributes'];P=rig.g.a(a['POSITION']);J=rig.g.a(a['JOINTS_0']).astype(int);W=rig.g.a(a['WEIGHTS_0']);F=rig.g.a(x['indices']).reshape(-1,3).astype(int);E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1),axis=0);L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=-1);keep=L>.02889
  p.append((np.c_[P,np.ones(len(P))],J,W,E[keep],L[keep]))
 return p
def clearance(rig,T,R,geo):
 ids=rig.j['skins'][0]['joints'];ib=rig.g.a(rig.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);M=np.stack([rig.fk(t,r)[ids] for t,r in zip(T,R)])@ib
 floor=np.full(len(T),np.inf)
 for P,J,W,E,L in geo:
  for i in range(0,len(T),16):
   e=min(i+16,len(T));z=sum(np.einsum('tvij,vj->tvi',M[i:e,J[:,k],:3,:],P)*W[None,:,k,None] for k in range(4));floor[i:e]=np.minimum(floor[i:e],z[:,:,1].min(1))
 return floor
def make_motion(src,trg,g,name,clip,amp,approach,leave):
 source_duration=dur(src.g,next(a for a in src.j['animations'] if a['name']==clip));n=round(source_duration*45)+1;_,st,ST,SR,SS,_=src.sample(clip,n)
 # Use complete donor motion; add approach and return for noncyclic acting.
 ts=np.linspace(0,st[-1]+approach+leave,max(3,round((st[-1]+approach+leave)*45)+1));phase=np.clip(ts-approach,0,st[-1])
 envelope=(smooth(ts/max(.001,approach)) if approach else np.ones(len(ts)))*(smooth((ts[-1]-ts)/max(.001,leave)) if leave else np.ones(len(ts)))
 # Each frame source is sampled directly through interpolated source tracks, not interpolated matrices.
 # Resample clip on exact uniform donor phase then interpolate nearest matrices via position/rotation.
 donorT=[];donorR=[];donorS=[]
 for k in range(len(src.nodes)):
  donorT.append(np.stack([np.interp(phase,st,ST[:,k,u]) for u in range(3)],1));donorR.append(Slerp(st,Rotation.from_quat(SR[:,k]))(phase).as_quat());donorS.append(np.stack([np.interp(phase,st,SS[:,k,u]) for u in range(3)],1))
 donorM=np.stack([src.fk(t,r,s) for t,r,s in zip(np.stack(donorT,1),np.stack(donorR,1),np.stack(donorS,1))])
 T=np.tile(trg.t,(len(ts),1,1));Q=np.tile(trg.r,(len(ts),1,1));errs=[]
 hipratio=trg.rest[trg.names['Pelvis'],1,3]/src.rest[src.names['hips'],1,3];xzscale=.72
 body=[('Pelvis','hips',40),('Lumbar','spine_1',45),('Thorax','spine_2',48),('Chest','spine_3',52),('NeckBase','spine_4',55),('NeckUpper','spine_5',58),('Head','head',65)]
 tailmap=[('Tail1','tail_1'),('Tail2','tail_2'),('Tail3','tail_2'),('Tail4','tail_3'),('Tail5','tail_4'),('Tail6','tail_4')]
 for f in range(len(ts)):
  A=donorM[f];t=T[f];r=Q[f];w=float(amp*envelope[f]);d=src.pos(A,'hips')-src.pos(src.rest,'hips');t[0]+=w*d*np.array([.80,hipratio,xzscale])
  for a,b,L in body:world_fit(src,trg,A,t,r,a,b,w,L)
  for side in ['L','R']:
   world_fit(src,trg,A,t,r,'Scapula.'+side,'front_leg_shoulder_'+side.lower(),w,44)
   for k0,k1 in [('Ear1','ear_1'),('Ear2','ear_2'),('Ear3','ear_2')]:world_fit(src,trg,A,t,r,k0+'.'+side,k1+'_'+side.lower(),w,45)
   errs.append(ik_leg(src,trg,A,t,r,side,True,w,xzscale));errs.append(ik_leg(src,trg,A,t,r,side,False,w,xzscale))
  for a,b in tailmap:world_fit(src,trg,A,t,r,a,b,w,60)
 # lift only as required by actual geometry. Preserve root size and all skeletal lengths.
 floor=clearance(trg,T,Q,get_geo(trg));need=np.maximum(0,.002-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,5,mode='nearest'),1.,mode='nearest'));T[:,0,1]+=lift
 # Preserve target eyes/brows by repeating the target's own closed-mouth idle morphs.
 idle=next(a for a in trg.j['animations'] if a['name']=='idle');b={'name':name,'samplers':[],'channels':[],'extras':{'lcExperiment':{'sourceClip':clip,'sourceSha256':src.g.sha256,'strength':amp,'method':'3D endpoint IK, closed mouth, ground clearance','researchOnly':True}}}
 for i in range(38):write_channel(g,b,i,'rotation',ts,sign_continuity(Q[:,i]))
 write_channel(g,b,0,'translation',ts,T[:,0])
 for c in idle['channels']:
  if c['target']['path']!='weights':continue
  sm=idle['samplers'][c['sampler']];x=trg.g.a(sm['input']).ravel();v=trg.g.a(sm['output']).reshape(len(x),-1);tt=np.mod(ts,x[-1]);vv=np.stack([np.interp(tt,x,v[:,i]) for i in range(v.shape[1])],1);b['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(vv.ravel(),'SCALAR'),interpolation='LINEAR'));b['channels'].append(dict(sampler=len(b['samplers'])-1,target=c['target']))
 g.j['animations'].append(b);print(name,'duration',ts[-1],'lift',lift.max(),'endpoint rms',np.sqrt(np.mean(np.square(errs))),flush=True)
 return {'clip':name,'donor':clip,'duration':float(ts[-1]),'amp':amp,'groundCorrectionMax':float(lift.max()),'endpointRmsHeight':float(np.sqrt(np.mean(np.square(errs)))/2.8893669),'sourceSha256':src.g.sha256,'approach':approach,'leave':leave}
if __name__=='__main__':
 src=Rig('open-rig-library/fox-reference.glb');trg=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Anatomy-v4-Review.glb');g.j['animations']=[];meta=[]
 for name,clip,amp,a,b in [('play_bow_cc0','Play Bow',.72,.22,.40),('sit_cc0','Sit',.72,.65,.65),('sneak_cc0','Sneak',.56,0,0),('shake_off_cc0','Shake_Off',.63,.20,.20),('scratch_ear_cc0','Scratch_Ear',.53,.7,.7),('sniff_low_cc0','Fetch',.61,.35,.35)]:
  meta.append(make_motion(src,trg,g,name,clip,amp,a,b))
 g.save('Volchok-Behavior-Lab-Uncompacted.glb');Path('behavior-fit-metrics.json').write_text(json.dumps(meta,indent=2))
