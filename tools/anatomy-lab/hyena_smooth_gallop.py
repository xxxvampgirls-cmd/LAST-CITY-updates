"""Remove the last high angular-velocity branch switches identified by real
120Hz joint deltas. Smooth only lifted forelimb windows; preserve planted goals.
Rebuild the affected corrective keys, never alter the approved walk arrays."""
from hyena_pose_volume import *
from hyena_gallop import pads
from scipy.spatial.transform import Slerp
import sys
source='actual-pet-studies/Hohotala-Contact-v4-Uncompacted.glb'
final='actual-pet-studies/Hohotala-Gait-6-Lab.glb'
def main():
 r=Rig(source);p=profile(r);H=p['height'];ids,ib,geo=setup(r,p);a,t,T,R,S,M=r.sample('run_hyena_contact_v4',67);Q=R.copy();f=t/t[-1];target=np.array(json.loads(Path('hyena-contact-v4-fit.json').read_text())[0]['padTargets']);win=[]
 for side,k in [('R',1),('L',3)]:
  ix=[r.names[x+'.'+side] for x in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']];d=np.degrees((Rotation.from_quat(R[:-1,ix].reshape(-1,4)).inv()*Rotation.from_quat(R[1:,ix].reshape(-1,4))).magnitude().reshape(len(t)-1,-1)).max(1)
  for i in np.flatnonzero(d>15)+1:
   lo=max(0,i-6);hi=min(len(t)-1,i+6)
   # Stay fully in swing; no intervention on planted frames.
   while target[lo,k,1]<.055 and lo<i:lo+=1
   while target[hi,k,1]<.055 and hi>i:hi-=1
   assert hi-lo>=6 and np.min(target[lo:hi+1,k,1])>.045
   u=np.linspace(0,1,hi-lo+1);w=smooth(u)
   for j in ix:Q[lo:hi+1,j]=Slerp([0,1],Rotation.from_quat(R[[lo,hi],j]))(w).as_quat()
   win.append(dict(side=side,trigger=int(i),initialDelta=float(d[i-1]),start=int(lo),end=int(hi)))
 # The left window can touch the cyclic seam; endpoint exact.
 Q[-1]=Q[0];newM=np.stack([r.fk(u,q) for u,q in zip(T,Q)]);pds=np.stack([pads(r,geo,ids,ib,m) for m in newM]);err=pds-target
 jx=[ix for n,ix in r.names.items() if n.startswith(('Scapula.','Humerus.','Forearm.','Metacarpus.','ForeToe.','Femur.','Tibia.','Metatarsus.','HindToe.'))];dd=np.degrees((Rotation.from_quat(Q[:-1,jx].reshape(-1,4)).inv()*Rotation.from_quat(Q[1:,jx].reshape(-1,4))).magnitude().reshape(len(t)-1,-1));print('windows',win,'peak deltas',dd.max(),'p99',np.quantile(dd,.99),'stance error',np.sqrt(np.mean(err[target[:,:,1]<.02]**2)),'air',(pds[:,:,1].min(1)>.025*H).mean(),flush=True)
 # Start from the six-key model so the walk is untouched. Replace run's
 # six corrective slots with eight phase keys.
 b=Rig(final);g=GLB(final);keys=np.linspace(0,1,9);count=8;dims=[]
 for mi,G in enumerate(geometries(b)):
  P=G['X'][:,:3];J=G['J'];W=G['W'];F=G['F'];weld=make_weld(P,F,W,J,b,G,H);mesh=g.j['meshes'][mi];prim=mesh['primitives'][0];prim['targets']=prim['targets'][:14];mesh['weights']=mesh['weights'][:14];mesh['extras']['targetNames']=mesh['extras']['targetNames'][:14]
  for k,u in enumerate(keys[:-1]):
   i=int(round(u*(len(t)-1)))
   # Interpolate exact fractional phase from the actual stored pose arrays
   # (not nearest frame): use Slerp on uniform source frame coordinates.
   trans=np.stack([np.interp(u,f,T[:,j,l]) for j in range(len(T[0])) for l in range(3)]).reshape(-1,3)
   q=np.stack([Slerp(f,Rotation.from_quat(Q[:,j]))(u).as_quat() for j in range(len(Q[0]))])
   A=r.fk(trans,q)[G['ids']]@G['ib'];pos=linear(A,P,J,W);shift=relax_hyena(pos,weld,H,iterations=64);D=local_delta(A,P,J,W,shift,H)*.98;accessor=g.add(D,'VEC3')
   g.j['accessors'][accessor]['min']=D.min(0).astype(float).tolist();g.j['accessors'][accessor]['max']=D.max(0).astype(float).tolist();prim['targets'].append({'POSITION':accessor});mesh['weights'].append(0.);mesh['extras']['targetNames'].append(f'GaitSmooth_run_{k}');dims.append(float(np.linalg.norm(D,axis=1).max()))
  print('LOD',mi,'max corrective',max(dims[-count:]),flush=True)
 for anim in g.j['animations']:
  if anim['name']=='run_hyena_v15':
   for j in range(38):write_channel(g,anim,j,'rotation',t,sign_continuity(Q[:,j]))
  for c in anim['channels']:
   if c['target']['path']!='weights':continue
   sm=anim['samplers'][c['sampler']];x=b.g.a(sm['input']).ravel();v=b.g.a(sm['output']).reshape(len(x),-1);vs=np.c_[v[:,:14],np.zeros((len(x),count))]
   if anim['name']=='run_hyena_v15':
    basis=np.r_[np.eye(count),np.eye(count)[:1]]
    for k in range(count):vs[:,14+k]=np.interp(x/x[-1],keys,basis[:,k])
   c['sampler']=len(anim['samplers']);anim['samplers'].append(dict(input=g.add(x,'SCALAR',True),output=g.add(vs.ravel(),'SCALAR'),interpolation='LINEAR'))
 g.save('actual-pet-studies/Hohotala-Gait-Smooth-Uncompacted.glb');Path('hyena-smooth-gallop-metrics.json').write_text(json.dumps(dict(windows=win,peakDeltaDegrees=float(dd.max()),p99DeltaDegrees=float(np.quantile(dd,.99)),stanceProposalError=float(np.sqrt(np.mean(err[target[:,:,1]<.02]**2))),geometricAirFraction=float((pds[:,:,1].min(1)>.025*H).mean()),maxLocalMorph=max(dims)),indent=2))
if __name__=='__main__':main()
