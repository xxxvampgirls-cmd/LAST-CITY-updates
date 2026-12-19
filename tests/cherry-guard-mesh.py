"""Original Sakura 'Petal Guard' surface sculpt for LAST CITY Classic.
Executed in the rig exporter namespace. Does not read or reuse the old mesh.
Blender coordinates: forward -Y. Six max skin/material primitives.
"""
from math import exp
from mathutils.geometry import interpolate_bezier

# Color values name the finish and intentional contrast hierarchy.
def tint(n,h,f=0):
 i=mat(n,h)
 if f==1: metalFamily.add(i)
 if f==2: glowFamily.add(i)  # designated independently as lacquer, not emission
 return i
metalFamily=set(); glowFamily=set()
complexion=tint('Porcelain-warm skin','e5ae99')
skinShade=tint('Ear and warm half tone','ce867c')
pale=tint('Cream silk','f6e1c4')
ivoryGold=tint('Brushed gold edge','ffe0aa',1)
brass=tint('Old gold base','a47a49',1)
goldDeep=tint('Patinated brass shadow','675041',1)
darkSteel=tint('Blue gray folded steel','394451',1)
silver=tint('Bright steel edge','d3e7ed',1)
roseSteel=tint('Cooled rose steel','aab3c7',1)
wine=tint('Burgundy charred lacquer','683058',2)
red=tint('Pomegranate lacquer','ad345c',2)
vermilion=tint('Rose enamel highlight','df567b',2)
rose=tint('Rose lotus brocade','ba486b')
roseDark=tint('Mulberry damask shade','792c51')
deep=tint('Indigo dyed silk','28223b')
deep2=tint('Indigo highlight','443451')
binding=tint('Black oxhide','211a2a')
hair=tint('Aubergine black hair','21182d')
hairM=tint('Plum black locks','352440')
hairHi=tint('Violet sheen','4b3858')
wisteria=tint('Faded violet obi cord','865076')
peach=tint('Sakura light silk','ffd0cc')
skinPink=tint('Blushed coral','bc746e')
lip=tint('Mulberry lip','995469')
irisDark=tint('Iris limbus','544047')
iris=tint('Warm plum iris','996a6d')
irisLight=tint('Rose rim light','ce9880')
soot=tint('Pupil and eyelash','201927')
white=tint('Warm pearl eye','fff1de')
pearl=tint('Glazed pearl pin','f9cabe',2)
leather=tint('Wrapped dark red leather','572d44')
silkGold=tint('Pale gold silk','e5b67f')
sumi=tint('Ink lacquer','211c34',2)
pinkGlaze=tint('Coral rose blade fitting','e27491',2)

def blend(*vals):
 out={}
 for name,val in vals:
  if val>0.0001: out[name]=out.get(name,0)+val
 total=sum(out.values())
 return {k:v/total for k,v in out.items()}

def loft_shape(sections,n,bind,col,profile=None):
 rings=[]
 for j,(z,x,y,a,b) in enumerate(sections):
  tag=bind(j,z) if callable(bind) else bind
  ring=[]
  for i in range(n):
   th=2*pi*i/n
   point=(x+a*cos(th),y+b*sin(th),z)
   ring.append(add(profile(point,th,j) if profile else point,tag))
  rings.append(ring)
 for j in range(len(rings)-1):
  for i in range(n):
   k=(i+1)%n;poly((rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]),col(j,i) if callable(col) else col,True)
 poly(rings[0][::-1],col(0,0) if callable(col) else col)
 poly(rings[-1],col(len(rings)-2,0) if callable(col) else col)

def strand(points,widths,depths,bone,col,n=8,accent=None):
 """Swept elliptical section with a transported face frame; smooth across joins."""
 pts=list(map(V,points));rr=[]
 for i,p in enumerate(pts):
  t=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
  seed=V((0,-1,0))
  if abs(t.dot(seed))>.93:seed=V((0,0,1))
  u=seed.cross(t).normalized();v=t.cross(u).normalized()
  wt=bone(i,p) if callable(bone) else bone
  rr.append([add(p+u*widths[i]*cos(2*pi*k/n)+v*depths[i]*sin(2*pi*k/n),wt) for k in range(n)])
 for j in range(len(rr)-1):
  for k in range(n):
   q=(k+1)%n;poly((rr[j][k],rr[j][q],rr[j+1][q],rr[j+1][k]),accent if accent is not None and k==2 else col,True)
 poly(rr[0][::-1],col);poly(rr[-1],col)

def line(points,r,b,c,n=6,taper=.9):
 if len(points)<2:return
 sizes=[r*(1-(1-taper)*i/(len(points)-1)) for i in range(len(points))]
 strand(points,sizes,sizes,b,c,n)

def jewel_plate(points,b,col,rim,depth=.020,edge=.84):
 """Solid bevel with independent bevel and finish faces: never an infinitely thin decal."""
 pts=list(map(V,points));C=sum(pts,V())/len(pts)
 rr=[]
 for u,dy in ((1,depth*.45),(1,0),(edge,-depth*.56)):
  rr.append([add(C+(p-C)*u+V((0,dy,0)),b) for p in pts])
 for j in range(2):
  for k in range(len(pts)):
   q=(k+1)%len(pts);poly((rr[j][k],rr[j][q],rr[j+1][q],rr[j+1][k]),goldDeep if j==0 else rim)
 poly(rr[-1],col);poly(rr[0][::-1],rim)

def crest(x,y,z,scale,b,col=pearl):
 for j in range(5):
  a=pi*.5+j*2*pi/5
  r=V((cos(a),0,sin(a)));t=V((-sin(a),0,cos(a)));p=V((x,y,z))
  jewel_plate([p+r*scale*.12,p+r*scale*.55-t*scale*.22,p+r*scale*.93-t*scale*.18,p+r*scale*.86,p+r*scale*.95+t*scale*.19,p+r*scale*.52+t*scale*.24],b,col,silkGold,.008)
 ball((x,y-.010,z),(.16*scale,.010,.16*scale),b,ivoryGold,8,3)

# Continuous padded shirt and riding trousers. Shell shapes overlap garments,
# not the bare skin; the primary deformation rings straddle the moving joints.
loft_shape([(.86,0,.035,.162,.118),(.94,0,.030,.211,.134),(1.06,0,.031,.208,.145),(1.18,0,.026,.158,.121)],20,'Hips',lambda j,i:deep2 if (i+j)%8==0 else deep)
def bodyw(j,z):
 t=min(1,max(0,(z-1.1)/.34))
 return blend(('Spine',1-t),('Chest',t))
loft_shape([(1.094,0,.032,.168,.131),(1.19,0,.026,.166,.125),(1.28,0,.019,.143,.117),(1.40,0,.010,.171,.148),(1.51,0,-.002,.218,.156),(1.62,0,.012,.250,.135),(1.707,0,.015,.161,.103),(1.750,0,.002,.089,.080)],24,bodyw,lambda j,i:rose if i%7==1 else roseDark)
loft_shape([(1.108,0,.026,.207,.156),(1.157,0,.018,.207,.165),(1.214,0,.018,.193,.153),(1.245,0,.016,.176,.136)],24,'Hips',lambda j,i:(wisteria,deep2,silkGold)[j])
# Crossed collar inset: silk lining bordered with piping instead of a white decal.
for q in (-1,1):
 pts=[(q*.055,-.100,1.739),(q*.121,-.115,1.708),(q*.166,-.132,1.657),(-q*.051,-.166,1.463),(-q*.115,-.154,1.480),(q*.042,-.132,1.662)]
 jewel_plate(pts,'Chest',pale,silkGold,.018,.90)
 line([pts[0],(q*.099,-.149,1.680),(q*.049,-.172,1.594),(-q*.058,-.186,1.486)],.008,'Chest',silkGold,7,.66)
# Five new laminated curved chest plates and central floral crest.
for j in range(5):
 z=1.515-j*.058; w=.171-j*.010
 p=[(-w,-.144,z+.021),(-w*.55,-.179,z+.014),(0,-.195,z), (w*.57,-.178,z+.014),(w,-.147,z+.021),(w*.92,-.151,z-.034),(0,-.200,z-.054),(-w*.92,-.155,z-.034)]
 jewel_plate(p,'Chest',red if j%2==0 else wine,brass,.021,.89)
 for x in (-.112,-.082,.082,.112):
  line([(x,-.199,z-.009),(x+.003,-.204,z-.033)],.0065,'Chest',peach,6)
crest(0,-.223,1.437,.068,'Chest',pearl)
# Angled obi fastening and decorative knot, keeps the waist compact.
jewel_plate([(-.067,-.167,1.228),(.077,-.167,1.228),(.087,-.167,1.172),(0,-.193,1.148),(-.085,-.168,1.173)],'Hips',wine,ivoryGold,.023)
crest(.000,-.206,1.191,.040,'Hips')
for q,k in ((-1,'L'),(1,'R')):
 # Curved paneled split haori with directional cloth folds and seam bias.
 def skirt_weight(j,z,n='Skirt.'+k):
  t=min(1,max(0,(1.16-z)/.38));return blend(('Hips',1-t),(n,t))
 for bidx,(start,end) in enumerate(((.12,1.51),(1.54,3.02))):
  rings=[];N=15
  for j in range(7):
   t=j/6;ring=[]
   for i in range(N):
    u=i/(N-1);a=start+(end-start)*u;w=.192+.178*t;l=.148+.178*t
    fold=(.014+.015*t)*sin(u*pi*8+.4*bidx)
    p=(q*(w+fold)*sin(a),.036-(l+fold)*cos(a),1.166-.51*t+(.085*sin(u*pi)-.072*bidx)*t+.027*sin(u*pi*3)*t*t)
    ring.append(add(p,skirt_weight(j,p[2])))
   rings.append(ring)
  for j in range(6):
   for i in range(N-1):
    f=(rings[j][i],rings[j+1][i],rings[j+1][i+1],rings[j][i+1]);color=(brass if j==5 else (rose if bidx==0 else deep2)) if i%4 else (silkGold if j==5 else (roseDark if bidx==0 else deep))
    poly(f if q==1 else f[::-1],color,True)
  # Visible tailored side edge, with two colors in a narrow bevel.
  vs=[verts[i] for i in rings[6]]
  line(vs,.008,'Skirt.'+k,pale,5,1)
 # Independent thigh tassets shaped like two rows of small cherry leaves.
 for j in range(3):
  z=1.157-j*.099
  for m in range(2):
   x=q*(.082+.117*m+.012*j);y=-.176+.035*m-.017*j
   jewel_plate([(x-q*.060,y,z),(x+q*.043,y+.005,z+.017),(x+q*.067,y+.025,z-.031),(x+q*.044,y+.020,z-.087),(x-q*.031,y,z-.106),(x-q*.071,y,z-.063)],'Skirt.'+k,vermilion if j==1 else wine,ivoryGold if m==0 else brass,.028)
   if j==1:
    for t in (-.024,.010):line([(x+t,y-.019,z-.010),(x+t+.010,y-.021,z-.034)],.0055,'Skirt.'+k,pale)
 # Flowing obi bow and asymmetric trailing tails.
 P=[(q*.020,.177,1.198),(q*.151,.215,1.242),(q*.270,.263,1.256),(q*.295,.310,1.198),(q*.143,.284,1.137),(q*.030,.204,1.172)]
 strand(P,[.032,.049,.073,.069,.063,.024],[.023,.030,.032,.029,.027,.016],'Bow',pale,10,wisteria)
 pts=[(q*.126,.253,1.202),(q*.187,.288,1.224),(q*.278,.342,1.072),(q*.371,.404,.859 if q>0 else .962),(q*.291,.371,.793 if q>0 else .903),(q*.234,.350,.938)]
 jewel_plate(pts,'Stream.'+k,rose,brass,.014,.93)
 crest(q*.277,.337,.986 if q>0 else 1.045,.028,'Stream.'+k,pearl)
# Distinct sode shoulders: broad armor on the forward guard arm, light linen
# on the weapon arm. Both retain weight on the moving shoulder garment bones.
for q,k in ((-1,'L'),(1,'R')):
 n='Haori.'+k; num=4 if q<0 else 3
 for j in range(num):
  z=1.706-j*.062;x=q*(.228+j*.023);width=(.176 if q<0 else .135)-j*.012
  track=[(x-q*.063,-.117,z-.005),(x+q*.021,-.149,z+.023),(x+q*width,-.099,z+.020),(x+q*(width+.039),-.023,z-.013),(x+q*width,.100,z-.051),(x+q*.001,.138,z-.066),(x-q*.041,.034,z-.071)]
  jewel_plate(track,n,red if q<0 and j!=0 else pearl if q>0 and j==0 else wine,ivoryGold if j==0 else brass,.026)
  for r in range(4 if q<0 else 3):
   f=(r+1)*.029
   line([(x+q*f,-.153+.002*r,z+.001),(x+q*(f+.005),-.155+.002*r,z-.025)],.006,n,peach,5)
 if q<0:
  crest(x-.022,-.159,1.672,.048,n,pearl)
# Torso-to-head proportions model a short neck and a shaped, continuous face.
strand([(0,.004,1.685),(0,-.010,1.740),(0,-.029,1.810),(0,-.031,1.867)],[.087,.089,.082,.079],[.081,.077,.073,.071],lambda j,p:blend(('Neck',1-j*.18),('Head',j*.18)),complexion,16)
def head_shape(v,th,j):
 x,y,z=v
 front=max(0,-sin(th))**5
 # A continuous nasal bridge/tip and shallow eye sockets rather than balls
 # protruding through a flat mask. Cheek and chin volumes taper independently.
 nose=.046*exp(-(x/.043)**2-((z-1.916)/.031)**2)+.022*exp(-(x/.043)**2-((z-1.965)/.062)**2)
 muzzle=.020*exp(-(x/.086)**2-((z-1.866)/.029)**2)
 eye=.021*exp(-((abs(x)-.093)/.048)**2-((z-1.977)/.027)**2)
 cheeks=.012*exp(-((abs(x)-.124)/.046)**2-((z-1.925)/.044)**2)
 return (x,y-front*(nose+muzzle+cheeks-eye),z)
headRows=[(1.787,0,-.059,.045,.050),(1.811,0,-.070,.086,.080),(1.842,0,-.063,.127,.104),(1.876,0,-.052,.159,.125),(1.914,0,-.043,.176,.141),(1.949,0,-.034,.181,.144),(1.976,0,-.030,.179,.145),(2.004,0,-.028,.177,.143),(2.039,0,-.021,.172,.135),(2.079,0,-.010,.153,.117),(2.117,0,.005,.123,.101),(2.144,0,.013,.075,.068),(2.159,0,.014,.025,.025)]
loft_shape(headRows,44,'Head',complexion,head_shape)
def face_y(x,z):
 for a,b in zip(headRows,headRows[1:]):
  if a[0]<=z<=b[0]:
   t=(z-a[0])/(b[0]-a[0]);r=[a[k]+(b[k]-a[k])*t for k in range(1,5)];break
 else: raise RuntimeError('outside face')
 cx,cy,w,d=r
 u=max(-.998,min(.998,(x-cx)/w));s=-sqrt(1-u*u)
 # A cosine angular normal preserves wrap for a true three-quarter view.
 return head_shape((x,cy+d*s,z),math.atan2(s,u),0)[1]
def face_v(x,z,depth=.003):
 return (x,face_y(x,z)-depth,z)
def face_strip(points,depthLow,depthHigh,matid,wid):
 rings=[[],[]]
 for i,(x,z) in enumerate(points):
  u=i/max(1,len(points)-1);m=wid*(.28+.72*sin(pi*u)**.68)
  rings[0].append(add(face_v(x,z-m,depthLow),'Head'))
  rings[1].append(add(face_v(x,z+m,depthHigh),'Head'))
 for i in range(len(points)-1):poly([rings[0][i],rings[0][i+1],rings[1][i+1],rings[1][i]],matid,True)
# Eye and iris are the same adapted surface. Depth peaks at the central
# globe; eyelid and eye corners meet the sculpt, avoiding floating pieces.
for q in (-1,1):
 x0=.084; z0=1.976; hw=.057
 def eye_v(u,v,extra=0):
  vv=max(0.,1-u*u)**.58
  z=z0+u*.008+vv*(.024 if v>=0 else .016)*v
  x=q*(x0+u*hw)
  d=.0038+.017*max(0,1-u*u)**.82*max(0,1-v*v)**.72+extra
  return face_v(x,z,d)
 rows=[]
 for j in range(9):
  v=(j-4)/4;row=[]
  for i in range(23):
   u=(i-11)/11*.999;row.append(add(eye_v(u,v),'Head'))
  rows.append(row)
 for j in range(8):
  for i in range(22):
   poly((rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]),pale if j in (0,7) else white,True)
 def optic(x,z,lift=.00085):
  u=max(-.998,min(.998,(x-x0)/hw))
  vv=max(.002,1-u*u)**.58
  dz=z-z0-u*.008
  v=max(-.99,min(.99,dz/(vv*(.024 if dz>=0 else .016))))
  return eye_v(u,v,lift)
 N=28
 ip=[]
 for size in (.001,.48,.59,.83,1.0):
  ip.append([add(optic(.079+.021*size*cos(2*pi*i/N),1.977+.020*size*sin(2*pi*i/N)),'Head') for i in range(N)])
 poly(ip[0],soot,True)
 for j in range(len(ip)-1):
  for i in range(N):
   a=(i+1)%N
   col=(soot,iris,irisLight if sin(2*pi*i/N)<-.12 else iris,irisDark)[j]
   poly((ip[j][i],ip[j][a],ip[j+1][a],ip[j+1][i]),col,True)
 for x,z,r in ((.073,1.986,.0047),(.087,1.971,.0024)):
  poly([add(optic(x+r*cos(2*pi*i/10),z+r*sin(2*pi*i/10),.00155),'Head') for i in range(10)],white,True)
 # Closed lid skin ring wraps the sclera. Small alternating upper lashes,
 # a low profile eyebrow surface, and short under-eye crease.
 for edge in (-1,1):
  P=[eye_v(-.98+1.96*i/20,edge,.0005) for i in range(21)]
  for i in range(20):
   p,a=P[i],P[i+1]
   w=(.0035 if edge<0 else .0070)*sin(pi*(i+.5)/20)**.59
   verts0=[p,a,face_v(a[0],a[2]+edge*w,.0031),face_v(p[0],p[2]+edge*w,.0031)]
   poly([add(v,'Head') for v in verts0],skinShade if edge<0 else soot,True)
  if edge>0:
   last=P[-3];face_strip([(last[0],last[2]),(q*.146,last[2]+.001),(q*.153,last[2]+.008)],.0038,.0039,soot,.005)
 face_strip([(q*x,z) for x,z in ((.035,2.022),(.055,2.029),(.080,2.035),(.105,2.038),(.127,2.033),(.148,2.024))],.0036,.0038,hair,.007)
 ball((q*.179,-.009,1.929),(.035,.057,.055),'Head',complexion,12,6)
 ball((q*.192,-.041,1.930),(.013,.013,.026),'Head',skinShade,9,4)
 line([(q*.185,-.058,1.899),(q*.201,-.063,1.857),(q*.204,-.070,1.838)],.007,'Head',brass,7)
 ball((q*.204,-.071,1.831),(.011,.010,.023),'Head',pearl,8,5)
lipPts=[(-.037,1.857),(-.023,1.854),(-.011,1.854),(0,1.852),(.013,1.854),(.025,1.854),(.038,1.858)]
face_strip(lipPts,.004,.004,lip,.0046)
face_strip([(-.024,1.851),(-.011,1.849),(0,1.848),(.012,1.849),(.024,1.852)],.0032,.0040,skinPink,.0037)
# Scalp cap and broad swept ribbons, not the previous grated bangs. Large
# locks have varying widths/termination and softly colored bevels.
loft_shape([(1.877,0,.112,.133,.084),(1.946,0,.138,.180,.100),(2.021,0,.104,.198,.117),(2.088,0,.066,.202,.134),(2.159,0,.050,.170,.139),(2.210,0,.034,.113,.104),(2.231,0,.040,.040,.057)],26,'Head',hair)
hairLocks=[
 [(-.060,.050,2.178),(-.098,-.029,2.179),(-.150,-.089,2.126),(-.184,-.101,2.038),(-.181,-.111,1.926),(-.151,-.112,1.866)],
 [(.012,.026,2.211),(-.049,-.068,2.189),(-.119,-.137,2.146),(-.153,-.160,2.084),(-.167,-.128,2.019)],
 [(.084,.015,2.195),(.055,-.078,2.192),(-.025,-.127,2.151),(-.090,-.161,2.100),(-.150,-.135,2.083)],
 [(.132,.030,2.171),(.139,-.060,2.159),(.091,-.118,2.125),(.011,-.145,2.086),(-.078,-.159,2.060)],
 [(.165,.045,2.132),(.190,.006,2.099),(.172,-.063,2.054),(.185,-.077,1.972),(.167,-.089,1.883)],
 [(.144,.097,2.120),(.183,.071,2.057),(.186,.038,1.989),(.173,.020,1.915)]]
def curve_samples(P):
 q=[V(p) for p in P];W=[]
 for i in range(len(q)-1):
  a,b,c,d=q[max(0,i-1)],q[i],q[i+1],q[min(i+2,len(q)-1)]
  for j in range(3):
   t=j/3;t2=t*t;t3=t*t*t
   W.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3))
 return [*W,q[-1]]
for j,P in enumerate(hairLocks):
 P=curve_samples(P)
 sz=[(.053+.008*cos(j))*(.59+.41*sin(pi*(i+.2)/len(P)))*(1-.82*(i/(len(P)-1))**4) for i in range(len(P))]
 strand(P,sz,[a*.63 for a in sz],'Head',hairM if j in (1,3) else hair,11)
# Smooth gathered low ponytail, tied across the Plait/PlaitTip skin boundary.
ball((.050,.145,2.124),(.118,.114,.100),'Head',hair,16,8)
for j in range(4):
 q=(j-1.5)*.040
 P=[(.040+q,.160,2.121),(.025+q,.228,2.075),(.010+q,.282,1.975),(q,.304,1.874),(q*.88,.314,1.772),(q*.76-.022,.354,1.657),(q*.66-.056,.386,1.593)]
 strand(P,[.032,.047,.051,.048,.041,.032,.008],[.023,.035,.041,.041,.037,.021,.008],lambda i,p:blend(('Head',.9 if i==0 else .2 if i==1 else 0),('Plait',[.1,.8,1.,1.,.62,.18,0][i]),('PlaitTip',[0,0,0,0,.38,.82,1][i])),hairM if j==1 else hair,10,hairHi if j==1 else None)
line([(-.094,.151,2.126),(.077,.160,2.150),(.205,.056,2.159)],.012,'Head',ivoryGold,8)
crest(.177,-.057,2.092,.067,'Head',pearl);crest(.216,-.030,2.127,.036,'Head',vermilion)
# Arms are continuous across the elbow rings. Hands have four independently
# tapered fingers with knuckle loops and a separate opposed thumb.
for k,(n,a,b,c,d,p) in arms.items():
 q=-1 if k=='L' else 1
 pts=[a,a.lerp(b,.19),a.lerp(b,.56),a.lerp(b,.86),b,b.lerp(c,.16),b.lerp(c,.45),b.lerp(c,.75),c]
 strand(pts,[.102,.114,.101,.071,.062,.066,.069,.052,.044],[.090,.091,.080,.067,.068,.067,.059,.049,.043],lambda i,x:blend((n[0],[1,1,1,.87,.50,.19,.0,0,0][i]),(n[1],[0,0,0,.13,.50,.81,1,1,.75][i]),(n[2],.25 if i==8 else 0)),deep2,14,roseDark)
 mid=b.lerp(c,.49); x=mid.x; z=mid.z
 jewel_plate([(x-.069,mid.y-.056,z+.102),(x,mid.y-.074,z+.140),(x+.060,mid.y-.050,z+.104),(x+.050,mid.y-.057,z-.106),(x,mid.y-.067,z-.139),(x-.048,mid.y-.060,z-.105)],n[1],wine,ivoryGold,.031)
 for j in range(3):line([(x-.049,mid.y-.080,z-.076+j*.055),(x+.042,mid.y-.083,z-.064+j*.055)],.007,n[1],silkGold,7)
 pts=[c,c.lerp(d,.28),c.lerp(d,.67),d+V((0,-.012,.008))]
 strand(pts,[.040,.050,.053,.039],[.034,.036,.037,.026],n[2],complexion,12)
 for j in range(4):
  x=q*(.312+j*.023);z=.995-.006*abs(j-1)
  y=-.077-.006*(j%2)
  pts=[(x,y,z),(x+q*.002,y-.018,z-.034),(x+q*.003,y-.030,z-.059),(x,y-.042,z-.074)]
  strand(pts,[.012,.012,.010,.006],[.011,.010,.009,.006],lambda i,p:blend((n[2],[1,.55,.15,0][i]),('Digits.'+k,[0,.45,.85,1][i])),complexion,8)
 pts=[(q*.306,-.092,1.056),(q*.287,-.117,1.030),(q*.293,-.141,1.008),(q*.312,-.147,.997)]
 strand(pts,[.020,.017,.013,.009],[.017,.014,.012,.009],n[2],complexion,9)
 # Leather grip against palm (weapon still mounted on right hand bone).
 line([(q*.308,-.071,1.082),(q*.348,-.107,1.061),(q*.383,-.070,1.074)],.008,n[2],leather,8,1)
# Continuous lower body with blended knee and ankle rings; shaped toe and heel.
for k,(n,a,b,c,d,p) in legs.items():
 x=c.x
 pts=[a,a.lerp(b,.24),a.lerp(b,.56),a.lerp(b,.87),b,b.lerp(c,.16),b.lerp(c,.49),b.lerp(c,.77),c]
 strand(pts,[.106,.113,.101,.074,.067,.073,.080,.062,.053],[.100,.108,.093,.065,.062,.076,.079,.062,.052],lambda i,p:blend((n[0],[1,1,1,.86,.55,.19,0,0,0][i]),(n[1],[0,0,0,.14,.45,.81,1,1,.78][i]),(n[2],.22 if i==8 else 0)),deep,14,deep2)
 for j in range(3):
  z=.540-j*.108;r=.072-j*.006
  jewel_plate([(x-r,-.096,z-.005),(x,-.147,z+.028),(x+r,-.096,z-.005),(x+r*.78,-.103,z-.083),(x,-.142,z-.102),(x-r*.80,-.103,z-.081)],n[1],wine if j==0 else red,ivoryGold if j==0 else brass,.023)
  line([(x-.035,-.121,z-.018),(x,-.158,z-.009),(x+.035,-.121,z-.017)],.006,n[1],peach,6,1)
 loft_shape([(.010,x,-.100,.073,.151),(.039,x,-.100,.088,.157),(.071,x,-.101,.085,.153),(.106,x,-.082,.080,.136),(.139,x,-.043,.066,.105),(.185,x,.004,.056,.067),(.210,x,.010,.051,.055)],16,n[2],lambda j,i:binding if j<1 else wine if j in (1,2) else deep2)
 jewel_plate([(x-.061,-.199,.094),(x,-.226,.105),(x+.061,-.199,.094),(x+.044,-.219,.053),(x-.043,-.219,.051)],n[2],wine,brass,.020)
 line([(x-.039,-.215,.100),(x,-.207,.130),(x+.039,-.215,.100)],.009,n[2],silkGold,8,1)
# Original weapon entirely replaced. Thin blade edges, dark steel core and
# a wider distinctive kirisaki, wrapped grip and sakura-crest bronze collar.
x=.342;y=-.115
strand([(x,y,.435),(x,y,.465),(x,y,.767),(x,y,1.016),(x,y,1.436),(x,y,1.911),(x,y,2.098)],[.024,.027,.023,.026,.022,.022,.026],[.024,.027,.023,.026,.022,.022,.026],'Glaive',sumi,12,wine)
for z in (.459,.495,.758,.790,.908,1.095,1.180,1.659,1.924,2.066):
 rod((x,y,z-.012),(x,y,z+.014),.032,.031,'Glaive',brass,10)
for z in [.935+i*.016 for i in range(10)]:
 line([(x-.023,y-.009,z-.009),(x,y-.029,z),(x+.022,y-.008,z+.009)],.006,'Glaive',leather,6)
jewel_plate([(x-.043,y,2.065),(x+.057,y,2.103),(x+.075,y,2.069),(x+.048,y,1.975),(x-.015,y,1.956),(x-.053,y,2.001)],'Glaive',wine,ivoryGold,.049)
crest(x+.006,y-.038,2.031,.040,'Glaive',pinkGlaze)
# Each cross section has a real central ridge. Edge and hamon are modeled as
# distinct bevels instead of painted on a flat sword.
levels=[(2.073,-.027,.066,.019),(2.132,-.035,.097,.030),(2.207,-.023,.118,.035),(2.286,-.004,.152,.037),(2.373,.017,.176,.034),(2.471,.042,.193,.030),(2.550,.066,.181,.025),(2.610,.069,.132,.016),(2.683,.067,.068,.004)]
rs=[]
for z,l,r,d in levels:
 w=r-l
 p=[(x+l,y,z),(x+l+w*.21,y-d*.69,z),(x+l+w*.52,y-d,z),(x+l+w*.79,y-d*.49,z),(x+r,y,z),(x+l+w*.79,y+d*.49,z),(x+l+w*.52,y+d,z),(x+l+w*.21,y+d*.69,z)]
 rs.append([add(v,'Glaive') for v in p])
for j in range(len(rs)-1):
 for i,tone in enumerate((silver,roseSteel,darkSteel,silver,silver,darkSteel,roseSteel,silver)):
  k=(i+1)%8;poly((rs[j][i],rs[j][k],rs[j+1][k],rs[j+1][i]),tone)
poly(rs[0][::-1],darkSteel);poly(rs[-1],silver)
for q in (-1,1):
 line([(x+.053,y+q*.037,2.158),(x+.083,y+q*.041,2.255),(x+.105,y+q*.037,2.378),(x+.134,y+q*.030,2.471),(x+.142,y+q*.026,2.537)],.004,'Glaive',roseSteel,5,.4)
