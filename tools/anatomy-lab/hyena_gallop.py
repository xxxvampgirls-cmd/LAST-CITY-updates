"""Authored in-place asymmetric gait experiment. Actual hyena limbs, independent
phase schedule and measured skinned pad tracking. Not live-animal mocap.
Two alternatives informed by Tanase et al. J Biomech 2015 and Bertram & Gutmann
2009 (different contact orders, no claim species-specific data)."""
from hyena_transfer import *
from dq_skin_study import linear
from species_study import geometries
from behavior_transfer import world_set
from scipy.ndimage import gaussian_filter1d,maximum_filter1d

# mask/foot order: RH, RF, LH, LF (+X is left); phase zero = right hind landing.
ORDERS=[('transverse',[0,.34,.14,.47]),('rotary',[0,.47,.14,.34])]
def swing_profile(t,start,duty,stride,height):
 z=(t-start)%1.
 if z<duty:return stride*(.5-z/duty),0.
 u=(z-duty)/(1-duty)
 return stride*(-.5+smooth(u)),height*np.sin(np.pi*u)**1.25

def pads(r,geo,ids,ib,M):
 A=M[ids]@ib;allp=[]
 for mi,P,J,W,D,E,L,masks in geo:
  cur=[]
  for m in masks:
   pos=linear(A,P[m],J[m],W[m]);c=pos.mean(0);c[1]=pos[:,1].min();cur.append(c)
  allp.append(cur)
 a=np.array(allp)
 return np.stack([a[:,:,0].mean(0),a[:,:,1].min(0),a[:,:,2].mean(0)],1)

def authored():
 r=Rig(SOURCE);p=profile(r);H=p['height'];ids,ib,geo=setup(r,p);g=GLB(SOURCE);g.j['animations']=[]
 idle,_,IT,IR,IS,IM=r.sample('idle',2);a0=next(a for a in r.j['animations'] if a['name']=='run');duration=dur(r.g,a0)
 n=int(np.ceil(duration*120))+1;a,t,T,R,S,M=r.sample('run',n);f=np.linspace(0,1,n);base=pads(r,geo,ids,ib,IM[0]);body=[1,2,3,4,5,6];DR=(Rotation.from_quat(np.broadcast_to(IR[0,body],(n,len(body),4)).reshape(-1,4)).inv()*Rotation.from_quat(R[:,body].reshape(-1,4))).as_rotvec().reshape(n,len(body),3);rows=[]
 for mode,starts in ORDERS:
  # Keep the original asymmetric proportions and gentle torso motion; no scaling.
  U=T.copy();Q=R.copy();Q[:,body]=(Rotation.from_quat(np.broadcast_to(IR[0,body],(n,len(body),4)).reshape(-1,4))*Rotation.from_rotvec((DR*.50).reshape(-1,3))).as_quat().reshape(n,len(body),4)
  U[:,0,1]=IT[0,0,1]-.07+.018*np.cos(4*np.pi*f)
  # Real fore/hind stride form, constant intended stance velocity. The body
  # rises only for the free-flight interval by a small ballistic-shaped arc.
  duty=.31;last=max(starts)+duty;air=smooth(np.clip((f-last)/(.5*(1-last)),0,1))*smooth(np.clip((1-f)/(.5*(1-last)),0,1));U[:,0,1]+=.105*air
  target=np.tile(base,(n,1,1));target[:,:,1]=.009
  stride=.44
  for k,start in enumerate(starts):
   for i,phase in enumerate(f):
    dz,gap=swing_profile(phase,start,duty,stride,.40 if k%2 else .37)
    target[i,k,2]+=dz;target[i,k,1]+=gap
  # The pose fitter operates on current matrices and actual skinned pad goals.
  for i in range(n):
   for _ in range(6):
    pos=pads(r,geo,ids,ib,r.fk(U[i],Q[i]));error=target[i]-pos
    if np.max(np.abs(error))<.010:break
    for k,(side,front) in enumerate([('R',False),('R',True),('L',False),('L',True)]):
     z=r.fk(U[i],Q[i]);shift=np.clip(error[k]*.92,-.20,.20)
     if front:fit(r,U[i],Q[i],z,Q[i].copy(),side,None,goalShift=shift,elbowMax=72,wristMax=30)
     else:hindfit(r,U[i],Q[i],z,side,None,goalShift=shift,stifleMax=100,hockMax=82)
  U[-1]=U[0];Q[-1]=Q[0]
  # Correct isolated floor dips; never lift the whole cycle to fake flight.
  Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.005-floor);lf=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='wrap'),.75,mode='wrap'));U[:,0,1]+=lf;U[-1]=U[0]
  b=copy.deepcopy(a);b['name']='gallop_'+mode+'_authored';b['extras']={'lcExperiment':{'method':'hyena-specific grounded trajectory; asymmetric stance schedule, in-place, cyclic authored test, no mocap','stanceStart':starts,'stanceDuty':duty,'nominalStride':stride,'researchOnly':True}}
  for j in range(38):write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
  write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b)
  measured=np.stack([pads(r,geo,ids,ib,r.fk(u,q)) for u,q in zip(U,Q)]);met=measure(r,a,t,U,Q,S,p,geo,ib,ids)
  row=dict(clip=b['name'],phase=f.tolist(),duration=duration,stanceStarts=starts,stanceDuty=duty,padTargets=target.tolist(),padPositions=measured.tolist(),maxFloorLift=float(lf.max()),positionRMSError=float(np.sqrt(np.mean((target-measured)**2))),actualAirFraction=float((measured[:,:,1].min(1)>.025*H).mean()),metrics=met);rows.append(row)
  print(b['name'],'air',row['actualAirFraction'],'pose error',row['positionRMSError'],'floor lift',row['maxFloorLift'],'skin',[(v['primaryPass'],round(v['p01'],3),round(v['p99'],3),v['overlap']) for v in met['geometry']],flush=True)
 g.save('actual-pet-studies/Hohotala-Gallop-Uncompacted.glb');Path('hyena-gallop-fit.json').write_text(json.dumps(rows,indent=2))
if __name__=='__main__':authored()
