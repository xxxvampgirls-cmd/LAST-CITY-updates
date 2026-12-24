"""Targeted second candidate for residual foreleg compression in jumping.
Keep original toe trajectories, use lower elbow/carpus limits to trade motion
and skin volume rather than hiding a deformation."""
from foreleg_constraint import *
r=Rig('Volchok-Foreleg-Separation-Lab.glb');original=Rig('Volchok-Husky-Final-Arc-Lab.glb');g=GLB('Volchok-Foreleg-Separation-Lab.glb');g.j['animations']=[];profile=json.loads(Path('anatomy_profile_volchok.json').read_text());ids,ib,geo=setup(r,profile);meta=[]
for name,source in [('jump_husky_adaptive_foreleg_clear','jump_husky_adaptive'),('land_husky_source_arc_foreleg_safe','land_husky_source_arc')]:
 d=dur(r.g,next(a for a in r.j['animations'] if a['name']==name));n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample(name,n);_,_,_,_,_,OM=original.sample(source,n);Q=R.copy();U=T.copy();errs=[]
 for side in ['L','R']:
  prev=None
  for i,sec in enumerate(t):
   # stronger cap only at marked high-compression mid-action, smooth bounds.
   center=.415 if 'jump_' in name else .407
   w=np.exp(-.5*((sec-center)/.09)**2)
   shift=.027*np.exp(-.5*((sec-.322)/.027)**2) if 'jump_'in name and side=='L' else 0
   prev,err,ye=fit(r,U[i],Q[i],OM[i],R[i],side,prev,[0,0,shift],elbowMax=80-18*w,wristMax=34-10*w);errs.append(err)
 Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.9,mode='nearest'));U[:,0,1]+=lift
 b=copy.deepcopy(a);b['name']=name+'_soft';b['extras']['lcExperiment']['softness']='regional compression screen, smooth temporary elbow cap near worst time 62deg and wrist cap 24deg'
 for s in ['L','R']:
  for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']:
   j=r.names[k+'.'+s];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
 write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b);meta.append(dict(clip=b['name'],rmsToeErrorHeight=float(np.sqrt(np.mean(np.square(errs)))/profile['height']),rootLiftMax=float(lift.max())));print(meta[-1],flush=True)
g.save('Volchok-Foreleg-Soft-Uncompacted.glb');Path('foreleg-softness-metrics.json').write_text(json.dumps(meta,indent=2))
