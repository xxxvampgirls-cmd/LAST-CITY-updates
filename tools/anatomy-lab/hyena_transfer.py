"""Second real-pet experiment. Preserve asset, timings and non-leg channels.
Apply anatomically directed flexion on the hyena's own lengths and mesh;
contrast with source, do not claim a universal template or approval."""
import itertools
from donor_motion import *
from foreleg_constraint import fit,chain_info,floor_skin
from hindleg_constraint import hindfit
from husky_adaptive import setup,morphs
SOURCE='actual-pet-studies/Hohotala-expressive-closed.glb'
def profile(r):
 P=np.concatenate([r.g.a(m['primitives'][0]['attributes']['POSITION']) for m in r.j['meshes']]);h=float(np.ptp(P[:,1]))
 # Only pad/geometry screening; no wolf muzzle profile is asserted on this animal.
 return {'species':'hyena','height':h,'pawMasks':{'xMin':.13*h/2.889,'yMax':.23*h/2.889,'frontZ':.16*h/2.889,'backZ':-.15*h/2.889}}
def measure(r,a,ts,T,R,S,prof,geos,ib,ids):
 M=np.stack([r.fk(t,q,s) for t,q,s in zip(T,R,S)]);N=M[:,ids]@ib;mw=morphs(r,a,ts);stats=[]
 for side in ['L','R']:
  for prefix,front in [(['Scapula','Humerus','Forearm','Metacarpus','ForeToe'],True),(['Femur','Tibia','Metatarsus','HindToe'],False)]:
   ix=[r.names[k+'.'+side] for k in prefix];angles=np.array([chain_info(v[ix,:3,3])[1] for v in M])
   wrong=(angles[:,1]<0) if front else ((angles[:,0]>0)|(angles[:,1]<0))
   stats.append(dict(side=side,chain='fore' if front else 'hind',min=angles.min(0).tolist(),max=angles.max(0).tolist(),reverseFrameCount=int(wrong.sum())))
 rows=[];H=prof['height']
 for mi,P,J,W,D,E,L,masks in geos:
  floor=np.inf;p01=2.;p99=0;overlap=0;mid=(P[E[:,0]]+P[E[:,1]])/2;x,y,z=mid.T
  region={'fore':(y<.25*H)&(z>.12),'hind':(y<.25*H)&(z<-.14),'trunk':(y>.25*H)&(y<.54*H)&(abs(z)<.72)};regional={k:[2.,0.] for k,v in region.items() if v.sum()>20}
  for k in range(0,len(ts),12):
   e=min(k+12,len(ts));h=np.broadcast_to(P,(e-k,*P.shape)).copy()
   if mi in mw and len(D):h+=np.einsum('tm,mvc->tvc',mw[mi][k:e],D)
   X=np.concatenate([h,np.ones((*h.shape[:2],1))],-1);pos=sum(np.einsum('tvij,tvj->tvi',N[k:e,J[:,j],:3,:],X)*W[None,:,j,None] for j in range(4));floor=min(floor,float(pos[:,:,1].min()))
   rat=np.linalg.norm(pos[:,E[:,0]]-pos[:,E[:,1]],axis=-1)/L;p01=min(p01,float(np.quantile(rat,.01,axis=1).min()));p99=max(p99,float(np.quantile(rat,.99,axis=1).max()))
   for name in regional:
    q=np.quantile(rat[:,region[name]],[.01,.99],axis=1);regional[name]=[min(regional[name][0],float(q[0].min())),max(regional[name][1],float(q[1].max()))]
   pl=np.stack([pos[:,m].min(1) for m in masks],1);ph=np.stack([pos[:,m].max(1) for m in masks],1)
   overlap+=sum(int((np.maximum(pl[:,i]-ph[:,j],pl[:,j]-ph[:,i])<0).all(1).sum()) for i,j in itertools.combinations(range(4),2))
  rows.append(dict(lod=mi,p01=p01,p99=p99,regional=regional,overlap=overlap,floor=floor,primaryPass=(p01>=.65 and p99<=1.5 and overlap==0 and floor>=-.005*H)))
 return {'joints':stats,'geometry':rows}
def main():
 r=Rig(SOURCE);g=GLB(SOURCE);g.j['animations']=[];p=profile(r);ids,ib,geos=setup(r,p);meta=[]
 for name in ['walk','run','jump','land']:
  d=dur(r.g,next(a for a in r.j['animations'] if a['name']==name));n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample(name,n);U=T.copy();Q=R.copy();before=measure(r,a,t,T,R,S,p,geos,ib,ids)
  errs=[];cyclic=name in ['walk','run']
  for side in ['L','R']:
   prev=None;hindPrev=None
   for i in range(n):
    prev,err,_=fit(r,U[i],Q[i],M[i],R[i],side,prev,elbowMax=75,wristMax=28);errs.append(err)
    hindPrev,err=hindfit(r,U[i],Q[i],M[i],side,hindPrev,stifleMax=100,hockMax=82);errs.append(err)
  if cyclic:U[-1]=U[0];Q[-1]=Q[0]
  Mw=morphs(r,a,t);floor=floor_skin(r,U,Q,S,Mw,ids,ib,geos);need=np.maximum(0,.003-floor);mode='wrap' if cyclic else 'nearest';lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode=mode),.9,mode=mode));U[:,0,1]+=lift
  if cyclic:U[-1]=U[0];Q[-1]=Q[0]
  b=copy.deepcopy(a);b['name']=name+'_anatomical_lab';b['extras']={'lcExperiment':{'source':name,'method':'hyena-specific rest segment lengths, positive fore elbow and opposing hind fold, actual skin floor, original body motion','researchOnly':True}}
  for side in ['L','R']:
   for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe','Femur','Tibia','Metatarsus','HindToe']:
    j=r.names[k+'.'+side];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
  write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations']+=[copy.deepcopy(a),b]
  after=measure(r,a,t,U,Q,S,p,geos,ib,ids)
  row=dict(clip=name,samples=n,duration=d,before=before,after=after,endpointRmsHeight=float(np.sqrt(np.mean(np.square(errs)))/p['height']),rootLift=float(lift.max()))
  meta.append(row);print(name, 'before', [(q['p01'],q['p99'],q['overlap']) for q in before['geometry']], 'after',[(q['p01'],q['p99'],q['overlap'],q['primaryPass']) for q in after['geometry']], 'reverse',sum(q['reverseFrameCount'] for q in before['joints']),sum(q['reverseFrameCount'] for q in after['joints']),'height correction',row['rootLift'],flush=True)
 g.save('actual-pet-studies/Hohotala-Anatomical-Uncompacted.glb');Path('hyena-transfer-metrics.json').write_text(json.dumps(dict(source=r.g.sha256,profile=p,clips=meta),indent=2))
if __name__=='__main__':main()
