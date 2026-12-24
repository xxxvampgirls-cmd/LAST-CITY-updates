"""One targeted correction for the gallop's remaining p01 0.596 front region."""
from foreleg_constraint import *
r=Rig('Volchok-Foreleg-Separation-Lab.glb');original=Rig('Volchok-Husky-Final-Arc-Lab.glb');g=GLB('Volchok-Foreleg-Separation-Lab.glb');g.j['animations']=[];profile=json.loads(Path('anatomy_profile_volchok.json').read_text());ids,ib,geo=setup(r,profile)
name='run_husky_adaptive_foreleg_safe';d=dur(r.g,next(a for a in r.j['animations'] if a['name']==name));n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample(name,n);_,_,_,_,_,OM=original.sample('run_husky_adaptive',n);Q=R.copy();U=T.copy();errs=[]
for side in ['L','R']:
 prev=None
 for i,sec in enumerate(t):
  w=np.exp(-.5*((sec-.435)/.055)**2)*smooth(sec/.045)*smooth((d-sec)/.045)
  if w<.002:continue
  prev,err,ye=fit(r,U[i],Q[i],OM[i],R[i],side,prev,elbowMax=80-14*w,wristMax=34-8*w);errs.append(err)
Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='wrap'),.9,mode='wrap'));U[:,0,1]+=lift;U[-1]=U[0];Q[-1]=Q[0]
b=copy.deepcopy(a);b['name']=name+'_soft';b['extras']['lcExperiment']['softness']='gallop p01 0.596 local warning, targeted softened foreleg at .435sec'
for s in ['L','R']:
 for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']:
  j=r.names[k+'.'+s];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b);g.save('Volchok-Foreleg-Run-Soft-Uncompacted.glb');Path('foreleg-run-soft-metrics.json').write_text(json.dumps(dict(clip=b['name'],rmsToeErrorHeight=float(np.sqrt(np.mean(np.square(errs)))/profile['height']),rootLiftMax=float(lift.max())),indent=2))
