"""Bake a single corrected full-jump clip on the hyena's own base mesh."""
from hyena_pose_volume import *
def main():
 import sys
 count=int(sys.argv[1]) if len(sys.argv)>1 else 9
 source='actual-pet-studies/Hohotala-FullJump-v2-Raw-Uncompacted.glb';r=Rig(source);g=GLB(source);p=profile(r);H=p['height'];a,t,T,R,S,M=r.sample('jump_hyena_full_raw',count);keys=np.linspace(0,1,count);dims=[]
 for mi,G in enumerate(geometries(r)):
  P=G['X'][:,:3];J=G['J'];W=G['W'];F=G['F'];weld=make_weld(P,F,W,J,r,G,H);mesh=g.j['meshes'][mi];prim=mesh['primitives'][0];A=M[:,G['ids']]@G['ib']
  for k in range(count):
   nn=A[k];pos=linear(nn,P,J,W);shift=relax_hyena(pos,weld,H,iterations=64);D=local_delta(nn,P,J,W,shift,H)*.98;accessor=g.add(D,'VEC3');g.j['accessors'][accessor]['min']=D.min(0).astype(float).tolist();g.j['accessors'][accessor]['max']=D.max(0).astype(float).tolist()
   prim['targets'].append({'POSITION':accessor});mesh['weights'].append(0.);mesh['extras']['targetNames'].append(f'JumpVolume_{k}');dims.append(float(np.linalg.norm(D,axis=1).max()))
  print('LOD',mi,'jump shape max',max(dims[-count:]),flush=True)
 a=g.j['animations'][0]
 for c in a['channels']:
  if c['target']['path']!='weights':continue
  sm=a['samplers'][c['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);Wc=np.stack([np.interp(x/x[-1],keys,np.eye(count)[:,k]) for k in range(count)],1);vs=np.c_[v,Wc];c['sampler']=len(a['samplers']);a['samplers'].append(dict(input=g.add(x,'SCALAR',True),output=g.add(vs.ravel(),'SCALAR'),interpolation='LINEAR'))
 a['name']='jump_hyena_full_v15'
 g.save(f'actual-pet-studies/Hohotala-FullJump-{count}-Uncompacted.glb');Path('hyena-full-jump-volume.json').write_text(json.dumps(dict(keys=count,maxLocalMorph=max(dims))))
if __name__=='__main__':main()
