"""Geometry-aware refinement on independent Volchok lab files. Uses actual
per-frame skinned mesh with retained morph channels and geometric paw AABB."""
from donor_motion import *
from behavior_transfer import norm
import itertools
from scipy.ndimage import minimum_filter1d,maximum_filter1d,gaussian_filter1d
def setup(r,p):
 ids=r.j['skins'][0]['joints'];ib=r.g.a(r.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);H=p['height'];paw=p['pawMasks'];geos=[]
 for mi,m in enumerate(r.j['meshes']):
  x=m['primitives'][0];at=x['attributes'];P=r.g.a(at['POSITION']);J=r.g.a(at['JOINTS_0']).astype(int);W=r.g.a(at['WEIGHTS_0']);D=np.array([r.g.a(z['POSITION']) for z in x.get('targets',[])]);F=r.g.a(x['indices']).reshape(-1,3).astype(int);E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1),axis=0);L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=-1);keep=L>.01*H
  xx,yy,zz=P.T;masks=[np.flatnonzero((xx*side>paw['xMin'])&(yy<paw['yMax'])&((zz>paw['frontZ']) if front else (zz<paw['backZ']))) for side,front in itertools.product([-1,1],[False,True])]
  geos.append((mi,P,J,W,D,E[keep],L[keep],masks))
 return ids,ib,geos
def morphs(r,a,t):
 d={}
 for c in a['channels']:
  if c['target']['path']!='weights':continue
  sm=a['samplers'][c['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);tt=np.clip(t,x[0],x[-1]);d[r.nodes[c['target']['node']]['mesh']]=np.stack([np.interp(tt,x,v[:,k]) for k in range(v.shape[1])],1)
 return d
def main():
 p=json.loads(Path('anatomy_profile_volchok.json').read_text());H=p['height'];base=Rig('Volchok-Anatomy-v4-Review.glb');r=Rig('Volchok-Husky-Lab.glb');g=GLB('Volchok-Husky-Lab.glb');ids,ib,geos=setup(r,p);meta=[]
 for old in ['walk','run','jump','land']:
  name=old+'_husky_fit';a0=next(z for z in r.j['animations'] if z['name']==name);duration=dur(r.g,a0);n=max(3,int(np.ceil(duration*120))+1);a,t,U,Q,S,_=r.sample(name,n);_,bt,T,R,_,_=base.sample(old,n);Mw=morphs(r,a,t);rel=(Rotation.from_quat(R.reshape(-1,4)).inv()*Rotation.from_quat(Q.reshape(-1,4))).as_rotvec().reshape(n,len(R[0]),3)
  def pose(i,w,up=0):
   tt=T[i]+w*(U[i]-T[i]);tt[0,1]+=up;rr=(Rotation.from_quat(R[i])*Rotation.from_rotvec(rel[i]*w)).as_quat();return tt,rr
  def check(i,w,extra=False):
   tt,rr=pose(i,w);M=r.fk(tt,rr,S[i])[ids]@ib;floor=np.inf
   for mi,P,J,W,D,E,L,masks in geos:
    h=P+np.einsum('m,mvc->vc',Mw[mi][i],D) if mi in Mw and len(D) else P
    X=np.c_[h,np.ones(len(h))];x=sum(np.einsum('vij,vj->vi',M[J[:,k],:3,:],X)*W[:,k,None] for k in range(4))
    ratio=np.linalg.norm(x[E[:,0]]-x[E[:,1]],axis=-1)/L;floor=min(floor,float(x[:,1].min()))
    if np.quantile(ratio,.01)<.665 or np.quantile(ratio,.99)>1.46:return False,floor
    pl=np.stack([x[m].min(0) for m in masks]);ph=np.stack([x[m].max(0) for m in masks])
    if any((np.maximum(pl[k]-ph[l],pl[l]-ph[k])<0).all() for k,l in itertools.combinations(range(4),2)):return False,floor
   # Ground correction is allowed, but large corrections imply impossible leg pose.
   return floor>=-.035*H,floor
  raw=np.array([next((w for w in np.linspace(1,0,11) if check(i,w)[0]),0.) for i in range(n)])
  cyclic=old in ('walk','run');mode='wrap' if cyclic else 'nearest';z=raw[:-1] if cyclic else raw;w=np.minimum(z,gaussian_filter1d(minimum_filter1d(z,5,mode=mode),1.4,mode=mode));w=np.r_[w,w[0]] if cyclic else w
  bad=[i for i in range(n) if not check(i,w[i])[0]]
  for i in bad:w[max(0,i-2):min(n,i+3)]=0
  if cyclic:w[-1]=w[0]=min(w[0],w[-1])
  floor=np.array([check(i,w[i])[1] for i in range(n)]);needed=np.maximum(0,.003-floor);lift=np.maximum(needed,gaussian_filter1d(maximum_filter1d(needed,5,mode=mode),1.0,mode=mode));TT,RR=zip(*(pose(i,w[i],lift[i]) for i in range(n)));TT=np.array(TT);RR=np.array(RR)
  if cyclic:TT[-1]=TT[0];RR[-1]=RR[0]
  b=copy.deepcopy(a);b['name']=old+'_husky_adaptive';b['extras']={'lcExperiment':{'source':name,'method':'pose-by-pose actual skinned edge and paw-AABB screen, smoothed fit amount, exact 120-Hz ground correction','researchOnly':True}}
  for j in range(38):write_channel(g,b,j,'rotation',t,sign_continuity(RR[:,j]))
  write_channel(g,b,0,'translation',t,TT[:,0]);g.j['animations'].append(b)
  row=dict(clip=b['name'],samples=n,meanBlend=float(w.mean()),minBlend=float(w.min()),maxBlend=float(w.max()),maxRootLift=float(lift.max()),failedAfterSmooth=bad,weights=w.tolist());print({k:v for k,v in row.items() if k!='weights'},flush=True);meta.append(row)
 g.save('Volchok-Husky-Adaptive-Uncompacted.glb');Path('husky-adaptive-metrics.json').write_text(json.dumps(meta,indent=2))
 # audit only new refined clips
 g.j['animations']=[a for a in g.j['animations'] if a['name'].endswith('_adaptive')];g.save('Volchok-Husky-Adaptive-Only.glb')
if __name__=='__main__':main()
