"""Localized pose-space corrective study for the second actual pet.
Original neutral geometry/skin/UV/face untouched; optional morphs only.
Paws and skull pinned; welded rest positions avoid seams splitting."""
from hyena_transfer import *
from pose_volume_corrective import local_delta
from dq_skin_study import linear
from species_study import geometries
# Use the validated soft walk, least-distorted 75-degree run, soft jump, and initial land.
SELECT={'walk':'walk_anatomical_soft_43','run':'run_anatomical_lab','jump':'jump_anatomical_soft_43','land':'land_anatomical_lab'}
def make_weld(P,F,W,J,r,geo,H):
 key=np.round(P/(1e-5*H)).astype(np.int64);_,inv=np.unique(key,axis=0,return_inverse=True);N=inv.max()+1;count=np.bincount(inv)
 def avg(v):
  o=np.zeros((N,v.shape[1]));np.add.at(o,inv,v);return o/count[:,None]
 rest=avg(P);E=np.unique(np.sort(np.concatenate([inv[F[:,[0,1]]],inv[F[:,[1,2]]],inv[F[:,[2,0]]]],0),1),axis=0);L=np.linalg.norm(rest[E[:,0]]-rest[E[:,1]],axis=-1);keep=L>.002*H;E=E[keep];L=L[keep]
 names=['Pelvis','Lumbar','Thorax','Chest']+[k+'.'+s for s in ['L','R'] for k in ['Scapula','Humerus','Forearm','Metacarpus','Femur','Tibia','Metatarsus']]
 ids=[geo['ids'].index(r.names[k]) for k in names];w=np.sum(W*np.isin(J,ids),axis=1);y=P[:,1]
 # Real lower surfaces and head pinned, dimensions tied to actual animal height.
 mob=w*smooth((y-.055*H)/(.065*H))*smooth((.66*H-y)/(.10*H))
 mobility=avg(mob[:,None]).ravel();i,j=E.T;wi=mobility[i];wj=mobility[j];active=(wi+wj)>1e-5
 i,j,L,wi,wj=(v[active] for v in (i,j,L,wi,wj));den=np.maximum(wi+wj,1e-8);wt=np.zeros(N);np.add.at(wt,i,(wi>0));np.add.at(wt,j,(wj>0))
 return inv,avg,i,j,L,wi,wj,den,wt
def relax_hyena(pos,data,H,iterations=48):
 inv,avg,i,j,L,wi,wj,den,wt=data;x=avg(pos);start=x.copy()
 for _ in range(iterations):
  v=x[j]-x[i];d=np.linalg.norm(v,axis=1);goal=np.clip(d,.83*L,1.23*L);force=v*((d-goal)/np.maximum(d,1e-9)/den)[:,None];acc=np.zeros_like(x);np.add.at(acc,i,wi[:,None]*force);np.add.at(acc,j,-wj[:,None]*force);x+=.86*acc/np.maximum(wt,1)[:,None];delta=x-start;norm=np.linalg.norm(delta,axis=1);x=start+delta*np.minimum(1,.065*H/np.maximum(norm,1e-9))[:,None]
 return (x-start)[inv]
def main():
 f='actual-pet-studies/Hohotala-Soft-Uncompacted.glb';r=Rig(f);g=GLB(f);p=profile(r);H=p['height'];geos=geometries(r);g.j['animations']=[a for a in g.j['animations'] if a['name'] in list(SELECT)+list(SELECT.values())]
 # All clips use same total number of morphs; only the matching corrected clip is active.
 keys={};shape_count=0
 for name in ['run','jump','land']:
  cyc=name=='run';knots=np.linspace(0,1,9 if cyc else 9);count=len(knots)-(1 if cyc else 0);keys[name]=(knots,shape_count,count,cyc);shape_count+=count
 dims=[]
 for mi,geo in enumerate(geos):
  P=geo['X'][:,:3];W=geo['W'];J=geo['J'];F=geo['F'];data=make_weld(P,F,W,J,r,geo,H);mesh=g.j['meshes'][mi];prim=mesh['primitives'][0]
  for name,(knots,start,count,cyc) in keys.items():
   a,ts,T,R,S,M=r.sample(SELECT[name],len(knots));mat=M[:,geo['ids']]@geo['ib']
   for k in range(count):
    pos=linear(mat[k],P,J,W);shift=relax_hyena(pos,data,H);D=local_delta(mat[k],P,J,W,shift,H)*.95;accessor=g.add(D,'VEC3');g.j['accessors'][accessor]['min']=D.min(0).astype(float).tolist();g.j['accessors'][accessor]['max']=D.max(0).astype(float).tolist()
    prim['targets'].append({'POSITION':accessor});mesh['weights'].append(0.);mesh['extras']['targetNames'].append(f'LabVolume_{name}_{k}');dims.append(float(np.linalg.norm(D,axis=1).max()))
   print(mi,name,'max local shape delta',max(dims[-count:]),flush=True)
 for a in g.j['animations']:
  name=a['name'];is_corrected=name in SELECT.values();nm=next((k for k,v in SELECT.items() if name==v),None)
  # Dense face + corrective weights at 120Hz preserves the original facial channels by interpolation.
  dur0=dur(r.g,next(x for x in r.j['animations'] if x['name']==name));t=np.linspace(0,dur0,int(np.ceil(dur0*120))+1)
  for c in a['channels']:
   if c['target']['path']!='weights':continue
   sm=a['samplers'][c['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);vv=np.stack([np.interp(t,x,v[:,j]) for j in range(v.shape[1])],1);Wc=np.zeros((len(t),shape_count))
   if nm in keys:
    knots,start,count,cyc=keys[nm];basis=np.eye(len(knots))
    if cyc:basis[-1]=basis[0]
    for k in range(count):Wc[:,start+k]=np.interp(t/dur0,knots,basis[:,k])
   new=np.c_[vv,Wc];c['sampler']=len(a['samplers']);a['samplers'].append(dict(input=g.add(t,'SCALAR',True),output=g.add(new.ravel(),'SCALAR'),interpolation='LINEAR'))
  if is_corrected:a['name']=nm+'_lab_volume' if nm in keys else nm+'_lab_fit'
 g.save('actual-pet-studies/Hohotala-Volume-Uncompacted.glb');Path('hyena-volume-shape-metrics.json').write_text(json.dumps(dict(shapeCount=shape_count,maxLocalDelta=max(dims),height=H,selected=SELECT)))
if __name__=='__main__':main()
