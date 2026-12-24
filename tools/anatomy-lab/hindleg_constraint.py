"""Laboratory-only canine hindleg correction. Hind chain uses the opposite
stifle/hock bend direction to the already-corrected foreleg. Preserve both
front chains, face, head, tail, proportions and mesh. Goal: no inverted bend."""
from foreleg_constraint import directions,angles_from_points,chain_info,floor_skin
from donor_motion import *
from behavior_transfer import norm,swing,world_set
from husky_adaptive import setup,morphs
from scipy.ndimage import gaussian_filter1d,maximum_filter1d
from scipy.optimize import least_squares
CLIPS=['walk_husky_adaptive_foreleg_safe','run_husky_adaptive_foreleg_safe_soft','jump_husky_adaptive_foreleg_clear_soft','land_husky_source_arc_foreleg_safe_soft']
def hindfit(r,t,q,source,side,prev=None,goalShift=None,stifleMax=100.,hockMax=82., softer=0.,lateralDev=.14):
 chain=[f'{x}.{side}' for x in ['Femur','Tibia','Metatarsus','HindToe']];ix=[r.names[n] for n in chain];P=r.rest[ix,:3,3];A=source[ix,:3,3];start=r.fk(t,q)[ix[0],:3,3];goal=A[-1].copy();goal+=np.zeros(3) if goalShift is None else goalShift;L=np.linalg.norm(np.diff(P,axis=0),axis=1)
 prior,_,_=chain_info(A);rest,_,_=chain_info(P)
 # Stifle bends toward chest (negative in this rig's +Z projection);
 # hock folds in the opposite direction. These are soft engineer's limits,
 # not veterinary ranges, anchored in the target rig's authored rest/gaits.
 lower=np.r_[np.radians([-65.,-stifleMax,12.]),rest[3:]-lateralDev]
 upper=np.r_[np.radians([90.,-8.,hockMax]),rest[3:]+lateralDev]
 prior[1]=-abs(prior[1]);prior[2]=abs(prior[2]);prior=np.clip(prior,lower+1e-6,upper-1e-6)
 def loss(x):
  D=directions(np.cumsum(x[:3]),x[3:]);p=start+(L[:,None]*D).sum(0);data=(p-goal)*np.array([18.,28.,20.]);fit=(x-prior)*np.array([.33,.33,.38,.6,.6,.6]);temp=(x-prev)*.12 if prev is not None else np.zeros(6)
  return np.r_[data,fit,temp]
 x=least_squares(loss,prior if prev is None else np.clip(.75*prior+.25*prev,lower+1e-6,upper-1e-6),bounds=(lower,upper),max_nfev=30,ftol=3e-6,xtol=3e-6,gtol=3e-6).x
 D=directions(np.cumsum(x[:3]),x[3:]);d0=np.diff(P,axis=0)
 for k,n in enumerate(chain[:-1]):world_set(r,t,q,n,swing(d0[k],D[k])@r.rest[ix[k],:3,:3])
 M=r.fk(t,q);world_set(r,t,q,chain[-1],M[ix[-2],:3,:3]@r.rest[ix[-2],:3,:3].T@r.rest[ix[-1],:3,:3]);M=r.fk(t,q)
 return x,float(np.linalg.norm(M[ix[-1],:3,3]-goal))
if __name__=='__main__':
 r=Rig('Volchok-Foreleg-Final-Lab.glb');g=GLB('Volchok-Foreleg-Final-Lab.glb');g.j['animations']=[];profile=json.loads(Path('anatomy_profile_volchok.json').read_text());H=profile['height'];ids,ib,geo=setup(r,profile);meta=[]
 for name in CLIPS:
  dur0=dur(r.g,next(a for a in r.j['animations'] if a['name']==name));n=max(3,int(np.ceil(dur0*120))+1);a,t,T,R,S,M=r.sample(name,n);Q=R.copy();U=T.copy();cyclic=name.startswith(('walk','run'));errs=[]
  for side in ['L','R']:
   prev=None
   for i in range(n):prev,err=hindfit(r,U[i],Q[i],M[i],side,prev);errs.append(err)
  if cyclic:Q[-1]=Q[0];U[-1]=U[0]
  Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);mode='wrap' if cyclic else 'nearest';lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode=mode),.9,mode=mode));U[:,0,1]+=lift
  if cyclic:U[-1]=U[0];Q[-1]=Q[0]
  b=copy.deepcopy(a);b['name']=name+'_hind_safe';b['extras']={'lcExperiment':{'source':name,'method':'three-link 3D IK constrained negative stifle and positive hock, bind-relative minimal twist, floor screen','limitsDegrees':{'stifle':[-100,-8],'hock':[12,82]},'researchOnly':True}}
  for side in ['L','R']:
   for k in ['Femur','Tibia','Metatarsus','HindToe']:j=r.names[k+'.'+side];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
  write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b)
  row=dict(clip=b['name'],source=name,endpointRmsHeight=float(np.sqrt(np.mean(np.square(errs)))/H),maxEndpointShiftHeight=float(np.max(errs)/H),rootLiftMax=float(lift.max()));meta.append(row);print(row,flush=True)
 g.save('Volchok-Hindleg-Safe-Uncompacted.glb');Path('hindleg-fit-metrics.json').write_text(json.dumps(meta,indent=2))
