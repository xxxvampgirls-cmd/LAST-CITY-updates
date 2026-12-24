"""Try halving stored corrective keys with no source shape recomputation.
Retain the 8 original facial shapes and original mesh arrays."""
from hyena_transfer import *
import sys
source='actual-pet-studies/Hohotala-Volume-Lab.glb';r=Rig(source);g=GLB(source);mode=sys.argv[1] if len(sys.argv)>1 else 'half'
groups={'run':(0,8,True),'jump':(8,9,False),'land':(17,9,False)}
choices={k:list(range(0,n,2)) if (mode=='half' or k!='run') else list(range(n)) for k,(s,n,c) in groups.items()}
keep=list(range(8))+[8+s+i for k,(s,n,c) in groups.items() for i in choices[k]]
for mesh in g.j['meshes']:
 prim=mesh['primitives'][0];prim['targets']=[prim['targets'][i] for i in keep];mesh['weights']=[mesh['weights'][i] for i in keep];mesh['extras']['targetNames']=[mesh['extras']['targetNames'][i] for i in keep]
for a in g.j['animations']:
 for c in a['channels']:
  if c['target']['path']!='weights':continue
  sm=a['samplers'][c['sampler']];t=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(t),-1);vs=v[:,keep].copy();vs[:,8:]=0
  name=next((k for k in groups if a['name']==k+'_lab_volume'),None)
  if name:
   start,n,cyc=groups[name];ix=choices[name];knots=np.array(ix)/(n if cyc else n-1);basis=np.eye(len(ix))
   if cyc:knots=np.r_[knots,1.];basis=np.r_[basis,basis[:1]]
   for j,i in enumerate(ix):
    pos=keep.index(8+start+i);vs[:,pos]=np.interp(t/t[-1],knots,basis[:,j])
  c['sampler']=len(a['samplers']);a['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(vs.ravel(),'SCALAR'),interpolation='LINEAR'))
g.save('actual-pet-studies/Hohotala-Reduced-'+mode+'-Uncompacted.glb')
print(mode,'correctives',len(keep)-8)
