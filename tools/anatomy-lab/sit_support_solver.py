"""Static seated pose solve using *actual skinned support*, not bone-tip floor.
Study only. Choose a candidate via regional skin and foot contact scores."""
from donor_motion import *
from behavior_transfer import world_set
from foreleg_constraint import fit
from hindleg_constraint import hindfit
from species_study import geometries,skin
from dq_skin_study import regions
from itertools import product
def setup(r):
 geo=geometries(r);supports=[]
 legs=[('L',True),('R',True),('L',False),('R',False)]
 for g in geo:
  P=g['X'][:,:3];x,y,z=P.T;masks=[]
  for side,front in legs:
   sign=1 if side=='L' else -1;names=[('Forearm.' if front else 'Tibia.')+side,('Metacarpus.' if front else 'Metatarsus.')+side,('ForeToe.' if front else 'HindToe.')+side];j=[g['ids'].index(r.names[n]) for n in names];w=np.sum(g['W']*np.isin(g['J'],j),axis=1);masks.append((sign*x>.12)&(y<(.32 if front else .52))&(w>.5))
  F=g['F'];E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1),axis=0);L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=-1);k=L>.02889;E=E[k];L=L[k]
  rump=(abs(x)<.55)&(y>.35)&(y<1.5)&(z<-.42)&(z>-1.0)
  supports.append((g,masks,E,L,regions(P,E,2.889),rump))
 return supports,legs
def contact(r,t,q,supports):
 m=r.fk(t,q);low=np.full(4,100.);floor=np.inf
 for g,masks,*_ in supports:
  v=skin(m[None],g)[0];floor=min(floor,float(v[:,1].min()))
  for k,mask in enumerate(masks):low[k]=min(low[k],float(v[mask,1].min()))
 return low,floor
def solve(r,ypos,theta,foreZ,hindZ,supports,legs,foreX=.39,hindX=.52,lateralDev=.14,trackGoals=False):
 _,_,T,R,S,M=r.sample('idle',2);u=T[0].copy();q=R[0].copy();u[0,1]=ypos;u[0,2]-=.06
 for n,angle in [('Pelvis',-theta),('Lumbar',-theta),('Thorax',-theta*.92),('Chest',-theta*.80),('NeckBase',-theta*.24),('NeckUpper',-theta*.08),('Head',0.)]:
  j=r.names[n];world_set(r,u,q,n,Rotation.from_euler('x',angle,degrees=True).as_matrix()@M[0,j,:3,:3])
 for k in range(1,7):
  n='Tail'+str(k);j=r.names[n];world_set(r,u,q,n,Rotation.from_euler('x',12.+k*2.,degrees=True).as_matrix()@M[0,j,:3,:3])
 for side,front in legs:
  sign=1 if side=='L' else -1;m=r.fk(u,q);goal=np.array([sign*(foreX if front else hindX),.14 if front else .13,foreZ if front else hindZ]);n=('ForeToe.' if front else 'HindToe.')+side;shift=goal-m[r.names[n],:3,3]
  if front:fit(r,u,q,m,q.copy(),side,None,shift,elbowMax=72,wristMax=28)
  else:hindfit(r,u,q,m,side,None,shift,stifleMax=132,hockMax=98,lateralDev=lateralDev)
 for i in range(12):
  low,floor=contact(r,u,q,supports)
  if np.max(abs(low-.004))<.003:break
  for k,(side,front) in enumerate(legs):
   m=r.fk(u,q);dy=float(np.clip(.004-low[k],-.12,.12))*.9
   sgn=1 if side=='L' else -1;toe=m[r.names[('ForeToe.' if front else 'HindToe.')+side],:3,3];dx=.55*(sgn*(foreX if front else hindX)-toe[0]) if trackGoals else 0.;dz=.55*((foreZ if front else hindZ)-toe[2]) if trackGoals else 0.
   if front:fit(r,u,q,m,q.copy(),side,None,[dx,dy,dz],elbowMax=72,wristMax=28)
   else:hindfit(r,u,q,m,side,None,[dx,dy,dz],stifleMax=132,hockMax=98,lateralDev=lateralDev)
 m=r.fk(u,q);rows=[]
 for g,mask,E,L,reg,rump in supports:
  x=skin(m[None],g)[0];rat=np.linalg.norm(x[E[:,0]]-x[E[:,1]],axis=-1)/L;rows.append(dict(lod=g['name'],floor=float(x[:,1].min()),rumpMin=float(x[rump,1].min()),p01=float(np.quantile(rat,.01)),p99=float(np.quantile(rat,.99)),regions={k:np.quantile(rat[z],[.01,.99]).tolist() for k,z in reg.items()}))
 low,floor=contact(r,u,q,supports)
 return u,q,rows,low
if __name__=='__main__':
 r=Rig('Volchok-Anatomy-v4-Review.glb');supports,legs=setup(r);out=[];poses={}
 for y,theta in product([.46,.52,.58],[28,34,40]):
  name=f'{int(y*100)}_{theta}';u,q,rows,low=solve(r,y,theta,.43,-.16,supports,legs)
  # Score joint volume, ground and lowest actual rump point. Do not silently certify.
  score=min(c['p01'] for c in rows)-max(0,max(c['p99'] for c in rows)-1.5)*.5 - .18*max(0,min(c['rumpMin'] for c in rows))-.50*max(abs(low-.004));item=dict(name=name,pelvisY=y,theta=theta,score=float(score),padLow=low.tolist(),rows=rows);out.append(item);poses[name]=(u,q);print(name,'score',round(score,3),'floor',round(min(c['floor'] for c in rows),3),'rump',round(min(c['rumpMin'] for c in rows),3),'P01',np.round([c['p01'] for c in rows],3),'P99',np.round([c['p99'] for c in rows],3),flush=True)
 best=max(out,key=lambda x:x['score']);u,q=poses[best['name']];Path('sit-support-pose-study.json').write_text(json.dumps(dict(candidates=out,best=best['name'],translation=u.tolist(),rotation=q.tolist(),method='Static actual skin support iteration, score not acceptance'),indent=2));print('BEST',best['name'],best['score'])
