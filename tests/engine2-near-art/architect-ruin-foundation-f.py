"""Second ruin candidate: retain original House1 architecture, selectively collapse front-west roof.
Single visual-only mesh, source ruin footing and exact bounds, existing shared fortress trim UV."""
import numpy as np, math, json, collections, hashlib
from pathlib import Path
from smart_ruins import parse,components
from smart_ruins_trim import write_uv_glb

P,N,C,I=parse('House1-original.glb')
R,RN,RC,RI=parse('Temple1_Ruin-original.glb')
minR,maxR=R.min(0),R.max(0)
groups={g[0]:g for g in sorted(components(P,I),key=lambda g:g[0])}
rg={g[0]:g for g in sorted(components(R,RI),key=lambda g:g[0])}
positions=[];normals=[];colors=[];uvs=[];indices=[];stats=collections.Counter()
sourceRetained=0
# Keep existing footing at exact original dimensions; fit House1 above it.
# Highest point 4.55732775 (original east ridge ornament).
F=np.array([.817,.0,.832],float); F[1]=(float(maxR[1])-.42)/(float(P[np.unique(I[groups[3082]].ravel()),1].max())-.44)
A=np.array([0.,.42-.44*F[1],0.])
rng=np.random.default_rng(90421)
SUPPORTS=[(-1.20,-1.02,.62,.54), (1.23,-1.06,.60,.55), (1.23,1.01,.66,.53), (-1.17,1.05,.58,.51)]
SLOTS={'roof':0,'wood':1,'stone':2,'plaster':3,'gold':4}
def tint(p,color,kind):
 c=np.array(color,dtype=float).copy()
 if c.shape[-1]==3:c=np.r_[c,1.]
 y=p[1];v=.78+.22*min(1,y/.85)+.065*math.sin(p[0]*4.7+p[2]*6.3)+.035*math.sin(p[0]*8.2-p[2]*9.1)
 c[:3]*=v
 # moss at foot of exposed wall/stone and damp outer roof
 m=max(0.,math.sin(p[0]*5.1+p[2]*6.7)-.37)
 if kind in ('stone','wood','plaster') and y<.52:
  w=m*.68*(1-min(1,y/.65));c[:3]=c[:3]*(1-w)+np.array([.105,.16,.027])*w
 if kind=='roof':
  w=max(0.,math.sin(p[0]*3.2-p[2]*2.7)-.48)*.40
  c[:3]=c[:3]*(1-w)+np.array([.08,.13,.026])*w
 return np.clip(c,0,1)
def add_tri(points,n,col,kind):
 p=np.array(points,float);n=np.array(n,float)
 n/=np.linalg.norm(n,axis=1)[:,None]
 cross=np.cross(p[1]-p[0],p[2]-p[0])
 if np.linalg.norm(cross)<1e-9: return
 assert np.dot(cross,n.mean(0))>0,('inverted',kind,p.tolist(),n.tolist())
 col=np.array(col,float)
 if col.ndim==1:col=np.repeat(col[None,:],3,axis=0)
 k=len(positions);positions.extend(p);normals.extend(n);colors.extend([tint(x,c,kind) for x,c in zip(p,col)])
 slot=SLOTS[kind];nn=np.abs(n.mean(0))
 # Keep roof tiles aligned to x,z; walls are x/y or z/y; other surfaces project planar.
 a,b=(0,2) if kind=='roof' or nn[1]>max(nn[0],nn[2]) else ((2,1) if nn[0]>=nn[2] else (0,1))
 roofzone=abs(p.mean(0)[0])/2.0 > abs(p.mean(0)[2])/1.5
 for x in p:
  if slot==4:uvs.append([.994,.006]);continue
  u=np.clip((x[a]+2.225)/4.45 if a!=1 else x[a]/2.45,.02,.98)
  v=np.clip((x[b]+1.975)/3.95 if b==2 else ((x[b]+2.225)/4.45 if b==0 else x[b]/2.45),.02,.98)
  if kind=='roof':
   # Tile channels parallel to downhill direction, ridge runs across tile columns.
   crossaxis,longaxis=(2,0) if roofzone else (0,2)
   span=(3.95 if crossaxis==2 else 4.45)
   u=np.clip(x[crossaxis]/span+.5,.02,.98)
   v=np.clip(.1+.76*abs(x[longaxis])/(2.225 if longaxis==0 else 1.975),.02,.98)
  if kind=='stone' and nn[1]<.8:
   # Lower course will conform vertically to slope. Reserve ample atlas space
   # for anticipated ~20 world-unit drop (not just authored .16 local height).
   center=min(SUPPORTS,key=lambda q:(p.mean(0)[0]-q[0])**2+(p.mean(0)[2]-q[1])**2)
   coord=center[0] if a==0 else center[1]
   u=np.clip(.5+(x[a]-coord)/1.52,.04,.96)
   v=.85-.54*np.clip(x[1],0,.16)/.16 if x[1]<=.16 else .31-.22*np.clip((x[1]-.16)/.26,0,1)
  if kind=='wood' and nn[1]>.65:
   # End grain small UV patch; longitudinal grain uses standard mapped side.
   u=.25+u*.2;v=.3+v*.20
  uvs.append([slot%2*.5+.012+u*.476,1-(slot//2*.5+.012+v*.476)])
 indices.append([k,k+1,k+2]);stats[kind]+=1
def face(points,want,kind,color):
 p=np.asarray(points,float);n=np.asarray(want,float);n=n/np.linalg.norm(n)
 for j in range(1,len(p)-1):
  q=p[[0,j,j+1]]
  cr=np.cross(q[1]-q[0],q[2]-q[0])
  if np.linalg.norm(cr)<1e-9:continue
  if np.dot(cr,n)<0:q=q[[0,2,1]];cr=-cr
  fn=cr/np.linalg.norm(cr)
  add_tri(q,np.repeat(fn[None,:],3,axis=0),color,kind)
def house(ids,kind,local=lambda q:q,transform=None):
 global sourceRetained
 for j in ids:
  ix=I[j];p=P[ix].astype(float);n=N[ix].astype(float)
  if transform is not None:
   M,shift=transform;p=p@M.T+shift;n=n@np.linalg.inv(M)
  p=p*F+A;n=n/F;co=C[ix].astype(float)
  if kind=='roof':co[:,:3]=co[:,:3]*.88+np.array([.052,.061,.074])
  if kind=='wood':co[:,:3]=co[:,:3]*.65+np.array([.072,.041,.020])
  if kind=='plaster':co[:,:3]=co[:,:3]*.65+np.array([.115,.10,.07])
  add_tri(p,n,co,kind);sourceRetained+=1
def box(a,b,kind,color): # aligned local fitted coordinates
 x,y,z=a;u,v,w=b
 for pts,n in [([(x,y,z),(x,v,z),(x,v,w),(x,y,w)],(-1,0,0)), ([(u,y,z),(u,y,w),(u,v,w),(u,v,z)],(1,0,0)), ([(x,y,z),(u,y,z),(u,y,w),(x,y,w)],(0,-1,0)), ([(x,v,z),(x,v,w),(u,v,w),(u,v,z)],(0,1,0)), ([(x,y,z),(x,v,z),(u,v,z),(u,y,z)],(0,0,-1)), ([(x,y,w),(u,y,w),(u,v,w),(x,v,w)],(0,0,1))]:face(pts,n,kind,color)
def timber(a,b,width,depth=None,kind='wood',color=(.24,.098,.040,1)):
 # closed, splinterable beam between endpoints; both endpoints on structure or footprint
 a,b=np.array(a,float),np.array(b,float);d=b-a;u=d/np.linalg.norm(d)
 ref=np.array([0.,1.,0.]) if abs(u[1])<.88 else np.array([0.,0.,1.])
 e=np.cross(u,ref);e/=np.linalg.norm(e);f=np.cross(u,e);depth=width if depth is None else depth
 corners=[e*width*.5+f*depth*.5, -e*width*.5+f*depth*.5,-e*width*.5-f*depth*.5,e*width*.5-f*depth*.5]
 for j in range(4):
  k=(j+1)%4;n=corners[j]+corners[k];face([a+corners[j],a+corners[k],b+corners[k],b+corners[j]],n,kind,color)
 face([a+c for c in corners],-u,kind,color)
 # Fracture at end: uneven end grain ridge, not a flat factory cut.
 ridge=b-u*(width*.31)+e*(width*.15)
 for j in range(4):face([b+corners[j],b+corners[(j+1)%4],ridge],u,kind,(.34,.19,.087,1))
def w(panel_start,panel_end,heights,axis,side): # thick broken plaster panel, jagged top
 p0,p1=panel_start,panel_end
 const=side*(1.8*F[0] if axis=='x' else 1.55*F[2])
 depth=.065
 def point(t,y,inn=0):return np.array([const-inn*side,y,t]) if axis=='x' else np.array([t,y,const-inn*side])
 n=np.array([side,0,0]) if axis=='x' else np.array([0,0,side])
 xs=np.linspace(p0,p1,len(heights));base=.43
 for k in range(len(xs)-1):
  a,b=xs[k:k+2];ha,hb=heights[k:k+2]
  q=[point(a,base),point(b,base),point(b,hb),point(a,ha)]
  face(q,n,'plaster',(.60,.455,.30,1));face([p-n*depth for p in q],-n,'plaster',(.46,.35,.23,1))
  face([q[3],q[2],q[2]-n*depth,q[3]-n*depth],(0,1,0),'plaster',(.46,.34,.21,1))
 # exposed thick end cap, source-compatible colors
 for j,s0 in [(0,-1),(-1,1)]:
  q0=point(xs[j],base);q1=point(xs[j],heights[j]);nn=(0,0,s0) if axis=='x' else (s0,0,0)
  face([q0,q1,q1-n*depth,q0-n*depth],nn,'plaster',(.42,.32,.2,1))
# F: open hillside Japanese structure. Delete continuous stone pedestal entirely.
# Thin, irregular aged timber sill under original walls and visible rubble. Receding
# perimeter cut at damaged west/front edge, no heavy continuous stone wall.
outline=np.array([[-1.53,-1.36],[1.51,-1.37],[1.60,.42],[1.48,1.42],[.22,1.44],[-.68,1.42],[-1.48,1.31],[-1.57,.54]],float)
upper=np.c_[outline[:,0],np.full(len(outline),.42),outline[:,1]]
lower=upper.copy();lower[:,1]=.34
# Convex contour keeps even fan/diagonal triangulation. Exposed deck carries surviving
# source wall/posts and debris, with dark underside and visible edge as timber sill.
face(upper,[0,1,0],'wood',(.18,.125,.074,1))
face(lower,[0,-1,0],'wood',(.095,.066,.037,1))
for k in range(len(outline)):
 j=(k+1)%len(outline);n=[outline[k,0]+outline[j,0],0,outline[k,1]+outline[j,1]]
 face([lower[k],lower[j],upper[j],upper[k]],n,'wood',(.26,.17,.095,1))
# Each isolated tapered rock pier has two actual different stone strata. Irregular 
# pentagonal ring and varied centers/radii; all footing to terrain only, no skirt.
for k,(cx,cz,rx,rz) in enumerate(SUPPORTS):
 phase=.23+k*.83
 angles=[phase+j*2*math.pi/4 for j in range(4)]
 # asymmetric irregular silhouette; taper at timber contact. Lower ring exact bottom
 # local y=0 for runtime contact. Intermediate ring y=.16, top y=.34 to meet deck.
 rings=[]
 for height,scale in [(0,1.),(.16,.77),(.34,.46)]:
  level=[]
  for j,ang in enumerate(angles):
   wobble=1.+.17*math.sin(k*2.3+j*3.1)
   sx=cx+.06*(height/.34)*math.sin(k*1.7)
   sz=cz+.09*(height/.34)*math.cos(k*2.3)
   level.append(np.array([sx+rx*scale*wobble*math.cos(ang),height,sz+rz*scale*wobble*math.sin(ang)]))
  rings.append(level)
 for level in range(2):
  for j in range(4):
   q=(j+1)%4;lo=rings[level];hi=rings[level+1]
   n=[math.cos((angles[j]+(angles[j]+math.pi/2))/2),0,math.sin((angles[j]+(angles[j]+math.pi/2))/2)]
   v=.32+.055*math.sin(k*2.1+j*1.65+level*3)
   color=(v*.92,v*1.02,v*.73,1) if level==0 else (v*1.01,v*.98,v*.82,1)
   face([lo[j],lo[q],hi[q],hi[j]],n,'stone',color)
 # underside cap is closed and ground-embedded, top cap immediately touches deck.
 face(rings[0],[0,-1,0],'stone',(.15,.16,.12,1));face(rings[2],[0,1,0],'stone',(.29,.29,.23,1))
# Rear wall and east wall remain under the retained roof; west front is collapsed.
# Use actual intact source frames and selected window lattice in two visible facades.
keep=[108,132,512,536,548,560,572,584,608,620,632,644,656,668,692,704,728,752,800,812,836,860,872]
for g in keep:house(groups[g],'wood' if g not in (656,704,752,800,872) else 'plaster')
# source front-west column and west-back upright shortened in situ
for g,fac in [(60,.43),(96,.54),(120,.80),(144,.91)]:
 M=np.diag([1.,fac,1.]);shift=np.array([0,.44*(1-fac),0]);house(groups[g],'wood',transform=(M,shift))
# original beams deliberately broken; no X-like crossing across open shell
for g,fac,shiftX in [(180,.47,1.02),(156,.80,.16)]:
 M=np.diag([fac,1,1]);house(groups[g],'wood',transform=(M,np.array([shiftX,0,0.])))
# varied plaster walls: rear intact except exposed western edge, east one intact lower
top=.42+(2.47-.44)*F[1]
w(-1.80*F[0],1.80*F[0],[.79,1.23,top,top,top], 'z',-1)
w(-1.55*F[2],1.55*F[2],[1.14,1.34,1.38,1.24], 'x',1)
w(-1.55*F[2],.10,[1.18,1.03,.72,.83], 'x',-1)
w(.55,1.80*F[0],[.70,1.03,.94], 'z',1)
w(-1.80*F[0],-.64,[.68,.82,.53], 'z',1)
# Existing floor in exposed shell: low boards and visible interior void; no gameplay collisions.
for z in np.linspace(-1.16,1.17,4):
 face([(-.99,.45,z-.055),(1.42,.45,z-.055),(1.42,.45,z+.055),(-.99,.45,z+.055)],(0,1,0),'wood',(.205,.118,.052,1))
 face([(-.99,.421,z+.055),(1.42,.421,z+.055),(1.42,.45,z+.055),(-.99,.45,z+.055)],(0,0,1),'wood',(.16,.085,.041,1))
# Main roof retains east and entire rear slope, jagged west-front damage.
def survive(x,z):
 return x > .31 + .26*math.sin(z*3.2) or z < -.38 + .13*math.sin(x*3.4)
roof=groups[964];keepRoof=[];lostRoof=[];edges={}
for j in roof:
 p=P[I[j]];x,y,z=p.mean(0);(keepRoof if survive(x,z) else lostRoof).append(j)
 for k in range(3):
  a,b=tuple(np.round(p[k],5)),tuple(np.round(p[(k+1)%3],5))
  edges.setdefault(tuple(sorted((a,b))),[]).append((j,a,b))
house(keepRoof,'roof')
ks=set(keepRoof);ls=set(lostRoof);caps=0
for records in edges.values():
 if not any(j in ks for j,_,_ in records) or not any(j in ls for j,_,_ in records):continue
 j,aa,bb=next(r for r in records if r[0] in ks);a=np.array(aa)*F+A;b=np.array(bb)*F+A
 # Outward along cut boundary of retained triangle (edge direction x down).
 n=np.cross(b-a,[0,-.055,0])
 if np.linalg.norm(n)<1e-7:continue
 # normal sign: outside surface is right of CCW edge on upward-facing face.
 n=-n
 face([a,b,b-[0,.055,0],a-[0,.055,0]],n,'wood',(.11,.055,.03,1));caps+=1
# Keep full intact east eave strip and selected aft/west, recognizable original Japanese curl & tile rows.
for g in [1874]:house(groups[g],'wood')
for g in [1842,1858,1922,1986,2034,2178,2226,2242,2306,2370,2418,2498]:
 mid=P[np.unique(I[groups[g]].ravel())].mean(0);kind='gold' if g in (1842,1858,2226,2242) else 'roof';house(groups[g],kind)
# Original ridge cap and original east finial. Highest y from finial fits exactly.
house(groups[2978],'roof');house(groups[3082],'gold')
# Exposed broken rafters rest on rear wall frame, or lean to ground; no floating straight debris.
for a,b in [((-.92,1.70,-.17),(-1.20,1.53,.46)), ((-.42,1.74,-.10),(-.55,1.38,.70)), ((.04,1.80,-.12),(-.11,1.53,.44)), ((-1.43,.51,1.28),(-.64,1.28,.72)), ((-.82,.48,1.40),(.14,.57,.76))]:
 timber(a,b,.084,.09)
# Grounded broken tile fragments from existing source roof tile geometry, downsized and tilted.
for k,g in enumerate([1458,1522,1538,1586,1602]):
 ids=groups[g];p=P[np.unique(I[ids].ravel())];center=p.mean(0)
 ang=.38+k*.66;ry=np.array([[math.cos(ang),0,math.sin(ang)],[0,1,0],[-math.sin(ang),0,math.cos(ang)]])
 rx=np.array([[1,0,0],[0,math.cos(.45),-math.sin(.45)],[0,math.sin(.45),math.cos(.45)]])
 m=ry@rx@np.diag([.34,.32,.37]);q=(p-center)@m.T
 dest=np.array([(-1.17+(k%3)*.42)/F[0],(.448-A[1])/F[1],(.68+(k//3)*.32)/F[2]])
 shift=dest-np.array([q[:,0].mean(),q[:,1].min(),q[:,2].mean()])-m@center
 house(ids,'roof',transform=(m,shift))
# Add broken timber closer to the stone slab in open front left side.
for a,b,sz in [((-1.24,.48,.42),(-.39,.54,1.04),.085),((-.96,.47,.82),(-.23,.54,.58),.063)]:
 timber(a,b,sz)
# Local rubble on terrace: low irregular plaster shards with dark exposed edge.
for x,z,ang in [(-1.40,.93,.2),(-1.02,1.39,.7)]:
 ring=np.array([[-.075,0,-.065],[.075,0,-.052],[.04,0,.07],[-.055,0,.045]])
 rot=np.array([[math.cos(ang),0,math.sin(ang)],[0,1,0],[-math.sin(ang),0,math.cos(ang)]])
 ring=ring@rot.T+[x,.421,z]
 crest=np.array([x+.01,.487,z-.012])
 for j in range(4):
  q=[ring[j],ring[(j+1)%4],crest];face(q,crest-ring.mean(0)+np.mean(q,0)-ring.mean(0),'plaster',(.48,.39,.26,1))
 face(ring,[0,-1,0],'plaster',(.30,.25,.17,1))
p=np.asarray(positions,np.float32);n=np.asarray(normals,np.float32);c=np.asarray(colors,np.float32);uv=np.asarray(uvs,np.float32);i=np.asarray(indices,np.uint32)
# Readback keeps per-normal and per-UV seams but reuses exact duplicate vertices.
attributes=np.hstack((p,n,c,uv));_,first,inverse=np.unique(attributes,axis=0,return_index=True,return_inverse=True)
p,n,c,uv=p[first],n[first],c[first],uv[first];i=inverse[i].astype(np.uint32)
assert len(i)<=1572,(len(i),stats)
assert np.all(p.min(0)>=minR-2e-6) and np.all(p.max(0)<=maxR+2e-6) and np.isclose(p.min(0)[1],minR[1]) and np.isclose(p.max(0)[1],maxR[1]),(p.min(0),p.max(0),minR,maxR)
name='architect-ruin-foundation-f.glb';write_uv_glb(name,p,n,c,i,uv)
rep={'triangles':len(i),'sourceTriangles':len(RI),'vertices':len(p),'sourceRetainedHouseTriangles':sourceRetained,'roofRetained':len(keepRoof),'roofRemoved':len(lostRoof),'roofCutCaps':caps,'atlasSlots':dict(stats),'bounds': [p.min(0).tolist(),p.max(0).tolist()],'sourceBounds':[minR.tolist(),maxR.tolist()],'sha256':hashlib.sha256(Path(name).read_bytes()).hexdigest(),'onePrimitive':True,'supports':SUPPORTS,'bottomVertices':int(np.sum(np.abs(p[:,1])<1e-6)),'source': ['House1-original.glb','Temple1_Ruin-original.glb']}
Path('architect-ruin-foundation-f-report.json').write_text(json.dumps(rep,indent=2)+'\n');print(json.dumps(rep,indent=2))
