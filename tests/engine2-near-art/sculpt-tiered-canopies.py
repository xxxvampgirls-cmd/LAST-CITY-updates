"""Private, deterministic sculpt of project-supplied tree assets; no exported standalone source GLB."""
import bpy, json, struct, pathlib, numpy as np, math
from mathutils import Vector, kdtree, noise
p=pathlib.Path(__file__).resolve().parent

def src(name):
 b=(p/(name.title()+'1.glb')).read_bytes(); size=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+size]);data=b[28+size:]
 def v(i,dtype,n): return np.frombuffer(data,dtype=dtype,count=j['accessors'][i]['count']*n,offset=j['bufferViews'][i]['byteOffset']).reshape(-1,n)
 return v(0,'<f4',3),v(2,'<f4',3),v(3,'<u2',1).reshape(-1,3)

def obj(name, pos, faces):
 m=bpy.data.meshes.new(name);m.from_pydata(pos,[],faces);m.update()
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);return o
def make_part(name,P,I):
 lookup={}; pp=[]; ii=[]
 for f in I:
  face=[]
  for id in f:
   v=P[id]; k=tuple(np.round(v,5))
   if k not in lookup:lookup[k]=len(pp);pp.append(v.tolist())
   face.append(lookup[k])
  if len(set(face))==3:ii.append(face)
 return obj(name,pp,ii)
def apply(o,m):
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier=m.name);o.select_set(False)
def clone(o,name):
 r=o.copy();r.data=o.data.copy();r.name=name;bpy.context.collection.objects.link(r);return r
def decimate(o,target):
 o.data.calc_loop_triangles(); n=len(o.data.loop_triangles)
 if n>target:
  m=o.modifiers.new('budget decimation','DECIMATE');m.ratio=target/n;m.use_collapse_triangulate=True;apply(o,m)
 o.data.update();o.data.calc_loop_triangles()
def bounds(o):
 a=np.array([v.co[:] for v in o.data.vertices]);return a.min(0),a.max(0)
def fit(o,lo,hi):
 x,y=bounds(o)
 for v in o.data.vertices:
  v.co=Vector(((np.array(v.co[:])-x)/(y-x)*(hi-lo)+lo).tolist())
 o.data.update()
def sculpt(name,old):
 P,C,I=src(name);leaf=C[I].mean(axis=1)[:,0]>.27
 F=I[leaf];T=I[~leaf]
 crown=make_part('crown',P,F);trunk=make_part('trunk',P,T)
 lo,hi=bounds(crown)
 # Individual original crown lobes retain their anchors, but leave breathing
 # space between branches instead of fusing into one solid cotton-candy mass.
 links=[[] for v in crown.data.vertices]
 for e in crown.data.edges:
  a,b=e.vertices;links[a].append(b);links[b].append(a)
 seen=set();rng=np.random.default_rng(20261228+(name=='maple'))
 for i in range(len(links)):
  if i in seen:continue
  stack=[i];seen.add(i);ids=[]
  while stack:
   j=stack.pop();ids.append(j)
   for u in links[j]:
    if u not in seen:seen.add(u);stack.append(u)
  V=np.array([crown.data.vertices[j].co[:] for j in ids]);cen=V.mean(0)
  # Broader and flatter tiers, irregular scale to keep an organic silhouette.
  mul=np.array([rng.uniform(.80,.91),rng.uniform(.66,.80),rng.uniform(.80,.91)])
  for j,x in zip(ids,V):crown.data.vertices[j].co=Vector((cen+(x-cen)*mul).tolist())
 crown.data.update()
 m=crown.modifiers.new('intersecting crown union','REMESH');m.mode='VOXEL';m.voxel_size=.050;m.use_smooth_shade=True;apply(crown,m)
 m=crown.modifiers.new('broad organic folds','SMOOTH');m.factor=.65;m.iterations=3;apply(crown,m)
 for v in crown.data.vertices:
  x=v.co.copy();n=v.normal.copy()
  # low-frequency lobes plus a tiny botanical unevenness; not separate spheres.
  f=.026*noise.fractal(x*5.9,1.2,2.0,2)+.011*noise.noise_vector(x*14.3)[0]
  v.co+=n*f
 crown.data.update();fit(crown,lo,hi)
 # Color fields derive from original project pigments, broaden transitions over the crown.
 def nearest(points,cols):
  k=kdtree.KDTree(len(points))
  for i,x in enumerate(points):k.insert(Vector(x.tolist()),i)
  k.balance()
  def color(x,n,leaf):
   near=k.find_n(x,12 if leaf else 5); w=np.array([1/(.09+q[2])**2 for q in near]); cc=np.array([cols[q[1]] for q in near]); c=(cc*w[:,None]).sum(0)/w.sum()
   if leaf:
    y=(x.y-lo[1])/(hi[1]-lo[1]); g=.5+.5*noise.noise(x*1.7); q=.5+.5*noise.noise(x*10.3)
    if name=='sakura':
     tint=np.array([.91,.26,.43])*(1-y*.3)+np.array([.98,.55,.59])*(y*.3)
    else:tint=np.array([.74,.07,.015])*(1-y*.55)+np.array([.98,.26,.026])*(y*.55)
    c=(.53*c+.47*tint)*(.88+.17*y+.08*g+.075*q)
   return np.clip(c,0,1).tolist()
  return color
 fidx=np.unique(F);tidx=np.unique(T);fc=nearest(P[fidx],C[fidx]);tc=nearest(P[tidx],C[tidx])
 pos=[];norm=[];col=[];levels=[];details=[]
 for level,target in enumerate(old):
  t=clone(trunk,'trunk'+str(level)); c=clone(crown,'crown'+str(level))
  # keep basal stem and branches full detail except in the distant LOD.
  trunk_budget=[len(T),min(len(T),400),min(len(T),260),min(len(T),160)][level]
  decimate(t,trunk_budget);tn=len(t.data.loop_triangles)
  total_budget=target if level==3 else int(target*.78)
  decimate(c,max(80,total_budget-tn));fit(c,lo,hi);c.data.calc_loop_triangles()
  ix=[]
  for o,fun,isleaf in [(t,tc,False),(c,fc,True)]:
   start=len(pos)//3
   # Mesh vertex normals, not individual flat polygon normals.
   for v in o.data.vertices:
    n=v.normal.normalized();n=n if n.length>.9 else Vector((0,1,0))
    pos.extend(v.co[:]);norm.extend(n[:]);col.extend(fun(v.co,n,isleaf))
   ix.extend(start+j for f in o.data.loop_triangles for j in f.vertices)
  levels.append(ix);details.append({'trunk':tn,'crown':len(c.data.loop_triangles),'bounds':[x.tolist() for x in bounds(c)]})
  for o in [t,c]:bpy.data.objects.remove(o,do_unlink=True)
 result={'positions':pos,'normals':norm,'colors':col,'levels':levels,'bounds':[P.min(0).tolist(),P.max(0).tolist()],'oldTriangles':old,'details':details}
 # Output in original local glTF axes; the runtime maps to the extracted mesh's actual basis.
 (p/(name+'-tiered.json')).write_text(json.dumps(result,separators=(',',':')))
 print('SCULPT',name, len(pos)//3, [len(a)//3 for a in levels], details,flush=True)
 for o in [trunk,crown]:bpy.data.objects.remove(o,do_unlink=True)
for name,old in [('sakura',[2376,1988,1226,570]),('maple',[2376,1970,1212,608])]:sculpt(name,old)
