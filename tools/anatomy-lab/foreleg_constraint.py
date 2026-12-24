"""Repair reverse bending and exaggerated wrist curl in lab-only canine poses.

Solve the four-link front chain in its anatomical bending plane, with signed
elbow and carpal limits, modest lateral displacement and source toe target.
Keep the original skin, proportions, bind and all rear/head animations."""
from donor_motion import *
from behavior_transfer import norm,swing,world_set
from husky_adaptive import setup,morphs
from scipy.ndimage import gaussian_filter1d,maximum_filter1d
from scipy.optimize import least_squares
import itertools
CLIPS=['walk_husky_adaptive','run_husky_adaptive','jump_husky_adaptive','land_husky_adaptive','land_husky_source_arc']
def directions(theta,phi):
 return np.c_[np.sin(phi),-np.cos(phi)*np.cos(theta),np.cos(phi)*np.sin(theta)]
def angles_from_points(P):
 d=np.diff(P,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];a=np.arctan2(d[:,2],-d[:,1]);return np.r_[a[0],wrap(np.diff(a))],np.arcsin(np.clip(d[:,0],-1,1))
def chain_info(p):
 pitch,lateral=angles_from_points(p);d=np.diff(p,axis=0);u=d/np.linalg.norm(d,axis=1)[:,None];return np.r_[pitch,lateral],np.degrees(pitch[1:]),np.degrees(np.arccos(np.clip((u[:-1]*u[1:]).sum(1),-1,1)))
def fit(r,t,rot,M0,orig,side,prev=None,goalShift=None,elbowMax=80.,wristMax=34.):
 chain=[f'{x}.{side}' for x in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']];ix=[r.names[x] for x in chain];P=r.rest[ix,:3,3];source=M0[ix,:3,3];goal=source[-1].copy();goal+=np.zeros(3) if goalShift is None else goalShift;start=source[0];L=np.linalg.norm(np.diff(P,axis=0),axis=1)
 origangles,_,_=chain_info(source);rest,_,_=chain_info(P)
 # Positive elbow fold is the same branch as the target's verified rest/previous
 # anatomical pose. Source could invert that branch; do not inherit this.
 # Carpus can bend softly but never reverse into an acute hook.
 lower=np.r_[np.radians([-58,-88,4,-6]),rest[4:]-.14]
 upper=np.r_[np.radians([52,5,elbowMax,wristMax]),rest[4:]+.14]
 prior=origangles.copy();prior[2]=abs(prior[2]);prior=np.clip(prior,lower+1e-6,upper-1e-6)
 # Keep previous frame as a gentle regularizer only; no cumulative drift of goals.
 def residual(q):
  U=directions(np.cumsum(q[:4]),q[4:]);pred=start+(L[:,None]*U).sum(0)
  # vertical contact is high priority; fit fore/aft and lateral positions as well.
  data=(pred-goal)*np.array([16.,26.,18.]);fidelity=(q-prior)*np.array([.36,.32,.31,.4,.65,.65,.65,.65]);temporal=(q-prev)*.12 if prev is not None else np.zeros(8)
  # Keep the intermediate silhouette close to the original unless that opposes legal bend.
  return np.r_[data,fidelity,temporal]
 q=least_squares(residual,prior if prev is None else np.clip(.75*prior+.25*prev,lower+1e-6,upper-1e-6),bounds=(lower,upper),max_nfev=28,ftol=3e-6,xtol=3e-6,gtol=3e-6).x
 U=directions(np.cumsum(q[:4]),q[4:]);d0=np.diff(P,axis=0)
 # Use minimum rotation from *anatomical bind* to each solved bone direction,
 # not a possibly wildly twisted donor quaternion. This also helps skin volume.
 for k,name in enumerate(chain[:-1]):
  W=swing(d0[k],U[k])@r.rest[ix[k],:3,:3];world_set(r,t,rot,name,W)
 end=r.fk(t,rot);Wp=end[ix[-2],:3,:3]@r.rest[ix[-2],:3,:3].T@r.rest[ix[-1],:3,:3];world_set(r,t,rot,chain[-1],Wp)
 P2=r.fk(t,rot)[ix,:3,3]
 return q,float(np.linalg.norm(P2[-1]-goal)),float(P2[-1,1]-goal[1])
def floor_skin(r,T,R,S,Mw,ids,ib,geo):
 M=np.stack([r.fk(t,q,s)[ids] for t,q,s in zip(T,R,S)])@ib;flo=np.full(len(T),np.inf)
 for mi,P,J,W,D,E,L,masks in geo:
  for p in range(0,len(T),12):
   e=min(len(T),p+12);h=np.broadcast_to(P,(e-p,*P.shape)).copy()
   if mi in Mw and len(D):h+=np.einsum('tm,mvc->tvc',Mw[mi][p:e],D)
   X=np.concatenate([h,np.ones((*h.shape[:2],1))],axis=-1);pos=sum(np.einsum('tvij,tvj->tvi',M[p:e,J[:,k],:3,:],X)*W[None,:,k,None] for k in range(4));flo[p:e]=np.minimum(flo[p:e],pos[:,:,1].min(1))
 return flo
def main():
 f='Volchok-Husky-Final-Arc-Lab.glb';r=Rig(f);g=GLB(f);g.j['animations']=[];profile=json.loads(Path('anatomy_profile_volchok.json').read_text());H=profile['height'];ids,ib,geo=setup(r,profile);meta=[]
 for name in CLIPS:
  dur0=dur(r.g,next(a for a in r.j['animations'] if a['name']==name));n=max(3,int(np.ceil(dur0*120))+1);a,ts,T,R,S,M=r.sample(name,n);Q=R.copy();U=T.copy();cyclic=name.startswith(('walk','run'));errors=[];v_errors=[]
  for side in ['L','R']:
   prev=None
   for i in range(n):
    prev,err,yerr=fit(r,U[i],Q[i],M[i],R[i],side,prev);errors.append(err);v_errors.append(yerr)
  if cyclic:Q[-1]=Q[0];U[-1]=U[0]
  # Do not change shoulder/ankle motion on any other joint or the original flight timing.
  Mw=morphs(r,a,ts);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);mode='wrap' if cyclic else 'nearest';lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode=mode),.9,mode=mode));U[:,0,1]+=lift
  if cyclic:U[-1]=U[0];Q[-1]=Q[0]
  b=copy.deepcopy(a);b['name']=name+'_foreleg_safe';b['extras']={'lcExperiment':{'source':name,'method':'four-link constrained IK, signed anatomical elbow fold, carpus limits, bind-minimal twist, ground screen','limitsDegrees':{'shoulder':[-88,5],'elbow':[4,80],'carpus':[-6,34]},'researchOnly':True}}
  for s in ['L','R']:
   for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']:j=r.names[k+'.'+s];write_channel(g,b,j,'rotation',ts,sign_continuity(Q[:,j]))
  write_channel(g,b,0,'translation',ts,U[:,0]);g.j['animations'].append(b)
  row=dict(clip=b['name'],source=name,endpointRmsHeight=float(np.sqrt(np.mean(np.square(errors)))/H),maxEndpointShiftHeight=float(np.max(errors)/H),rootLiftMax=float(lift.max()),meanVerticalError=float(np.mean(v_errors)));meta.append(row);print(row,flush=True)
 g.save('Volchok-Foreleg-Safe-Uncompacted.glb');Path('foreleg-fit-metrics.json').write_text(json.dumps(meta,indent=2))
if __name__=='__main__':main()
