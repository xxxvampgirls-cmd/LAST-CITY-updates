"""Independent 120 Hz contact check. Surface centroid is a geometric proxy,
not physical center of mass or proof of dynamic balance."""
from curious_gesture import *
from dq_skin_study import linear
def check():
 r=Rig('Volchok-Curious-Lab.glb');supports,legs=support_setup(r);out=[]
 for a in r.j['animations']:
  d=dur(r.g,a);n=int(np.ceil(d*120))+1;a,t,T,R,S,M=r.sample(a['name'],n);mw=morphs(r,a,t);rows=[]
  for mi,(geo,masks,*_) in enumerate(supports):
   P=geo['X'][:,:3];J=geo['J'];W=geo['W'];F=geo['F'];skinMatrices=M[:,geo['ids']]@geo['ib'];mesh=r.j['meshes'][mi];D=np.array([r.g.a(z['POSITION']) for z in mesh['primitives'][0]['targets']]);pads=[];areaCentroids=[]
   for k in range(n):
    h=P+np.einsum('m,mvc->vc',mw[mi][k],D);pos=linear(skinMatrices[k],h,J,W)
    cur=np.array([pos[m].mean(0) for m in masks]);cur[:,1]=[pos[m,1].min() for m in masks];pads.append(cur)
    # Projection of actual surface-area centroid, not physical mass.
    x,y,z=pos[F].transpose(1,0,2);w=np.linalg.norm(np.cross(y-x,z-x),axis=1)*.5;areaCentroids.append(np.average((x+y+z)/3,weights=w,axis=0))
   p=np.array(pads);q=np.array(areaCentroids);base=p[0];delta=p-base;high=delta[:,0,1]>.10
   bary=[]
   for k in np.flatnonzero(high):
    tri=p[k,1:][:,[0,2]];b=q[k,[0,2]];bary.append(np.linalg.solve(np.r_[tri.T,np.ones((1,3))],np.r_[b,1.]))
   row=dict(lod=mi,samples=n,groundedMaxHeight=float(p[:,1:,1].max()),groundedMinHeight=float(p[:,1:,1].min()),groundedXZDriftMax=float(np.linalg.norm(delta[:,1:][:,:,[0,2]],axis=-1).max()),liftMax=float(delta[:,0,1].max()),liftedSamples=int(high.sum()),surfaceCentroidBarycentricMin=float(np.min(bary)),centroidInsideCount=int((np.array(bary).min(1)>=0).sum()),note='Surface centroid only; no mass or dynamics model')
   rows.append(row);print(a['name'],row,flush=True)
  out.append(dict(clip=a['name'],rows=rows))
 Path('curiosity-studies/contact.json').write_text(json.dumps(out,indent=2))
if __name__=='__main__':check()
