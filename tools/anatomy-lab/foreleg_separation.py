"""A tiny targeted front paw correction around the three overlapping LOD0 frames.
Preserve original source motion and the constrained elbow/carpus solution."""
from foreleg_constraint import *
r=Rig('Volchok-Foreleg-Safe-Lab.glb');old=Rig('Volchok-Husky-Final-Arc-Lab.glb');g=GLB('Volchok-Foreleg-Safe-Lab.glb');name='jump_husky_adaptive_foreleg_safe';a0=next(a for a in r.j['animations'] if a['name']==name);d=dur(r.g,a0);n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample(name,n);_,_,_,_,_,original=old.sample('jump_husky_adaptive',n)
Q=R.copy();U=T.copy();prev=None
# Only close-contact frames of the left forepaw; soften across 70 ms around them.
for i,sec in enumerate(t):
 shift=.027*np.exp(-.5*((sec-.322)/.027)**2)
 if shift<.0002:continue
 prev,err,yerr=fit(r,U[i],Q[i],original[i],R[i],'L',prev,[0.,0.,shift])
p=json.loads(Path('anatomy_profile_volchok.json').read_text());ids,ib,geo=setup(r,p);Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.9,mode='nearest'));U[:,0,1]+=lift
b=copy.deepcopy(a);b['name']='jump_husky_adaptive_foreleg_clear';b['extras']['lcExperiment']['separation']='tiny 0.027 Z forward envelope on left forepaw, centered .322s (prior contact frames 38–40)'
for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']:
 j=r.names[k+'.L'];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b);g.save('Volchok-Foreleg-Separation-Uncompacted.glb');g.j['animations']=[b];g.save('Volchok-Foreleg-Separation-Only.glb')
