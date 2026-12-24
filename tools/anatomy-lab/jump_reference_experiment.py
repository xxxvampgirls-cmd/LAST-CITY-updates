"""Research-only airborne limb pose experiment. Existing jump timing/mesh/bind preserved.
Reference: user's real dog midair photo. Original authored pose variations, not asset copying.
"""
import copy,sys,numpy as np
from pathlib import Path
from scipy.spatial.transform import Rotation,Slerp
exec(Path('retarget_volchok.py').read_text().split("g=GLB('Volchok-anatomical-bind.glb')")[0])
g=GLB(sys.argv[1]);j=g.j;a=next(a for a in j['animations'] if a['name']=='jump');j['animations']=[a];names=[n['name'] for n in j['nodes'][:38]];ids={n:i for i,n in enumerate(names)};par={c:i for i,n in enumerate(j['nodes'][:38]) for c in n.get('children',[]) if c<38}
dur=max(float(g.a(s['input'])[-1,0]) for s in a['samplers']);times=np.linspace(0,dur,int(np.ceil(dur*120))+1);N=len(names);n=len(times)
T=np.tile(np.array([r['translation'] for r in j['nodes'][:N]]),(n,1,1));R=np.tile(np.array([r['rotation'] for r in j['nodes'][:N]]),(n,1,1))
for c in a['channels']:
 i=c['target']['node'];p=c['target']['path'];s=a['samplers'][c['sampler']];x=g.a(s['input']).ravel();v=g.a(s['output']);tt=np.clip(times,x[0],x[-1])
 if p=='rotation':R[:,i]=Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0]
 elif p=='translation':T[:,i]=np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1)
def fk(t,r):
 M=np.tile(np.eye(4),(N,1,1));M[:,:3,:3]=Rotation.from_quat(r).as_matrix();M[:,:3,3]=t
 for i,p in par.items():M[i]=M[p]@M[i]
 return M
def set_world(t,r,i,world):
 M=fk(t,r);r[i]=Rotation.from_matrix(M[par[i],:3,:3].T@world).as_quat()
def angle(M,i,k):
 d=M[k,:3,3]-M[i,:3,3];return np.degrees(np.arctan2(d[2],-d[1]))
def approach_angle(t,r,i,k,target,weight):
 M=fk(t,r);v=angle(M,i,k);delta=(target-v+180)%360-180
 # Rotation about world X steers sagittal direction while retaining lateral alignment.
 set_world(t,r,i,Rotation.from_euler('x',-delta*weight,degrees=True).as_matrix()@M[i,:3,:3])
def smooth(x):x=np.clip(x,0.,1.);return x*x*(3-2*x)
def weight(s):return smooth((s-.20)/.20)*smooth((.68-s)/.16)
ib=g.a(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
changed=set()
for strength in [.50,.80,1.0]:
 b=copy.deepcopy(a);b['name']='jump_airborne_pose_'+str(int(strength*100));b['extras']={'lcExperiment':{'source':'jump','strength':strength,'stage':'research-only','reference':'user dog midair still; no source animation imported'}}
 new=R.copy()
 for f,(t,r) in enumerate(zip(T,new)):
  w=float(strength*weight(times[f]/dur))
  if w<1e-8:continue
  # Extend the neck in the direction of travel, compensate head instead of rigidly pitching it.
  for name,deg in [('NeckBase',14),('NeckUpper',7),('Head',-15)]:
   i=ids[name];M=fk(t,r);set_world(t,r,i,Rotation.from_euler('x',deg*w,degrees=True).as_matrix()@M[i,:3,:3]);changed.add(i)
  for side in ['L','R']:
   for chain,targets in [(('Humerus','Forearm','Metacarpus','ForeToe'),(-48,62,22)),(('Femur','Tibia','Metatarsus','HindToe'),(-17,-63,-48))]:
    index=[ids[k+'.'+side] for k in chain]
    # Each target is blended from the original segment direction, not accumulated across children.
    baseline=fk(t,R[f])
    for k,(i,c) in enumerate(zip(index[:-1],index[1:])):
     orig=angle(baseline,i,c);des=orig+((targets[k]-orig+180)%360-180)*w
     approach_angle(t,r,i,c,des,1.);changed.add(i)
 for i in changed:
  for k in range(1,n):
   if np.dot(new[k,i],new[k-1,i])<0:new[k,i]*=-1
  c=next(c for c in b['channels'] if c['target']['node']==i and c['target']['path']=='rotation')
  b['samplers'].append(dict(input=g.add(times,'SCALAR',True),output=g.add(new[:,i],'VEC4'),interpolation='LINEAR'));c['sampler']=len(b['samplers'])-1
 j['animations'].append(b)
g.save(sys.argv[2])
