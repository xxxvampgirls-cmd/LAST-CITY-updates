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
SLOTS={'roof':0,'wood':1,'stone':2,'plaster':3,'gold':4}
def tint(p,color,kind):
 c=np.array(color,dtype=float).copy()
 if c.shape[-1]==3:c=np.r_[c,1.]
 y=p[1];v=.88+.12*min(1,y/.8)+.045*math.sin(p[0]*4.7+p[2]*6.3)
 c[:3]*=v
 # moss at foot of exposed wall/stone and damp outer roof
 m=max(0.,math.sin(p[0]*5.1+p[2]*6.7)-.37)
 if kind in ('stone','wood','plaster') and y<.52:
  w=m*.42*(1-min(1,y/.52));c[:3]=c[:3]*(1-w)+np.array([.105,.16,.027])*w
 if kind=='roof':
  w=max(0.,math.sin(p[0]*3.2-p[2]*2.7)-.68)*.22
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
 for x in p:
  if slot==4:uvs.append([.994,.006]);continue
  u=np.clip((x[a]+2.225)/4.45 if a!=1 else x[a]/2.45,.02,.98)
  v=np.clip((x[b]+1.975)/3.95 if b==2 else ((x[b]+2.225)/4.45 if b==0 else x[b]/2.45),.02,.98)
  uvs.append([slot%2*.5+.012+u*.476,1-(slot//2*.5+.012+v*.476)])
 indices.append([k,k+1,k+2]);stats[kind]+=1
def face(points,want,kind,color):
 p=np.asarray(points,float);n=np.asarray(want,float);n=n/np.linalg.norm(n)
 for j in range(1,len(p)-1):
  q=p[[0,j,j+1]]
  cr=np.cross(q[1]-q[0],q[2]-q[0])
  if np.linalg.norm(cr)<1e-9:continue
  if np.dot(cr,n)<0:q=q[[0,2,1]]
  add_tri(q,np.repeat(n[None,:],3,axis=0),color,kind)
def house(ids,kind,local=lambda q:q,transform=None):
 global sourceRetained
 for j in ids:
  ix=I[j];p=P[ix].astype(float);n=N[ix].astype(float)
  if transform is not None:
   M,shift=transform;p=p@M.T+shift;n=n@np.linalg.inv(M)
  p=p*F+A;n=n/F;co=C[ix].astype(float)
  if kind=='roof':co[:,:3]=co[:,:3]*.85+np.array([.012,.020,.039])
  if kind=='wood':co[:,:3]=co[:,:3]*.75+np.array([.045,.020,.013])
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
 face([a+c for c in corners],-u,kind,color);face([b+c for c in corners],u,kind,color)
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
# Existing rectangular footing with exact original extrema; color ages the old foundation.
for j in rg[0]:
 ix=RI[j];p=R[ix];n=RN[ix];co=RC[ix].copy();co[:,:3]=co[:,:3]*.6+np.array([.055,.055,.035]);add_tri(p,n,co,'stone')
# Draw inset stone joints on footing's side panels by narrow actual new dark faces (not exterior geometry).
# Use thin surface band inlaid within original envelope; mortar breaks up broad slab.
for zside in ():
 z=zside*1.975
 for k,x in enumerate(np.linspace(-1.82,1.82,8)):
  a=x+(.05 if k%2 else -.03); y=.11+(.045 if k%2 else -.035)
  # narrow seam inset behind outer face? move adjacent visible seam onto the face by exact position.
  face([(a-.015,y,z),(a+.015,y,z),(a+.026,.41,z),(a-.008,.41,z)],(0,0,zside),'wood',(.085,.070,.048,1))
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
 box((-.99,.421,z-.055),(1.42,.45,z+.055),'wood',(.205,.118,.052,1))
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
p=np.asarray(positions,np.float32);n=np.asarray(normals,np.float32);c=np.asarray(colors,np.float32);uv=np.asarray(uvs,np.float32);i=np.asarray(indices,np.uint32)
assert len(i)<=1572,(len(i),stats)
assert np.allclose(p.min(0),minR,atol=2e-6) and np.allclose(p.max(0),maxR,atol=2e-6),(p.min(0),p.max(0),minR,maxR)
name='architect-ruin-collapsed-hall.glb';write_uv_glb(name,p,n,c,i,uv)
rep={'triangles':len(i),'sourceTriangles':len(RI),'vertices':len(p),'sourceRetainedHouseTriangles':sourceRetained,'roofRetained':len(keepRoof),'roofRemoved':len(lostRoof),'roofCutCaps':caps,'atlasSlots':dict(stats),'bounds': [p.min(0).tolist(),p.max(0).tolist()],'sourceBounds':[minR.tolist(),maxR.tolist()],'sha256':hashlib.sha256(Path(name).read_bytes()).hexdigest(),'onePrimitive':True,'source': ['House1-original.glb','Temple1_Ruin-original.glb']}
Path('architect-ruin-collapsed-hall-report.json').write_text(json.dumps(rep,indent=2)+'\n');print(json.dumps(rep,indent=2))
