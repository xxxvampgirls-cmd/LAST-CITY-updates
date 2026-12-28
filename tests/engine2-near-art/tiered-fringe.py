"""Budgeted leaf cluster alpha cards on the actual sculpted native crowns.
No new scene meshes/instances. Exact original bounds, original-index budget.
"""
import pathlib,json,math,numpy as np
p=pathlib.Path(__file__).resolve().parent
def normalize(v):return v/(np.linalg.norm(v)+1e-10)
for name,fn in [('sakura','sakura-tiered-uv.json'),('maple','maple-tiered.json')]:
 d=json.loads((p/fn).read_text());P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3);lo,hi=np.array(d['bounds'])
 if 'uvs' not in d:d['uvs']=[.75,.5]*len(P)
 # choose exterior pixels to give leaf silhouette; no procedural new tree.
 rng=np.random.default_rng(20261228+(0 if name=='sakura' else 19))
 newLevels=[];counts=[]
 for level,(ids,budget) in enumerate(zip(d['levels'],d['oldTriangles'])):
  maxCards=min([175,150,85,0][level],(budget-len(ids)//3)//2)
  if not maxCards:newLevels.append(ids);counts.append(0);continue
  ids2=np.unique(ids);leaf=ids2[C[ids2,0]>.27]
  # avoid repeated chart-cut vertices
  _,unique=np.unique(np.round(P[leaf],4),axis=0,return_index=True);leaf=leaf[unique]
  q=P[leaf];n=N[leaf]
  # radial exterior and upward surfaces; select using greedy farthest coverage.
  center=np.array([(lo[0]+hi[0])*.5,(lo[1]+hi[1])*.61,(lo[2]+hi[2])*.5])
  r=q-center;rr=np.linalg.norm(r,axis=1);direction=r/(rr[:,None]+1e-6)
  outer=np.sum(direction*n,axis=1)>.05
  leaf=leaf[outer];q=q[outer];n=n[outer]
  assert len(leaf)>maxCards
  chosen=[];dist=np.full(len(leaf),1e10)
  for j in range(maxCards*2):
   if len(chosen)>=maxCards:break
   if j==0:k=int(np.argmax(q[:,1]))
   else:k=int(np.argmax(dist*(.85+.15*rng.random(len(dist)))))
   if dist[k]<1e-8:break
   dist=np.minimum(dist,np.sum((q-q[k])**2,axis=1));dist[k]=0
   pos=q[k];norm=normalize(n[k]);up=np.array([0.,1.,0.]);u=normalize(np.cross(up,norm))
   if np.linalg.norm(u)<.5:u=normalize(np.cross(np.array([1.,0.,0.]),norm))
   v=normalize(np.cross(norm,u))
   angle=rng.uniform(-math.pi,math.pi);u2=u*math.cos(angle)+v*math.sin(angle);v2=-u*math.sin(angle)+v*math.cos(angle)
   # Cards mostly tangent to crown; slight outward pivot produces fine silhouette.
   width=rng.uniform(.54,.78);height=rng.uniform(.44,.66);off=rng.uniform(.09,.20)
   # Rootward edge crosses the surface, tips lift just outside it.
   c=pos+norm*off;tip=normalize(v2+norm*rng.uniform(.2,.65))
   verts=[c-u2*width*.5-tip*height*.45,c+u2*width*.5-tip*height*.45,c+u2*width*.5+tip*height*.55,c-u2*width*.5+tip*height*.55]
   verts=np.clip(verts,lo,hi)
   if min(np.linalg.norm(np.cross(verts[1]-verts[0],verts[2]-verts[0])),np.linalg.norm(np.cross(verts[2]-verts[0],verts[3]-verts[0])))<1e-5:continue
   cardnorm=normalize(np.cross(verts[1]-verts[0],verts[2]-verts[0]));cardnorm=normalize(.60*norm+.40*cardnorm)
   start=len(d['positions'])//3
   # Scale palette from underlying native foliage gently to avoid stickers.
   col=np.clip(C[leaf[k]]*np.array([1.04,1.12,1.10]),0,1)
   # Texture is colored; vertex pigment retains ambient shade but avoids doubling chroma.
   if name=='sakura':col=col*.52+np.array([.95,.87,.91])*.48
   else:col=col*.48+np.array([.93,.83,.68])*.52
   # Sprig occupies right half; v is bottom-up, preserve neutral bark stripe.
   u0,u1=.52,.98
   v0,v1=(.61,.98) if name=='sakura' else (.02,.39)
   for z,uv in zip(verts,[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]):
    d['positions']+=z.tolist();d['normals']+=cardnorm.tolist();d['colors']+=col.tolist();d['uvs']+=list(uv)
   chosen.append([start,start+1,start+2,start,start+2,start+3])
  result=ids+[x for a in chosen for x in a]
  assert len(result)//3<=budget
  counts.append(len(chosen));newLevels.append(result)
 d['levels']=newLevels;d['fringeCards']=counts
 assert len(d['positions'])//3<6558
 (p/(name+'-tiered-fringe.json')).write_text(json.dumps(d,separators=(',',':')))
 print(name,'cards',counts,'vertices',len(d['positions'])//3,'triangles',[len(a)//3 for a in newLevels],flush=True)
