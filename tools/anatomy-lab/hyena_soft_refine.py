"""Refine local stretch after first anatomical pass using target-specific angle
ranges. Keep reverse bends out; preserve original torso, pace, root XZ and face.
No repeat of baseline audits, compare to saved first-candidate measurements."""
from hyena_transfer import *
def main():
 src=Rig(SOURCE);p=profile(src);ids,ib,geos=setup(src,p)
 old=Rig('actual-pet-studies/Hohotala-Anatomical-Lab.glb');g=GLB('actual-pet-studies/Hohotala-Anatomical-Lab.glb');report=[]
 previous=json.loads(Path('hyena-transfer-metrics.json').read_text())
 for row in previous['clips']:
  name=row['clip'];n=row['samples'];a,t,T,R,S,M=src.sample(name,n);cyc=name in ('walk','run')
  for elbow,wrist,stifle,hock in [(56,20,85,74),(43,18,75,72)]:
   U=T.copy();Q=R.copy();err=[]
   for side in ['L','R']:
    prev=None;hp=None
    for i in range(n):
     prev,e,_=fit(src,U[i],Q[i],M[i],R[i],side,prev,elbowMax=elbow,wristMax=wrist);err.append(e)
     hp,e=hindfit(src,U[i],Q[i],M[i],side,hp,stifleMax=stifle,hockMax=hock);err.append(e)
   if cyc:U[-1]=U[0];Q[-1]=Q[0]
   Mw=morphs(src,a,t);floor=floor_skin(src,U,Q,S,Mw,ids,ib,geos);need=np.maximum(0,.003-floor);mode='wrap' if cyc else 'nearest';lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode=mode),.9,mode=mode));U[:,0,1]+=lift
   if cyc:U[-1]=U[0];Q[-1]=Q[0]
   # Copy candidate animation whose existing morph accessors belong to the compact target.
   b=copy.deepcopy(next(v for v in g.j['animations'] if v['name']==name+'_anatomical_lab'));b['name']=f'{name}_anatomical_soft_{elbow}';b['extras']['lcExperiment']['limits']=[elbow,wrist,stifle,hock]
   for side in ['L','R']:
    for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe','Femur','Tibia','Metatarsus','HindToe']:
     j=src.names[k+'.'+side];write_channel(g,b,j,'rotation',t,sign_continuity(Q[:,j]))
   write_channel(g,b,0,'translation',t,U[:,0]);g.j['animations'].append(b)
   meas=measure(src,a,t,U,Q,S,p,geos,ib,ids);item=dict(clip=b['name'],source=name,limits=[elbow,wrist,stifle,hock],metrics=meas,endpointRmsHeight=float(np.sqrt(np.mean(np.square(err)))/p['height']),rootLift=float(lift.max()));report.append(item)
   print(b['name'],[(v['primaryPass'],round(v['p01'],3),round(v['p99'],3), {k:np.round(x,3).tolist() for k,x in v['regional'].items()}) for v in meas['geometry']],flush=True)
 g.save('actual-pet-studies/Hohotala-Soft-Uncompacted.glb');Path('hyena-soft-metrics.json').write_text(json.dumps(report,indent=2))
if __name__=='__main__':main()
