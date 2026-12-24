"""Keep every other cyclic shape key; preserve all eight original face shapes."""
from hyena_transfer import *
source='actual-pet-studies/Hohotala-Gait-12-Lab.glb';r=Rig(source);g=GLB(source);keep=list(range(8))+list(range(8,20,2))+list(range(20,32,2))
for m in g.j['meshes']:
 prim=m['primitives'][0];prim['targets']=[prim['targets'][i] for i in keep];m['weights']=[m['weights'][i] for i in keep];m['extras']['targetNames']=[m['extras']['targetNames'][i] for i in keep]
for a in g.j['animations']:
 for c in a['channels']:
  if c['target']['path']!='weights':continue
  sm=a['samplers'][c['sampler']];t=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(t),-1);vs=v[:,keep].copy();vs[:,8:]=0
  if a['name'].endswith('_v15'):
   offset=8 if a['name'].startswith('walk') else 14;knots=np.linspace(0,1,7);basis=np.r_[np.eye(6),np.eye(6)[:1]]
   for k in range(6):vs[:,offset+k]=np.interp(t/t[-1],knots,basis[:,k])
  c['sampler']=len(a['samplers']);a['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(vs.ravel(),'SCALAR'),interpolation='LINEAR'))
g.save('actual-pet-studies/Hohotala-Gait-6-Uncompacted.glb')
