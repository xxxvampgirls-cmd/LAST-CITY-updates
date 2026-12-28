from smart_ruins import parse,components,write_glb
import numpy as np,json
from pathlib import Path

def build_lantern(P,N,C,I):
 if C.shape[1]==3:C=np.column_stack((C,np.ones(len(C))))
 groups={x[0]:x for x in components(P,I)}
 for k in [0,24,128,200]:
  if k not in groups:raise ValueError('source lantern components changed')
 pos=[];nor=[];col=[];ind=[]
 def part(first,lo,hi,color):
  tri=I[groups[first]];ids,inv=np.unique(tri.ravel(),return_inverse=True);p=P[ids].astype(float);n=N[ids].astype(float);low=p.min(0);span=p.max(0)-low;scale=(np.asarray(hi)-lo)/span;p=(p-low)*scale+lo;n=n/scale;n/=np.linalg.norm(n,axis=1)[:,None]
  i=len(pos);pos.extend(p);nor.extend(n);c=np.tile(np.asarray([*color,1.]),(len(p),1))
  # Baked small stone shading, not emissive wash.
  c[:,:3]*=(.87+.13*(p[:,1]-lo[1])/max(.001,hi[1]-lo[1]))[:,None];col.extend(c);ind.extend(inv.reshape(-1,3)+i)
 # Existing pedestal cross section as stepped stone base, narrower column.
 part(0,[-.49,0,-.49],[.49,.25,.49],[.28,.29,.27])
 part(0,[-.38,.25,-.38],[.38,.46,.38],[.36,.36,.32])
 part(0,[-.20,.46,-.20],[.20,1.29,.20],[.37,.37,.33])
 # Existing trim ring enlarged into stone chamber seat.
 part(128,[-.40,1.27,-.40],[.40,1.43,.40],[.30,.30,.27])
 # Existing lamp frame reused as four posts at the corners; wider readable housing.
 for x in [-.31,.31]:
  for z in [-.31,.31]:
   part(24,[x-.055,1.41,z-.055],[x+.055,2.12,z+.055],[.23,.095,.046])
 # Existing blue cap silhouette, slate brown weathered stone.
 part(200,[-.52159995,2.08,-.52159995],[.52159995,2.47,.52159995],[.11,.12,.13])
 # Warm window panes on the four sides, at y>.57*height for the existing
 # lantern panel extractor; no light or shader added.
 warm=[.97,.36,.038,1.]
 for axis in [0,2]:
  for s in [-1,1]:
   def pt(u,y):return [s*.27,y,u] if axis==0 else [u,y,s*.27]
   p=np.asarray([pt(-.27,1.45),pt(.27,1.45),pt(.27,1.98),pt(-.27,1.98)])
   n=np.zeros(3);n[axis]=s;ii=np.array([[0,1,2],[0,2,3]])
   if np.dot(np.cross(p[1]-p[0],p[2]-p[0]),n)<0:ii=ii[:,[0,2,1]]
   i=len(pos);pos.extend(p);nor.extend(np.tile(n,(4,1)));col.extend(np.tile(warm,(4,1)));ind.extend(ii+i)
 a,b,d,k=[np.asarray(x,dtype=np.uint32 if j==3 else np.float32) for j,x in enumerate([pos,nor,col,ind])]
 report={'originalVertices':len(P),'originalTriangles':len(I),'vertices':len(a),'triangles':len(k),'warmPanelTriangles':8,'lampWidth':.73,'bounds':[a.min(0).tolist(),a.max(0).tolist()],'existingSourceComponents':[0,24,128,200],'newRuntimeLights':0}
 return a,b,d,k,report
if __name__=='__main__':
 p,n,c,i=parse('Lantern-original.glb');a,b,d,k,r=build_lantern(p,n,c,i);write_glb('SmartLantern-focal.glb',a,b,d,k);Path('smart-lantern-source-report.json').write_text(json.dumps(r,indent=2));print(r)
