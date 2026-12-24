"""Bake periodic pose-space correction on the chosen contact cycles.
Only shape deltas are added, base rig/UV/textures/skin/face unchanged.
Two lab candidates plus originals. No GPU/device performance claim."""
from hyena_pose_volume import *
from hyena_gallop import pads
from hyena_contact_review import contacts
FILES={'walk':('actual-pet-studies/Hohotala-Contact-v3-Uncompacted.glb','walk_hyena_contact_v3'),'run':('actual-pet-studies/Hohotala-Contact-v4-Uncompacted.glb','run_hyena_contact_v4')}
def main():
 import sys
 nkeys=int(sys.argv[1]) if len(sys.argv)>1 else 12
 base=Rig(SOURCE);g=GLB(SOURCE);p=profile(base);H=p['height'];geos=geometries(base);g.j['animations']=[a for a in g.j['animations'] if a['name'] in FILES]
 variants={name:(Rig(file),clip) for name,(file,clip) in FILES.items()};dims=[];keys=np.linspace(0,1,nkeys+1)
 for mi,geo in enumerate(geos):
  P=geo['X'][:,:3];W=geo['W'];J=geo['J'];F=geo['F'];data=make_weld(P,F,W,J,base,geo,H);m=g.j['meshes'][mi];prim=m['primitives'][0]
  for name,(r,clip) in variants.items():
   a,t,T,R,S,M=r.sample(clip,nkeys+1);mat=M[:,geo['ids']]@geo['ib']
   for k in range(nkeys):
    pos=linear(mat[k],P,J,W);shift=relax_hyena(pos,data,H,iterations=64);D=local_delta(mat[k],P,J,W,shift,H)*.98;accessor=g.add(D,'VEC3');g.j['accessors'][accessor]['min']=D.min(0).astype(float).tolist();g.j['accessors'][accessor]['max']=D.max(0).astype(float).tolist()
    prim['targets'].append({'POSITION':accessor});m['weights'].append(0.);m['extras']['targetNames'].append('GaitVolume_'+name+'_'+str(k));dims.append(float(np.linalg.norm(D,axis=1).max()))
   print(mi,name,'shape delta max',max(dims[-nkeys:]),flush=True)
 # All source candidate weights need append zero corrections. Original animations
 # have no corrective channels active, each new clip uses periodic triangular basis.
 for name,(r,clip) in variants.items():
  orig=next(a for a in g.j['animations'] if a['name']==name);a0=next(a for a in r.j['animations'] if a['name']==clip);n=int(np.ceil(dur(r.g,a0)*120))+1;a,t,T,R,S,M=r.sample(clip,n);b=copy.deepcopy(orig);b['name']=name+'_hyena_v15';b['extras']=a['extras']
  for j in range(38):write_channel(g,b,j,'rotation',t,sign_continuity(R[:,j]))
  write_channel(g,b,0,'translation',t,T[:,0]);g.j['animations'].append(b)
 for a in g.j['animations']:
  name=a['name'];original=name in variants
  base_a=next(x for x in base.j['animations'] if x['name']==name.split('_')[0]);duration=dur(base.g,base_a);t=np.linspace(0,duration,int(np.ceil(duration*120))+1)
  for c in a['channels']:
   if c['target']['path']!='weights':continue
   c0=next(cc for cc in base_a['channels'] if cc['target']==c['target']);sm=base_a['samplers'][c0['sampler']];x=base.g.a(sm['input']).ravel();v=base.g.a(sm['output']).reshape(len(x),-1);vv=np.stack([np.interp(t,x,v[:,j]) for j in range(v.shape[1])],1);Wc=np.zeros((len(t),2*nkeys))
   if not original:
    offset=0 if name.startswith('walk') else nkeys;basis=np.r_[np.eye(nkeys),np.eye(nkeys)[:1]]
    for k in range(nkeys):Wc[:,offset+k]=np.interp(t/duration,keys,basis[:,k])
   out=np.c_[vv,Wc];c['sampler']=len(a['samplers']);a['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(out.ravel(),'SCALAR'),interpolation='LINEAR'))
 g.save(f'actual-pet-studies/Hohotala-Gait-{nkeys}-Uncompacted.glb');Path(f'hyena-gait-volume-{nkeys}-shapes.json').write_text(json.dumps(dict(keysPerCycle=nkeys,total=2*nkeys,maxLocalDelta=max(dims),height=H)))
if __name__=='__main__':main()
