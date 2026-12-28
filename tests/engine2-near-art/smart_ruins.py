import struct,json,numpy as np,collections,hashlib,math
from pathlib import Path
def parse(file):
 b=Path(file).read_bytes();l,k=struct.unpack_from('<II',b,12);j=json.loads(b[20:20+l]);bin=b[28+l:];p=j['meshes'][0]['primitives'][0]
 def a(i):
  ac=j['accessors'][i];v=j['bufferViews'][ac['bufferView']];d={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[ac['componentType']];n={'SCALAR':1,'VEC3':3,'VEC4':4}[ac['type']];off=v.get('byteOffset',0)+ac.get('byteOffset',0);a=np.frombuffer(bin,d,count=ac['count']*n,offset=off).reshape((ac['count'],n));return a
 return a(p['attributes']['POSITION']),a(p['attributes']['NORMAL']),a(p['attributes']['COLOR_0']),a(p['indices']).reshape(-1,3)
def components(P,I):
 parent=list(range(len(P)))
 def root(a):
  while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
  return a
 def unite(a,b):
  a,b=root(a),root(b)
  if a!=b:parent[b]=a
 coords={}
 for i,p in enumerate(P):
  key=tuple(np.round(p,5))
  if key in coords:unite(i,coords[key])
  else:coords[key]=i
 for a,b,c in I:unite(int(a),int(b));unite(int(a),int(c))
 groups=collections.defaultdict(list)
 for k,t in enumerate(I):groups[root(int(t[0]))].append(k)
 return list(groups.values())

# One source model, three nested deterministic damage masks. Prebuild geometry,
# not simulation. No runtime collider or nav data.
DAMAGE={'light':1.00,'medium':.42,'strong':-.23}
def make_ruin(P,N,C,I,R,role):
 cfg=DAMAGE[role];rng=np.random.default_rng(7441)
 if C.shape[1]==3:C=np.column_stack((C,np.ones(len(C))))
 groups=components(P,I);positions=[];normals=[];colors=[];indices=[]
 retained=0;roofKept=roofLost=debrisN=0;caps=0;panels=0
 def field(x,z):
  return x/2.48+z/2.18+.12*math.sin(x*7.4+z*4.1)+.09*math.sin(z*9-x*3)
 def add(v,n,c,ii):
  i=len(positions);positions.extend(v.tolist());normals.extend(n.tolist());colors.extend(c.tolist());indices.extend((ii+i).tolist())
 def tint(v,c,weather=1):
  c=c.copy();r,g,b=c[:,:3].T
  warm=(r>g*1.32)&(r>b*1.18)
  shade=.76+.16*np.clip(v[:,1]/3,0,1)+.04*np.sin(v[:,0]*8+v[:,2]*5)
  c[:,:3]*=shade[:,None]*weather
  # Age lacquer, lower beams and damp roof seam in the existing vertex pigments.
  c[warm,:3]=c[warm,:3]*np.array([.82,.91,.93])
  moss=(v[:,1]<.87)&(np.sin(v[:,0]*4.2+v[:,2]*7)>.2)
  if moss.any():c[moss,:3]=c[moss,:3]*.70+np.array([.12,.19,.045])*.30
  roofMoss=(v[:,1]>3.0)&(np.sin(v[:,0]*2.4+v[:,2]*4.1)>.78)&(abs(v[:,2])>1.0)
  if roofMoss.any():c[roofMoss,:3]=c[roofMoss,:3]*.75+np.array([.12,.21,.03])*.25
  return np.clip(c,0,1)
 def copy(ids,mat=None,shift=None,weather=1):
  nonlocal retained
  tri=I[np.asarray(ids)];v,inv=np.unique(tri.ravel(),return_inverse=True);p=P[v].astype(float);n=N[v].astype(float);col=C[v].astype(float)
  if mat is not None:
   center=p.mean(0);p=(p-center)@mat.T+center
   n=n@np.linalg.inv(mat)
   n/=np.linalg.norm(n,axis=1)[:,None]
  if shift is not None:p+=shift
  add(p,n,tint(p,col,weather),inv.reshape(-1,3));retained+=len(ids)
 def face(points,want,color):
  p=np.asarray(points,dtype=float);n=np.asarray(want,dtype=float);n/=np.linalg.norm(n);ii=[]
  for j in range(1,len(p)-1):
   a,b,c=0,j,j+1
   if np.dot(np.cross(p[b]-p[a],p[c]-p[a]),n)<0:b,c=c,b
   if np.linalg.norm(np.cross(p[b]-p[a],p[c]-p[a]))>1e-8:ii.append([a,b,c])
  if not ii:return
  col=np.repeat(np.array([color],dtype=float),len(p),axis=0)
  add(p,np.repeat(n[None,:],len(p),axis=0),tint(p,col),np.asarray(ii,dtype=int))
 def box_segment(ids,scale,rz,rx,dest):
  tri=I[np.asarray(ids)];v=np.unique(tri.ravel());p=P[v].astype(float);center=p.mean(0)
  Rz=np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]])
  Rx=np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]])
  m=Rx@Rz@np.diag(scale)
  moved=(p-center)@m.T+center
  # grounded on foundation / original house ground inside reserved footprint.
  shift=np.array([dest[0],dest[1],dest[2]])-np.array([moved[:,0].mean(),moved[:,1].min(),moved[:,2].mean()])
  copy(ids,m,shift,.88)
 def stats(ids):
  ix=np.unique(I[ids].ravel());p=P[ix];return p.mean(0),p.min(0),p.max(0),C[ix,:3].mean(0)
 groups=sorted(groups,key=lambda q:q[0]);roof=[];rim=[];beam=[];tiles=[];removed=[]
 for ids in groups:
  mid,mn,mx,rgb=stats(ids);x,y,z=mid
  if len(ids)==478 and y>3.1:roof=ids;continue
  if ids[0]==48:continue # replace solid plaster core with opened, thin original envelope
  if mx[1]<.51:copy(ids);continue
  if y<2.81:
   if ids[0] in [180,192,632,644]:beam.append(ids)
   # Original complete frame remains except in the single damage corner.
   if field(x,z)<cfg or (mx[1]<.68):
    if role!='light' and len(ids)>40 and field(x,z)>.05:continue
    copy(ids)
   elif mx[1]-mn[1]>1.8 and mx[0]-mn[0]<.35 and mx[2]-mn[2]<.35:
    removed.append(ids)
    # Short broken standing post, with original material and full base.
    height=.28 if role=='strong' else .53 if role=='medium' else .73
    mat=np.diag([1,height,1]);pivot=mid
    newY=(mn[1]-pivot[1])*height+pivot[1];copy(ids,mat,np.array([0,mn[1]-newY,0]),.84)
   continue
  if y>2.8 and (rgb[2]>rgb[0]*1.6 or (rgb[2]>.12 and rgb[2]>rgb[1])):tiles.append(ids)
  if field(x,z)<cfg:
   # Omit tiny high-density ornate rim parts in stronger collapse; retain
   # main roof silhouette and blue tiles, select structural detail first.
   if role=='strong' and len(ids)>70:continue
   if role=='medium' and len(ids)>70 and field(x,z)>-.6:continue
   copy(ids)
  elif y>2.8 and len(ids)<=32:removed.append(ids)
 # Open interior: planar plaster from exact source wall extents. Jagged broken
 # wall tops only on the damaged corner, others maintain full original envelope.
 y0=.44;y1=2.82;wallColor=(.66,.50,.28,1.)
 def wall(axis,side):
  nonlocal panels
  fixed=side*(1.8 if axis=='x' else 1.55);lo,hi=(-1.55,1.55) if axis=='x' else(-1.8,1.8)
  count=8;ed=np.linspace(lo,hi,count+1)
  def point(u,y):
   return (fixed,y,u) if axis=='x' else (u,y,fixed)
  norm=(side,0,0) if axis=='x' else (0,0,side)
  for i,(a,b) in enumerate(zip(ed[:-1],ed[1:])):
   x,z=(fixed,(a+b)/2) if axis=='x' else ((a+b)/2,fixed)
   d=field(x,z)-cfg
   if d<-.12:ha=hb=y1
   elif d>.55:ha=hb=.49 if role=='strong' else .84+.14*math.sin(i*2.3)
   else:
    ha=max(.58,y1*(.62+.21*math.sin(i*5+side)));hb=max(.58,y1*(.61+.16*math.sin(i*4+side)))
   if ha<y0+.08 and hb<y0+.08:continue
   face([point(a,y0),point(b,y0),point(b,hb),point(a,ha)],norm,wallColor);panels+=1
   if ha!=y1 or hb!=y1:
    # Authentic cut thickness at broken edge (about 6cm equivalent).
    aa=np.array(point(a,ha));bb=np.array(point(b,hb));shift=np.array(norm)*-.075
    face([aa,bb,bb+shift,aa+shift],(0,1,0),(.42,.31,.17,1))
 for ax in ['x','z']:
  for side in [-1,1]:wall(ax,side)
 # Main connected roof: coherent mask at triangle centroids, jagged open break.
 keep=[];lost=[];edges={}
 for j in roof:
  tri=I[j];p=P[tri];mid=p.mean(0)
  target=keep if field(mid[0],mid[2])<cfg else lost;target.append(j)
  for k in range(3):
   a0=tuple(np.round(p[k],5));b0=tuple(np.round(p[(k+1)%3],5));edge=tuple(sorted([a0,b0]));edges.setdefault(edge,[]).append(j)
 if keep:copy(keep);roofKept=len(keep);roofLost=len(lost)
 ks=set(keep);ls=set(lost)
 for edge,ts in edges.items():
  if not any(t in ks for t in ts) or not any(t in ls for t in ts):continue
  a,b=np.asarray(edge[0]),np.asarray(edge[1]);n=np.cross(b-a,[0,-.075,0]);
  if np.linalg.norm(n)<1e-7:continue
  face([a,b,b-[0,.075,0],a-[0,.075,0]],n,(.065,.04,.028,1));caps+=1
 # Exposed under-roof structural members reused from actual lower crossbeam.
 if beam:
  for i in range(3 if role=='light' else 4):
   # diagonal along roof slope from ridge to damaged front eaves; same
   # source bar, restrained width and end height. No suspended debris.
   q=beam[0];ang=-.46-.04*i
   box_segment(q,[.62,.68,.75],ang,.12,(.60+i*.36,2.56,.40+i*.32))
 # Removed roof tiles and broken posts lie on the foundation, not outside it.
 debris=[q for q in removed if len(q)<=32]
 debris=debris[:(5 if role=='light' else 10 if role=='medium' else 14)]
 for i,q in enumerate(debris):
  dest=(.42+(i%4)*.34,.46+(i%3)*.04,.37+(i//4)*.33)
  box_segment(q,[.55,.55,.55],.45+i*.42,.30-.2*(i%3),dest);debrisN+=1
 p=np.asarray(positions,dtype=np.float32);n=np.asarray(normals,dtype=np.float32);c=np.asarray(colors,dtype=np.float32);ii=np.asarray(indices,dtype=np.uint32)
 # Fit exactly inside original ruin's bounding footprint and height. Original
 # strategic asset placement and render transform therefore stay untouched.
 center=(R.max(0)+R.min(0))*.5;center[1]=R.min(0)[1]
 lo=p.min(0);hi=p.max(0);span=hi-lo;target=R.max(0)-R.min(0)
 # Uniform horizontal scaling, vertical fit recorded separately, within source old bounds.
 h=min(target[0]/span[0],target[2]/span[2])*.98;y=target[1]/span[1]*.98
 F=np.array([h,y,h]);pc=(lo+hi)*.5;pc[1]=lo[1]
 p=(p-pc)*F+center;n=n/F;n/=np.linalg.norm(n,axis=1)[:,None]
 rep={'role':role,'vertices':len(p),'triangles':len(ii),'retainedSourceTriangles':retained,'roofRetained':roofKept,'roofRemoved':roofLost,'debrisComponents':debrisN,'fractureCaps':caps,'wallPanels':panels,'fitScale':F.tolist(),'bounds':[p.min(0).tolist(),p.max(0).tolist()],'originalRuinTriangles':1572}
 return p.astype(np.float32),n.astype(np.float32),c.astype(np.float32),ii,rep

def write_glb(filename,p,n,c,i):
 # One pigment-only body; no added texture, no extra primitive/batch by material.
 arrays=[p.astype('<f4'),n.astype('<f4'),c.astype('<f4'),i.astype('<u4').ravel()]
 views=[];accessors=[];buf=bytearray()
 for j,a in enumerate(arrays):
  while len(buf)%4:buf.append(0)
  views.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes,'target':34963 if j==3 else 34962})
  buf.extend(a.tobytes())
  q={'bufferView':j,'componentType':5125 if j==3 else 5126,'count':len(a),'type':'SCALAR' if j==3 else 'VEC4' if j==2 else 'VEC3'}
  if j==0:q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  accessors.append(q)
 d={'asset':{'version':'2.0','generator':'LAST CITY static Smart Ruins lab'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'SmartRuin_body','mesh':0}],'meshes':[{'name':'SmartRuin_body','primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'indices':3,'material':0}]}],'materials':[{'name':'LC pigment','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.85}}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors}
 j=json.dumps(d,separators=(',',':')).encode();j+=b' ' *((4-len(j)%4)%4);buf+=b'\0'*((4-len(buf)%4)%4)
 total=12+8+len(j)+8+len(buf)
 Path(filename).write_bytes(struct.pack('<III',0x46546c67,2,total)+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf)
if __name__=='__main__':
 P,N,C,I=parse('House1-original.glb');R,_,_,_=parse('Temple1_Ruin-original.glb');results=[]
 for role in DAMAGE:
  p,n,c,i,r=make_ruin(P,N,C,I,R,role);write_glb('SmartRuin-'+role+'.glb',p,n,c,i);results.append(r)
 Path('smart-ruins-prototype-report.json').write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
