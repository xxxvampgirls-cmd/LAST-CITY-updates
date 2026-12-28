"""Native project crag/peak authored silhouette, layered erosion and shared LOD charting."""
import bpy, numpy as np, pathlib,struct,json,math
from mathutils import Vector,kdtree
p=pathlib.Path(__file__).resolve().parent
def load(name):
 b=(p/(name.title()+'1.glb')).read_bytes();size=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+size]);d=b[28+size:]
 def v(i,typ,n):return np.frombuffer(d,dtype=typ,count=j['accessors'][i]['count']*n,offset=j['bufferViews'][i]['byteOffset']).reshape(-1,n)
 P,C,I=v(0,'<f4',3),v(2,'<f4',3),v(3,'<u2',1).reshape(-1,3)
 Q=[];lookup={};idx=[]
 for x in P:
  k=tuple(np.round(x,5))
  if k not in lookup:lookup[k]=len(Q);Q.append(x.tolist())
  idx.append(lookup[k])
 return np.array(Q),np.array(idx)[I],P,C
def normals(P,I):
 n=np.zeros_like(P);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
 for k in range(3):np.add.at(n,I[:,k],f)
 return n/np.linalg.norm(n,axis=1)[:,None]
def tess(P,I):
 N=normals(P,I);lo=P.min(0);hi=P.max(0);span=max(hi[0]-lo[0],hi[2]-lo[2]);H=hi[1]-lo[1];out=P.tolist();outF=[];edges={}
 def mid(a,b):
  k=tuple(sorted([int(a),int(b)]))
  if k in edges:return edges[k]
  x,y=P[a],P[b];n,m=N[a],N[b];q=(x+y)*.5;L=np.linalg.norm(y-x)
  # Controlled Phong projection plus an asymmetric eroded strata relief.
  # Horizontal bedding follows the local rock, never the placement.
  s=-.50*(np.dot(q-x,n)*n+np.dot(q-y,m)*m)
  d=np.linalg.norm(s);s*=min(1,L*.10/(d+1e-9))
  if q[1]>.02:
   v=(n+m);v/=np.linalg.norm(v)+1e-9;v[1]*=.30
   r=(q-lo)/(hi-lo);phase=r[1]*20.8+r[0]*2.7-r[2]*1.8
   bed=.50*math.sin(phase)+.25*math.sin(phase*2.13+1.4)+.15*math.sin(9*r[0]+7*r[2])
   s+=v*span*.035*bed*min(1,L/(span*.20))
  else:s=np.zeros(3)
  q=np.clip(q+s,lo,hi);edges[k]=len(out);out.append(q.tolist());return edges[k]
 for a,b,c in I:
  u,v,w=mid(a,b),mid(b,c),mid(c,a);outF.extend([[a,u,w],[u,b,v],[w,v,c],[u,v,w]])
 return np.array(out),np.array(outF)
def meshobj(name,P,I):
 m=bpy.data.meshes.new(name);m.from_pydata(P.tolist(),[],I.tolist());m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return o
def decimate(P,I,target):
 o=meshobj('rock middle LOD',P,I);bpy.context.view_layer.objects.active=o;o.select_set(True)
 m=o.modifiers.new('strata budget','DECIMATE');m.ratio=target/len(I);m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=m.name)
 o.data.calc_loop_triangles();P2=np.array([v.co[:] for v in o.data.vertices]);I2=np.array([f.vertices[:] for f in o.data.loop_triangles])
 bpy.data.objects.remove(o,do_unlink=True);return P2,I2
for name in ['crag','peak']:
 P,I,rawP,rawC=load(name);lo=rawP.min(0);hi=rawP.max(0);H=hi[1]-lo[1];span=max(hi[0]-lo[0],hi[2]-lo[2]);P1,I1=tess(P,I)
 P2,I2=decimate(P1,I1,208)
 # Keep every LOD's exact original visual envelope and original ground anchor.
 P2=(P2-P2.min(0))/(P2.max(0)-P2.min(0))*(hi-lo)+lo
 k=kdtree.KDTree(len(rawP))
 for j,x in enumerate(rawP):k.insert(Vector(x.tolist()),j)
 k.balance()
 out={q:[] for q in ['positions','normals','colors','uvs','levels']};out['bounds']=[lo.tolist(),hi.tolist()]
 for j,(X,F) in enumerate([(P1,I1),(P2,I2),(P,I)]):
  N=normals(X,F);M={};ids=[]
  for face in F:
   n=N[face].mean(0);plane=int(np.argmax(np.abs(n)))
   for i in face:
    key=(int(i),plane)
    if key not in M:
     M[key]=len(out['positions'])//3;x,y,z=(X[i]-lo)/span;yy=(X[i,1]-lo[1])/H
     # Continuous bedding along y; planar chart per dominant face, with gutter.
     u,v=[(z,yy),(x,z),(x,yy)][plane];out['uvs'] += [.025+.95*u,.025+.95*v]
     near=k.find_n(Vector(X[i].tolist()),6);w=np.array([1/(.08+q[2])**2 for q in near]);cc=np.array([rawC[q[1]] for q in near]);base=(cc*w[:,None]).sum(0)/w.sum()
     # Mineral undertones, not a blanket recolor; retain native blue-grey.
     bed=.006*math.sin(yy*19.5+x*2.2-z*.7);tone=np.array([.205,.220,.235]) + bed
     c=np.clip(.55*base+.45*tone,.06,.5)
     out['positions']+=X[i].tolist();out['normals']+=N[i].tolist();out['colors']+=c.tolist()
    ids.append(M[key])
  out['levels'].append(ids)
 out['levels'].append(out['levels'][-1])
 (p/(name+'-sculpt.json')).write_text(json.dumps(out,separators=(',',':')))
 print(name,len(out['positions'])//3,[len(q)//3 for q in out['levels']],flush=True)
