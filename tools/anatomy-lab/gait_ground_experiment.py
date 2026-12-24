"""Unreviewed phase test + minimum root clearance. Not a gallop certification."""
import copy,sys,numpy as np
from pathlib import Path
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
from scipy.spatial.transform import Rotation,Slerp
exec(Path('retarget_volchok.py').read_text().split("g=GLB('Volchok-anatomical-bind.glb')")[0])
g=GLB(sys.argv[1]);j=g.j;a=copy.deepcopy(next(a for a in j['animations'] if a['name']=='run_phase_advance10'));a['name']='run_phase_advance10_clearance';a['extras']['lcExperiment']['rootClearance']='minimum raised root, cyclic smoothed'
N=38;par={c:i for i,n in enumerate(j['nodes'][:N]) for c in n.get('children',[]) if c<N};ib=g.a(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
dur=max(float(g.a(s['input'])[-1,0]) for s in a['samplers']);n=int(np.ceil(dur*120))+1;t=np.linspace(0,dur,n);T=np.tile(np.array([n['translation'] for n in j['nodes'][:N]]),(n,1,1));R=np.tile(np.array([n['rotation'] for n in j['nodes'][:N]]),(n,1,1));Mw={}
for c in a['channels']:
 i=c['target']['node'];p=c['target']['path'];s=a['samplers'][c['sampler']];x=g.a(s['input']).ravel();v=g.a(s['output']);tt=np.clip(t,x[0],x[-1])
 if p=='rotation':R[:,i]=Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0]
 elif p=='translation':T[:,i]=np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1)
 elif p=='weights':
  v=v.reshape(len(x),-1);Mw[j['nodes'][i]['mesh']]=np.stack([np.interp(tt,x,v[:,k]) for k in range(v.shape[1])],1)
M=np.tile(np.eye(4),(n,N,1,1));M[:,:,:3,:3]=Rotation.from_quat(R.reshape(-1,4)).as_matrix().reshape(n,N,3,3);M[:,:,:3,3]=T
for i,p in par.items():M[:,i]=M[:,p]@M[:,i]
M=M@ib;floor=np.full(n,1e6)
for mi,m in enumerate(j['meshes']):
 p=m['primitives'][0];at=p['attributes'];P=g.a(at['POSITION']);J=g.a(at['JOINTS_0']).astype(int);W=g.a(at['WEIGHTS_0']);D=np.array([g.a(q['POSITION']) for q in p.get('targets',[])])
 for q in range(0,n,16):
  e=min(n,q+16);h=np.broadcast_to(P,(e-q,*P.shape)).copy()
  if mi in Mw and len(D):h+=np.einsum('tm,mvc->tvc',Mw[mi][q:e],D)
  h=np.concatenate([h,np.ones((*h.shape[:2],1))],axis=-1);pos=np.zeros((e-q,len(P),3))
  for k in range(4):pos+=np.einsum('tvij,tvj->tvi',M[q:e,J[:,k],:3,:],h)*W[None,:,k,None]
  floor[q:e]=np.minimum(floor[q:e],pos[:,:,1].min(1))
needed=np.maximum(0,.006-floor);z=needed[:-1];smooth=np.maximum(z,gaussian_filter1d(maximum_filter1d(z,5,mode='wrap'),1.2,mode='wrap'));lift=np.r_[smooth,smooth[0]];T[:,0,1]+=lift
c=next(c for c in a['channels'] if c['target']['node']==0 and c['target']['path']=='translation');a['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(T[:,0],'VEC3'),interpolation='LINEAR'));c['sampler']=len(a['samplers'])-1
j['animations'].append(a);g.save(sys.argv[2]);print('max extra root lift',float(lift.max()))
