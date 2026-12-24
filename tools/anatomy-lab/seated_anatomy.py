"""Deep sitting lab experiment with distinct seated hind-leg limits.
Use CC0 fox sit candidate's original endpoint targets; no copy of movie animation.
Preserve original geometry, facial channels and closed mouth."""
from hindleg_constraint import hindfit
from foreleg_constraint import fit,floor_skin
from donor_motion import *
from husky_adaptive import setup,morphs
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
r=Rig('Volchok-Behavior-Final-Lab.glb');g=GLB('Volchok-Behavior-Final-Lab.glb');g.j['animations']=[];profile=json.loads(Path('anatomy_profile_volchok.json').read_text());ids,ib,geo=setup(r,profile);meta=[]
for name,limit in [('sit_cc0',116),('sit_cc0_safe',110)]:
 d=dur(r.g,next(a for a in r.j['animations'] if a['name']==name));n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample(name,n);Q=R.copy();U=T.copy();errs=[]
 for side in ['L','R']:
  prevF=prevH=None
  for i,sec in enumerate(t):
   # Near the seated phase, let rear toes move modestly outward and forward.
   envelope=smooth(sec/.65)*smooth((d-sec)/.65);delta=[(.035 if side=='L' else -.035)*envelope,0.,.025*envelope]
   prevF,err,yerr=fit(r,U[i],Q[i],M[i],R[i],side,prevF,elbowMax=72,wristMax=28);prevH,e=hindfit(r,U[i],Q[i],M[i],side,prevH,delta,stifleMax=limit,hockMax=92);errs.append(e)
 Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.9,mode='nearest'));U[:,0,1]+=lift
 b=copy.deepcopy(a);b['name']=name+'_seated_anatomy';b['extras']={'lcExperiment':{'source':name,'method':'four-link foreleg and deep seated three-link hindleg constraints, small feet separation, same face and geometry','researchOnly':True}}
 for side in ['L','R']:
  for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe','Femur','Tibia','Metatarsus','HindToe']:
   j=r.names[k+'.'+side];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
 write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b);meta.append(dict(clip=b['name'],goalRmsHeight=float(np.sqrt(np.mean(np.square(errs)))/profile['height']),rootLiftMax=float(lift.max()),minPelvisY=float(U[:,0,1].min())));print(meta[-1],flush=True)
g.save('Volchok-Seated-Anatomy-Uncompacted.glb');Path('seated-anatomy-metrics.json').write_text(json.dumps(meta,indent=2))
