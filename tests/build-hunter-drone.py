"""Original fictional crane automaton, game geometry only. Blender 4.3+."""
import bpy,bmesh,math,json,sys
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
from math import pi,sin,cos,sqrt
D=Path(__file__).parent
if '--out' in sys.argv:D=Path(sys.argv[sys.argv.index('--out')+1])
D.mkdir(exist_ok=True,parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
V=Vector;rx=lambda a:Quaternion((1,0,0),a);ry=lambda a:Quaternion((0,1,0),a);rz=lambda a:Quaternion((0,0,1),a)
M=[]
def linear(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
def mat(n,h,m=0,q=.58,em=0):
 c=tuple(linear(int(h[i:i+2],16)/255) for i in (0,2,4))
 a=bpy.data.materials.new(n);a.diffuse_color=(*c,1);a.use_nodes=True;b=a.node_tree.nodes.get('Principled BSDF')
 for k,z in {'Base Color':a.diffuse_color,'Metallic':m,'Roughness':q,'Emission Color':a.diffuse_color,'Emission Strength':em}.items():b.inputs[k].default_value=z
 M.append(a);return len(M)-1
copper=mat('Burnished copper fittings','e6a964',.45,.36)
red=mat('Temple lacquer','a9423c',.20,.36)
ivory=mat('Crane wing porcelain','e6dccc',.22,.40)
ink=mat('Indigo mechanism','263851',.37,.43)
teal=mat('Petrol enamel','507c86',.30,.47)
blue=mat('Azure eye and channel veins','66d5f8',.13,.29,1.38)
coal=mat('Purple shadow tubing','2a242d',.25,.50)
cream=mat('Ivory furnace glaze','ffd0a1',.14,.42,.25)
verts=[];faces=[];mats=[];weights=[];smooths=[]
def add(p,b):
 verts.append(tuple(p));weights.append({b:1.} if isinstance(b,str) else b);return len(verts)-1
def poly(f,c,soft=False):
 faces.append(tuple(f));mats.append(c);smooths.append(soft)
def loft(rows,b,m,n=14,soft=False,shade=None):
 ids=[]
 for j,(z,x,y,w,d) in enumerate(rows):
  wts=b(z) if callable(b) else b
  ids.append([add((x+w*cos(pi/n+2*pi*i/n),y+d*sin(pi/n+2*pi*i/n),z),wts) for i in range(n)])
 for j in range(len(ids)-1):
  for i in range(n):poly([ids[j][i],ids[j][(i+1)%n],ids[j+1][(i+1)%n],ids[j+1][i]],shade(j,i) if shade else m,soft)
 poly(ids[0][::-1],m);poly(ids[-1],m)
def rod(a,b,r1,r2,bone,m,n=8,wide=1,soft=False):
 a,b=V(a),V(b);d=(b-a).normalized();u=d.cross(V((0,0,1)) if abs(d.z)<.83 else V((0,1,0))).normalized();v=d.cross(u)
 rr=[]
 for p,r in ((a,r1),(b,r2)):rr.append([add(p+r*(u*(wide*cos(2*pi*j/n))+v*sin(2*pi*j/n)),bone) for j in range(n)])
 for j in range(n):poly([rr[0][j],rr[0][(j+1)%n],rr[1][(j+1)%n],rr[1][j]],m,soft)
 poly(rr[0][::-1],m);poly(rr[1],m)
def ball(p,sc,b,m,n=12,rings=6):
 x,y,z=p;w,d,h=sc
 loft([(z-h*cos(pi*j/rings),x,y,w*max(.009,sin(pi*j/rings)),d*max(.009,sin(pi*j/rings))) for j in range(rings+1)],b,m,n,True)
def panel(points,off,b,m,edge=None):
 a=[add(p,b) for p in points];c=[add(V(p)+V(off),b) for p in points]
 poly(a,m);poly(c[::-1],m)
 for i in range(len(a)):
  j=(i+1)%len(a);poly([a[j],a[i],c[i],c[j]],m if edge is None else edge)
def ribbon(pts,w,b,m,n=7):
 for i in range(len(pts)-1):rod(pts[i],pts[i+1],w*(1-.79*i/(len(pts)-1)),w*(1-.79*(i+1)/(len(pts)-1)),b,m,n,1.2,True)
bones={}
def bone(n,a,b,p=None):bones[n]=(V(a),V(b),p)
bone('Root',(0,0,0),(0,0,.33))
bone('Core',(0,.04,.76),(0,-.21,.95),'Root')
bone('Gyro',(0,.05,1.010),(0,.11,1.36),'Core')
bone('Neck',(0,-.30,.89),(0,-.64,1.245),'Core')
bone('Head',(0,-.64,1.245),(0,-.87,1.40),'Neck')
bone('Lens',(0,-.904,1.357),(0,-1.03,1.357),'Head')
bone('Beak',(0,-.81,1.24),(0,-1.22,1.20),'Head')
bone('Tail',(0,.39,.789),(0,.808,.917),'Core')
bone('TailFan',(0,.808,.917),(0,1.108,1.017),'Tail')
legs={}
for s,k in ((-1,'L'),(1,'R')):
 a=(s*.159,.068,.702);b=(s*.185,-.092,.395);c=(s*.213,.037,.145);d=(s*.23,-.106,.062)
 n=['Coxa.'+k,'Tarsus.'+k,'Claw.'+k]
 bone(n[0],a,b,'Core');bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1]);legs[k]=(n,V(a),V(b),V(c),V(d),'Core')
 bone('Wing.Upper.'+k,(s*.29,.11,.923),(s*.77,.21,.956),'Core')
 bone('Wing.Elbow.'+k,(s*.77,.21,.956),(s*1.17,.295,1.008),'Wing.Upper.'+k)
 bone('Wing.Feather.'+k,(s*1.17,.295,1.008),(s*1.49,.42,.929),'Wing.Elbow.'+k)
 bone('Wing.Tip.'+k,(s*1.49,.42,.929),(s*1.65,.48,.892),'Wing.Feather.'+k)
 bone('Crest.'+k,(s*.10,-.64,1.426),(s*.17,-.478,1.552),'Head')
# Compact lacquer chest, overlap under wing hinges and external ornamental cage.
loft([(.57,0,.22,.137,.252),(.63,0,.123,.279,.357),(.77,0,.051,.359,.463),(.95,0,.047,.355,.432),(1.086,0,.086,.276,.352),(1.128,0,.105,.14,.203)],'Core',red,16,True,
 lambda j,i:ivory if j>=3 and i in (8,9,10,11) else copper if i in (0,5,11,15) else ink if j==0 else red)
ball((0,.10,.704),(.242,.391,.128),'Core',ink,12,5)
for j in range(3):
 a=(0,.172+j*.113,.98);b=(0,.208+j*.113,.960)
 rod(a,b,.227-j*.041,.216-j*.042,'Core',copper,12,1.15)
for s,k in ((-1,'L'),(1,'R')):
 panel([(s*.129,-.384,.87),(s*.275,-.318,.886),(s*.356,-.110,.901),(s*.368,.048,.822),(s*.259,.047,.695),(s*.232,-.162,.735)],(s*.025,-.034,.044),'Core',ivory,copper)
 panel([(s*.278,-.281,.847),(s*.362,-.093,.854),(s*.373,.02,.788),(s*.307,-.097,.772)],(s*.030,-.017,.003),'Core',ink,copper)
 ribbon([(s*.315,-.205,.867),(s*.365,-.101,.839),(s*.376,-.039,.808)],.012,'Core',blue)
 for j in range(3):rod((s*.363,.091+.091*j,.833),(s*.378,.126+.092*j,.810),.014,.018,'Core',copper,7)
# Flat orbital ring around crest/wing chassis, as shrine ornament.
def ring(rad,h,angle,b,m,w=.025,n=24,tilt=.0):
 q=rx(tilt)
 for j in range(n):
  a=angle[0]+(angle[1]-angle[0])*j/n;z=angle[0]+(angle[1]-angle[0])*(j+1)/n
  p=V((0,.144,h))+q@V((rad*cos(a),rad*sin(a),0));r=V((0,.144,h))+q@V((rad*cos(z),rad*sin(z),0))
  rod(p,r,w,w,b,m,7)
ring(.357,1.132,(0,2*pi),'Gyro',copper,.032,22,.20)
ring(.304,1.135,(.138*pi,1.882*pi),'Gyro',teal,.021,17,.20)
for j in range(8):
 a=2*pi*j/8;x=.344*cos(a);y=.144+.342*sin(a)
 ball((x,y,1.14+.058*sin(a)),(.032,.034,.027),'Gyro',blue if j%2 else cream,8,4)
# S-curved crane neck from overlapping metal vertebrae. Oval ceramic head,
# big blue viewing lens and distinct articulated origami beak.
neckpts=[(0,-.273,.859),(0,-.441,.924),(0,-.507,1.08),(0,-.614,1.204),(0,-.71,1.291)]
for j in range(4):
 a,b=map(V,neckpts[j:j+2]);boneName='Neck' if j<3 else 'Head'
 rod(a,b,.094-j*.012,.089-j*.013,boneName,ink,10)
 rod(a+(b-a)*.18,a+(b-a)*.66,.106-j*.012,.099-j*.014,boneName,ivory if j%2 else copper,10)
ball((0,-.757,1.345),(.187,.209,.137),'Head',ivory,14,6)
ball((0,-.832,1.366),(.145,.103,.115),'Head',red,14,6)
rod((0,-.852,1.363),(0,-.920,1.362),.121,.106,'Head',ink,14)
rod((0,-.906,1.361),(0,-.949,1.361),.107,.101,'Head',copper,14)
ball((0,-.959,1.361),(.086,.056,.086),'Lens',blue,12,6)
ball((-.030,-1.003,1.390),(.019,.008,.020),'Lens',ivory,8,4)
ball((+.028,-1.012,1.333),(.012,.006,.012),'Lens',teal,8,4)
# Long thin bronze beak clear even top-down at game zoom.
panel([(-.083,-.839,1.300),(.083,-.839,1.300),(.056,-1.042,1.264),(.025,-1.303,1.228),(0,-1.346,1.198),(-.030,-1.287,1.236),(-.063,-1.056,1.257)],(0,0,-.048),'Head',copper,ivory)
panel([(-.076,-.818,1.236),(.073,-.815,1.238),(.046,-1.087,1.212),(.018,-1.303,1.192),(-.044,-1.135,1.193)],(0,.003,-.025),'Beak',ink,copper)
for s,k in ((-1,'L'),(1,'R')):
 # Folkloric crane forehead ridges, feather crest in red lacquer.
 panel([(s*.074,-.768,1.421),(s*.139,-.696,1.469),(s*.246,-.485,1.568),(s*.198,-.466,1.537),(s*.104,-.583,1.439)],(s*.024,-.003,.004),'Crest.'+k,red,copper)
 ribbon([(s*.126,-.677,1.420),(s*.155,-.569,1.516),(s*.222,-.458,1.574)],.018,'Crest.'+k,ivory)
 # Nested paired wing spars: beveled porcelain plate profile, curved
 # outer ends and visible individually tracked secondary fans under frame.
 u='Wing.Upper.'+k;v='Wing.Elbow.'+k;w='Wing.Feather.'+k;tip='Wing.Tip.'+k
 rod((s*.25,.083,.918),(s*.757,.217,.944),.090,.079,u,copper,11)
 rod((s*.758,.217,.946),(s*1.18,.299,1.002),.080,.065,v,ink,10)
 rod((s*1.17,.302,1.004),(s*1.48,.448,.952),.064,.045,w,copper,10)
 ellname=u
 ball((s*.27,.106,.936),(.114,.12,.116),u,teal,11,5)
 for j in range(2):rod((s*(.318+j*.031),.106,.938),(s*(.352+j*.028),.106,.938),.068-j*.017,.061-j*.016,u,blue if j else copper,9)
 panel([(s*.307,.047,.963),(s*.48,-.055,1.006),(s*.719,.127,1.031),(s*.828,.270,.998),(s*.673,.439,.906),(s*.419,.366,.877),(s*.304,.246,.925)],(0,0,-.085),u,ivory,copper)
 panel([(s*.397,.083,1.015),(s*.505,.036,1.042),(s*.674,.16,1.065),(s*.732,.262,1.021),(s*.560,.321,.980),(s*.442,.256,.980)],(0,0,-.036),u,red,ink)
 panel([(s*.704,.126,1.003),(s*.938,.125,1.063),(s*1.176,.260,1.077),(s*1.264,.388,.990),(s*1.077,.559,.923),(s*.824,.423,.920)],(0,0,-.068),v,ivory,copper)
 panel([(s*.824,.176,1.053),(s*.952,.167,1.100),(s*1.137,.282,1.102),(s*1.145,.344,1.077),(s*.955,.329,1.053)],(0,0,-.032),v,teal,copper)
 ribbon([(s*.453,.143,1.058),(s*.570,.153,1.070),(s*.651,.213,1.060)],.014,u,blue)
 ribbon([(s*.864,.208,1.099),(s*.982,.235,1.123),(s*1.107,.288,1.109)],.014,v,blue)
 for j in range(5):
  x=1.119+.073*j;y=.22+.037*j
  panel([(s*(x-.017),y,1.011-j*.011),(s*(x+.121),y+.057,1.025-j*.008),
    (s*(1.6+.041*j),.461+.066*j,.902-j*.018),(s*(1.538+.026*j),.567+.073*j,.888-j*.019),
    (s*(x+.010),y+.252,.939-j*.011)],(0,0,-.036),w if j<4 else tip,ivory if j%2==0 else teal,copper)
 panel([(s*1.484,.332,.990),(s*1.617,.402,.976),(s*1.783,.551,.93),(s*1.743,.634,.886),(s*1.574,.573,.908)],(0,0,-.048),tip,red,copper)
 for j in range(3):
  a=(s*(1.542+.024*j),.467+.054*j,.962-.01*j);rod(a,(a[0]+s*.116,a[1]+.082,a[2]-.026),.011,.006,tip,cream,6)
 # Foreleg exterior struts/feet deliberately resemble crane talons.
 ns,a,b,c,d,p=legs[k]
 rod(a,b,.056,.042,ns[0],ink,9);rod(a.lerp(b,.13),a.lerp(b,.72),.070,.050,ns[0],ivory,9)
 rod(b,c,.043,.036,ns[1],teal,8);rod(b.lerp(c,.13),b.lerp(c,.58),.051,.046,ns[1],copper,8)
 ball(b,(.06,.06,.047),ns[0],red,9,4);rod(c,d,.049,.059,ns[2],ink,8)
 x,y,z=d
 ball((x,y,z),(.061,.073,.040),ns[2],teal,9,4)
 for i in (-1,0,1):
  pts=[(x+i*.035,y-.037,z),(x+i*.051,y-.111+abs(i)*.02,.033),(x+i*.055,y-.134+abs(i)*.02,.019)]
  ribbon(pts,.018,ns[2],copper)
# Tail paired anime panels and thin incandescent stabilizer on axial joint.
rod((0,.431,.80),(0,.828,.925),.077,.052,'Tail',ink,10)
for i in range(5):
 x=(i-2)*.071
 panel([(x*.58,.589,.886),(x*.78,.811,.939),(x*1.58,1.096-abs(i-2)*.033,.999),(x*1.41+.063,1.103-abs(i-2)*.035,1.036),(x+.036,.741,.940)],(0,0,-.043),'Tail' if i in (0,4) else 'TailFan',ivory if i%2 else red,copper)
ribbon([(0,.62,.951),(0,.843,.983),(0,1.045,1.042)],.017,'TailFan',blue)
arm=bpy.data.armatures.new('Hunter Drone · gyroscopic theatre crane');rig=bpy.data.objects.new('HunterDroneRig',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=arm.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=arm.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
mesh=bpy.data.meshes.new('Hunter Drone • lacquer and gyroscopic wings');mesh.from_pydata(verts,[],faces)
for m in M:mesh.materials.append(m)
for f,m,z in zip(mesh.polygons,mats,smooths):f.material_index=m;f.use_smooth=z
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
actor=bpy.data.objects.new('HunterDrone',mesh);bpy.context.collection.objects.link(actor);actor.parent=rig
gr={n:actor.vertex_groups.new(name=n) for n in bones}
for i,w in enumerate(weights):
 for n,value in w.items():gr[n].add([i],value,'REPLACE')
mod=actor.modifiers.new('Skin • connected wings and crane joints','ARMATURE');mod.object=rig
rest={n:arm.bones[n].matrix_local.copy() for n in bones};inverted={n:m.inverted() for n,m in rest.items()}
# Authored theatrical body cues; beam/damage are implementation separate from asset.
keys=('bob','pitch','bank','yaw','look','nod','fold','lift','flare','gyro','optics','jaw','tail','tuck')
def cue(t,**v):return t,tuple(v.get(k,0.) for k in keys)
def act(length,*k):return length,[cue(0,fold=.42),*k,cue(1,fold=.42)]
A={
 'Idle':(2.77,[cue(0,fold=.42),cue(.25,bob=.017,look=.11,fold=.43,lift=.073,gyro=.48,optics=.11,tail=.07),cue(.53,bob=.011,nod=.038,fold=.51,gyro=.75,optics=-.1),cue(.78,bob=.025,look=-.14,fold=.46,lift=.054,gyro=1.19,optics=.09,tail=-.068),cue(1,fold=.42,gyro=1.57)]),
 'IdleAlert':(2.00,[cue(0,bob=.047,nod=-.075,fold=.29),cue(.24,bob=.071,pitch=-.043,look=.18,fold=.27,lift=.14,gyro=.66,optics=.27,tail=.096),cue(.55,bob=.044,look=-.18,nod=-.055,fold=.31,gyro=1.30,optics=.20),cue(.81,bob=.063,nod=-.104,fold=.29,lift=.11,gyro=1.89,tail=.12),cue(1,bob=.047,nod=-.075,fold=.29,gyro=2.36)]),
 'IdleRelax':(3.27,[cue(0,bob=-.065,nod=.104,fold=.51),cue(.24,bob=-.044,nod=.08,fold=.46,gyro=.2,optics=-.18),cue(.53,bob=-.073,nod=.132,fold=.57,look=.063,gyro=.38),cue(.77,bob=-.049,nod=.081,fold=.54,look=-.096,gyro=.54),cue(1,bob=-.065,nod=.104,fold=.51,gyro=.785)]),
 'Hover':(1.60,[cue(0,bob=.325,pitch=-.035,fold=.12,lift=.12,tuck=.96),cue(.26,bob=.385,pitch=.029,bank=.055,look=.108,fold=.10,lift=-.095,flare=.06,gyro=1.65,tail=.10,tuck=.99),cue(.52,bob=.351,pitch=-.041,fold=.14,lift=.15,gyro=3.14,optics=.14,tuck=.91),cue(.76,bob=.405,pitch=.022,bank=-.048,look=-.108,fold=.12,lift=-.073,flare=.067,gyro=4.90,tail=-.09,tuck=.95),cue(1,bob=.325,pitch=-.035,fold=.12,lift=.12,gyro=6.283,tuck=.96)]),
 'Scan':act(1.69,cue(.23,bob=.062,pitch=-.047,look=.49,nod=-.045,fold=.36,lift=.13,gyro=.48,optics=.31,tail=.12),cue(.48,bob=.026,look=.22,fold=.40,gyro=.83,optics=.12),cue(.68,bob=.047,look=-.487,nod=.045,fold=.35,lift=-.04,gyro=1.18,optics=.35,tail=-.12),cue(.86,bob=.031,look=-.16,fold=.38,gyro=1.4,optics=.16)),
 'Listen':act(1.16,cue(.29,bob=.035,look=.19,nod=.094,fold=.34,lift=.18,gyro=.46,optics=.18),cue(.55,bob=.023,nod=-.068,look=.215,fold=.28,lift=.10,flare=.087,gyro=.72),cue(.76,bob=.048,look=-.184,nod=.069,fold=.39,gyro=.82)),
 'Sniff':act(1.53,cue(.29,bob=-.066,pitch=.101,nod=.27,look=.12,fold=.43,lift=.11,gyro=.1,optics=.30),cue(.48,bob=-.082,pitch=.124,nod=.29,look=-.104,fold=.48,gyro=.29,optics=.4,jaw=.08),cue(.71,bob=-.042,pitch=.069,nod=.151,look=.20,fold=.43,gyro=.44)),
 'Stretch':act(1.25,cue(.21,bob=-.082,pitch=.136,nod=.182,fold=.338,lift=.17,tail=.17),cue(.51,bob=.069,pitch=-.178,nod=-.097,fold=.003,lift=.408,flare=.18,gyro=.33,optics=.20,tail=.23),cue(.73,bob=.016,fold=.189,lift=.14,nod=-.059,gyro=.46)),
 'Walk':(1.06,[cue(0,bob=.016,fold=.46),cue(.23,bob=.034,pitch=.046,bank=.067,yaw=.073,look=-.068,nod=-.054,fold=.49,lift=.097,gyro=.29,tail=.126),cue(.52,bob=.016,pitch=.022,fold=.46,gyro=.59),cue(.75,bob=.032,pitch=.06,bank=-.068,yaw=-.076,look=.077,nod=-.046,fold=.49,lift=.11,gyro=.93,tail=-.13),cue(1,bob=.016,fold=.46,gyro=1.178)]),
 'Run':(.68,[cue(0,bob=-.044,pitch=.105,fold=.34,lift=.068),cue(.25,bob=.088,pitch=.165,bank=.098,yaw=.087,look=-.069,nod=.08,fold=.23,lift=.13,flare=.146,gyro=.79,tail=.21),cue(.51,bob=-.043,pitch=.144,fold=.31,lift=-.078,gyro=1.57),cue(.76,bob=.091,pitch=.161,bank=-.092,yaw=-.085,look=.073,nod=.083,fold=.235,lift=.124,flare=.143,gyro=2.36,tail=-.212),cue(1,bob=-.044,pitch=.105,fold=.34,lift=.068,gyro=3.1415)]),
 'Stalk':(1.26,[cue(0,bob=-.078,pitch=.064,nod=.12,fold=.52),cue(.26,bob=-.099,bank=.052,yaw=.076,nod=.131,look=.067,fold=.56,gyro=.38,tail=.17),cue(.53,bob=-.082,pitch=.067,nod=.119,fold=.52,gyro=.65),cue(.77,bob=-.098,bank=-.051,yaw=-.074,nod=.134,look=-.066,fold=.55,gyro=.91,tail=-.164),cue(1,bob=-.078,pitch=.064,nod=.12,fold=.52,gyro=1.178)]),
 'Circle':(1.25,[cue(0,bob=.209,bank=.132,yaw=.10,look=.205,fold=.17,lift=.079,tuck=.61),cue(.28,bob=.267,bank=.189,yaw=.18,look=.165,fold=.12,lift=.09,flare=.142,gyro=1.51,tail=-.094,tuck=.76),cue(.58,bob=.241,bank=.135,yaw=.097,look=.214,fold=.16,lift=-.060,gyro=3.17,tail=-.16,tuck=.77),cue(.78,bob=.273,bank=.173,yaw=.151,lift=.12,flare=.141,fold=.12,gyro=4.97,tuck=.75),cue(1,bob=.209,bank=.132,yaw=.10,look=.205,fold=.17,lift=.079,gyro=6.283,tuck=.61)]),
 'Fly_Orbit':(1.48,[cue(0,bob=.387,bank=-.118,yaw=.081,look=.18,fold=.09,lift=.09,tuck=.96),cue(.23,bob=.442,pitch=.036,bank=-.202,yaw=.101,look=.229,fold=.056,lift=.14,flare=.161,gyro=1.69,tail=.17,tuck=1),cue(.54,bob=.399,pitch=-.021,bank=-.165,nod=.043,fold=.10,lift=-.078,gyro=3.29,tuck=.95),cue(.77,bob=.437,bank=-.189,look=.24,fold=.079,lift=.194,flare=.12,gyro=4.85,tail=.18,tuck=.99),cue(1,bob=.387,bank=-.118,yaw=.081,look=.18,fold=.09,lift=.09,gyro=6.283,tuck=.96)]),
 'Return':(1.23,[cue(0,bob=.031,pitch=.037,fold=.41,look=.05),cue(.23,bob=.057,bank=.064,yaw=.068,nod=-.050,fold=.43,lift=.091,gyro=.57,tail=.143),cue(.53,bob=.032,pitch=.039,fold=.41,gyro=1.13,optics=.14),cue(.78,bob=.052,bank=-.064,yaw=-.071,nod=-.046,fold=.43,lift=.092,gyro=1.68,tail=-.144),cue(1,bob=.031,pitch=.037,fold=.41,gyro=2.36,look=.05)]),
 'TurnLeft':act(.75,cue(.24,bob=.037,bank=.074,yaw=.19,look=.27,fold=.35,lift=.14,gyro=.52,tail=-.16),cue(.56,bob=.021,bank=-.067,yaw=.263,look=.242,fold=.35,gyro=.79,tail=-.13)),
 'TurnRight':act(.75,cue(.25,bob=.041,bank=-.075,yaw=-.19,look=-.284,fold=.35,lift=.145,gyro=.48,tail=.17),cue(.57,bob=.023,bank=.067,yaw=-.263,look=-.238,fold=.35,gyro=.75,tail=.12)),
 'Takeoff':(1.10,[cue(0,fold=.42),cue(.21,bob=-.073,pitch=.14,nod=.102,fold=.33,lift=.19,flare=.1,gyro=.32),cue(.47,bob=.233,pitch=-.198,nod=-.12,fold=.073,lift=.196,flare=.11,gyro=1.55,tuck=.57),cue(.74,bob=.412,pitch=-.09,fold=.085,lift=-.075,gyro=3.43,tuck=.98),cue(1,bob=.325,pitch=-.035,fold=.12,lift=.12,gyro=6.283,tuck=.96)]),
 'Land':(.99,[cue(0,bob=.325,pitch=-.035,fold=.12,lift=.12,tuck=.96),cue(.25,bob=.269,pitch=-.084,nod=.12,fold=.124,lift=.26,gyro=1.4,tuck=.39),cue(.57,bob=.035,pitch=.094,nod=.088,fold=.228,lift=.25,gyro=2.53,tuck=.10),cue(.77,bob=-.073,pitch=.129,fold=.38,lift=.17,gyro=2.79),cue(1,fold=.42,gyro=3.1415)]),
 'Alert':act(.88,cue(.27,bob=.051,pitch=-.081,nod=-.147,fold=.25,lift=.16,flare=.12,gyro=.58,optics=.31),cue(.55,bob=.074,nod=-.186,lift=.24,fold=.20,gyro=.92,tail=.18,optics=.4),cue(.74,bob=.037,nod=-.083,fold=.30,gyro=1.11)),
 'Warning':(.70,[cue(0,fold=.38),cue(.21,bob=.06,pitch=-.10,nod=-.106,fold=.25,lift=.22,flare=.13,gyro=.59,optics=.25),cue(.50,bob=.123,pitch=-.113,nod=-.158,fold=.13,lift=.44,flare=.30,gyro=1.53,optics=.58,jaw=.128,tail=.27,tuck=.14),cue(.78,bob=.118,pitch=.073,nod=.142,fold=.07,lift=.41,flare=.39,gyro=2.6,optics=.79,jaw=.32,tail=.18,tuck=.15),cue(1,bob=.088,pitch=.099,nod=.16,fold=.095,lift=.35,flare=.42,gyro=3.1415,optics=.84,jaw=.31,tuck=.14)]),
 'Discharge':(.60,[cue(0,bob=.088,pitch=.099,nod=.16,fold=.095,lift=.35,flare=.42,gyro=3.1415,optics=.84,jaw=.31,tuck=.14),cue(.26,bob=.042,pitch=.137,nod=.04,fold=.06,lift=.276,flare=.40,gyro=4.07,optics=.92,jaw=.38,tuck=.08),cue(.43,bob=.019,pitch=.169,nod=.06,fold=.065,lift=.21,flare=.45,gyro=4.7,optics=1.08,jaw=.45,tuck=.04),cue(.55,bob=.104,pitch=-.105,nod=.11,fold=.055,lift=.54,flare=.57,gyro=5.40,optics=1.48,jaw=.61,tail=.43,tuck=.16),cue(.68,bob=.10,pitch=-.115,nod=.099,fold=.13,lift=.47,flare=.311,gyro=5.87,optics=.82,jaw=.35,tail=.30,tuck=.15),cue(.83,bob=.043,pitch=-.058,nod=.045,fold=.20,lift=.331,gyro=6.02,optics=.38,jaw=.14,tuck=.04),cue(1,bob=-.021,pitch=.046,fold=.31,lift=.18,gyro=6.283,optics=.15,jaw=.065)]),
 'Lunge':act(.79,cue(.21,bob=-.074,pitch=.15,nod=.163,fold=.21,lift=.19,gyro=.70,optics=.28,jaw=.19),cue(.43,bob=.317,pitch=-.127,nod=.18,fold=.061,lift=.12,flare=.25,gyro=2.51,optics=.46,jaw=.48,tuck=.86,tail=.22),cue(.64,bob=.032,pitch=.195,nod=.101,fold=.18,lift=.34,flare=.16,gyro=4.70,optics=.63,jaw=.07,tuck=.12),cue(.83,bob=-.064,pitch=.099,fold=.33,lift=.19,gyro=5.4,optics=.2)),
 'Bite':act(.62,cue(.18,bob=-.048,pitch=.104,nod=.105,look=-.09,fold=.30,lift=.18,gyro=.60,optics=.22,jaw=.71),cue(.32,bob=.047,pitch=.125,nod=.095,look=.101,fold=.23,lift=.17,gyro=.89,optics=.344,jaw=.052),cue(.60,bob=-.067,pitch=.119,look=.059,fold=.32,lift=.12,gyro=1.3,jaw=.14)),
 'Recover':(1.27,[cue(0,bob=-.021,pitch=.046,fold=.31,lift=.18,gyro=0,optics=.15,jaw=.065),cue(.26,bob=-.073,pitch=.12,nod=.112,fold=.39,lift=.121,optics=-.153,gyro=.28,tail=.095),cue(.56,bob=-.027,nod=.086,fold=.43,lift=.07,gyro=.49,optics=.09),cue(.80,bob=.024,look=.096,fold=.44,gyro=.70,optics=.18),cue(1,fold=.42,gyro=.785)]),
 'Hit':act(.53,cue(.17,bob=.084,pitch=-.161,bank=.178,look=-.27,fold=.26,lift=.28,flare=.22,gyro=-.5,optics=.45,jaw=.19,tail=.23),cue(.46,bob=-.098,pitch=.142,bank=-.113,nod=.172,fold=.40,lift=.153,gyro=.42,tail=-.16),cue(.76,bob=-.022,look=.114,fold=.40,gyro=.92)),
 'Stagger':act(.88,cue(.18,bob=.111,pitch=-.179,bank=-.295,look=.269,fold=.20,lift=.34,flare=.35,gyro=-1.27,optics=.45,jaw=.34,tail=.46,tuck=.16),cue(.43,bob=-.204,pitch=.251,bank=.31,yaw=.193,nod=.147,fold=.43,lift=.26,flare=.21,gyro=1.47,optics=-.36,tail=-.31,tuck=.08),cue(.69,bob=-.09,bank=-.123,yaw=-.117,fold=.39,lift=.17,gyro=2.1,tail=.18)),
 'Death':(1.63,[cue(0,fold=.42),cue(.14,bob=.06,pitch=-.156,bank=-.174,look=.144,fold=.19,lift=.24,flare=.13,gyro=.50,optics=.63,jaw=.29,tail=.23),cue(.41,bob=-.232,pitch=.219,bank=.19,nod=.174,fold=.22,lift=.152,flare=.11,gyro=1.64,optics=-.43,jaw=.19,tail=-.107),cue(.68,bob=-.438,pitch=.148,bank=.19,nod=.23,fold=.515,lift=-.072,gyro=1.83,optics=-.77,jaw=.11,tail=-.22,tuck=.38),cue(.85,bob=-.462,pitch=.133,bank=.10,nod=.13,fold=.59,lift=-.075,gyro=1.84,optics=-.91,jaw=.084,tail=-.22,tuck=.39),cue(1,bob=-.462,pitch=.133,bank=.10,nod=.13,fold=.59,lift=-.075,gyro=1.84,optics=-.91,jaw=.084,tail=-.22,tuck=.39)]),
 'Respawn':(.97,[cue(0,bob=-.285,pitch=.153,bank=.091,nod=.103,fold=.53,lift=-.068,gyro=0,optics=-.6,tail=-.1,tuck=.26),cue(.31,bob=-.116,pitch=.108,bank=.046,fold=.31,lift=.242,gyro=.77,optics=.46,tuck=.12),cue(.59,bob=.104,pitch=-.129,bank=-.071,nod=-.14,fold=.15,lift=.303,flare=.19,gyro=2.46,optics=.83,tail=.22,tuck=.16),cue(.81,bob=.041,nod=-.085,fold=.30,lift=.139,gyro=3.91,optics=.31),cue(1,fold=.42,gyro=4.71)])
}
# Full-turn rotor closure avoids a visible cut at the end of loop actions.
for name in ('Idle','IdleAlert','IdleRelax','Hover','Walk','Run','Stalk','Circle','Fly_Orbit','Return'):
 length,states=A[name];last=states[-1][1][9];scale=2*pi/last
 A[name]=(length,[(t,v[:9]+(v[9]*scale,)+v[10:]) for t,v in states])
def smooth(q):q=max(0,min(1,q));return q*q*(3-2*q)
def sample(keys,t):
 for i in range(1,len(keys)):
  if t<=keys[i][0]+1e-8:
   a,x=keys[i-1];b,y=keys[i];u=smooth((t-a)/(b-a));return [v+(w-v)*u for v,w in zip(x,y)]
 return keys[-1][1]
def foot(p,stride,duty,up):
 p=p%1
 if p<duty:return (p-duty/2)*stride,0
 u=(p-duty)/(1-duty);return (.5*duty+u*(1-duty)-smooth(u))*stride,16*u*u*(1-u)*(1-u)*up
wingNames=tuple(n for n in bones if n.startswith('Wing.'))
headNames=('Neck','Head','Lens','Beak','Crest.L','Crest.R')
probes={k:[] for k in ('wing','head','core','soles')}
for j,(v,w) in enumerate(zip(verts,weights)):
 n=next(iter(w));cat='wing' if n in wingNames else 'head' if n in headNames else 'core' if n in ('Core','Gyro','Tail','TailFan') else 'soles'
 probes[cat].append((V(v),n))
def evaluate(name,t):
 bob,pitch,bank,yaw,look,nod,fold,lift,flare,gyro,optics,jaw,tail,tuck=sample(A[name][1],t)
 pose={}
 def fixed(n,rot=None,stretch=1):
  a,b,p=bones[n];home=rest[n] if not p else pose[p]@inverted[p]@rest[n]
  if rot is not None:
   q=(rot@home.to_quaternion()).to_matrix().to_4x4();q.translation=home.translation;home=q
  if stretch!=1:home=home@Matrix.Diagonal((stretch,stretch,stretch,1))
  pose[n]=home
 pivot=V((0,.035,.84));turn=rz(yaw)@ry(bank)@rx(pitch)
 body=Matrix.Translation(pivot+V((0,-.093*sin(pi*t) if name=='Lunge' else 0,bob)))@turn.to_matrix().to_4x4()@Matrix.Translation(-pivot);pose['Root']=body@rest['Root']
 fixed('Core',rx(.11*pitch)@ry(.12*bank));fixed('Gyro',rz(gyro)@ry(lift*.1))
 fixed('Neck',rz(look*.52)@rx(nod*.47));fixed('Head',rz(look*.48)@rx(nod*.53))
 fixed('Lens',ry(look*.16),max(.67,1+optics*.23));fixed('Beak',rx(jaw))
 fixed('Tail',rx(.52*tail)@rz(-yaw*.55));fixed('TailFan',rx(.53*tail)@rz(-yaw*.36))
 for k,s in [('L',-1),('R',1)]:
  fixed('Crest.'+k,rx(lift*.18)@rz(s*flare*.29))
  fixed('Wing.Upper.'+k,rz(s*fold*.63)@ry(-s*(lift*.73+flare*.18)))
  fixed('Wing.Elbow.'+k,rz(s*(fold*.51-flare*.26))@ry(s*(fold*.06-lift*.25)))
  fixed('Wing.Feather.'+k,rz(s*(fold*.31-flare*.29))@ry(-s*(lift*.20+flare*.28)))
  fixed('Wing.Tip.'+k,rz(s*(fold*.18-flare*.17))@ry(-s*(lift*.23+flare*.24)))
 def orient(n,origin,tip):
  a,b,_=bones[n];q=((b-a).normalized().rotation_difference((tip-origin).normalized())@rest[n].to_quaternion()).to_matrix().to_4x4();q.translation=origin;pose[n]=q
 for k,(n,a,b,c,d,p) in legs.items():
  s=-1 if k=='L' else 1;hip=(pose[p]@inverted[p])@a
  goal=c.copy();dy=dz=0;phase=0 if k=='L' else .5
  travel={'Walk':(.42,.65,.11),'Stalk':(.27,.76,.075),'Run':(.73,.52,.182),'Return':(.365,.66,.108)}
  if name in travel:dy,dz=foot(t+phase,*travel[name])
  if name.startswith('Turn'):
   q=(1 if name=='TurnLeft' else -1)*sin(pi*t)*s
   goal.x+=q*.121;dy+=q*.113;dz+=max(0,q)*.091
  if name=='Lunge':
   d2=sin(pi*max(0,min(1,(t-.185)/.455)));dz+=d2*.182;dy+=d2*.139
  if name=='Stagger':goal.x+=bank*.093;dz+=max(0,s*bank)*.31
  goal.y+=dy;goal.z+=dz
  if tuck>0:
   # In flight, the tarsus folds backwards below the copper thorax.
   target=(pose['Core']@inverted['Core'])@V((s*.217,.22,.52))
   goal=goal.lerp(target,tuck)
  if name in ('Death','Respawn'):
   q=smooth((t-.19)/.65) if name=='Death' else 1-smooth(t/.71)
   goal.z+=q*.125;goal.y+=q*.21;goal.x+=s*q*.064
  l1=(a-b).length;l2=(b-c).length;vec=goal-hip
  L=max(.0001,min(l1+l2-.002,max(abs(l1-l2)+.002,vec.length)));di=vec.normalized();goal=hip+di*L
  pole=V((s*.12,-.92,.18));bend=(pole-di*di.dot(pole)).normalized()
  delta=(l1*l1-l2*l2+L*L)/(2*L)
  middle=hip+di*delta+bend*sqrt(max(0,l1*l1-delta*delta))
  orient(n[0],hip,middle);orient(n[1],middle,goal)
  orient(n[2],goal,goal+(rx(.84*tuck-max(0,min(.34,dz*1.2)))@(d-c)))
 # Enforce ground at lowest visible component in grounded clips only.
 # Flight poses retain their visible in-place altitude; runtime owns travel.
 sk={n:p@inverted[n] for n,p in pose.items()}
 low=min((sk[n]@v).z for ps in probes.values() for v,n in ps)
 if name in ('Death','Respawn') and (t>.14 or name=='Respawn'):
  change=.006-low
 elif name in ('Hover','Circle','Fly_Orbit','Takeoff','Land','Lunge'):
  change=max(0,.006-low)
 else:
  change=max(-.10,.006-low)
 for p in pose.values():p.translation.z+=change
 return pose
rig.animation_data_create();scene=bpy.context.scene;scene.render.fps=30
for name,(seconds,points) in A.items():
 actn=bpy.data.actions.new(name);actn.use_fake_user=True;rig.animation_data.action=actn
 count=round(seconds*scene.render.fps)
 for frame in range(count+1):
  pose=evaluate(name,frame/count)
  for n,(_,__,p) in bones.items():
   pb=rig.pose.bones[n];pb.rotation_mode='QUATERNION'
   basis=inverted[n]@pose[n] if not p else inverted[n]@rest[p]@pose[p].inverted()@pose[n]
   loc,q,scale=basis.decompose();pb.location=loc
   if frame and pb.rotation_quaternion.dot(q)<0:q.negate()
   pb.rotation_quaternion=q;pb.scale=scale
   pb.keyframe_insert('location',frame=frame,group=n);pb.keyframe_insert('rotation_quaternion',frame=frame,group=n)
   if n=='Lens':pb.keyframe_insert('scale',frame=frame,group=n)
 for fc in actn.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
 rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,actn);track.mute=True
scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);actor.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(D/'hunterdrone.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'hunterdrone.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,export_optimize_animation_size=True,export_keep_originals=False,export_def_bones=False)
(D/'hunterdrone-source.json').write_text(json.dumps({'asset':'Original Hunter Drone • lacquer shrine crane','version':1,'forwardBlender':'-Y','forwardBabylon':'+Z','unit':'Blender meters','bones':list(bones),'clips':{k:v[0] for k,v in A.items()},'markers':{'Discharge':.55,'Lunge':.64,'Bite':.32},'motion':'Hover/Circle/Fly_Orbit are in-place visual altitude only; playfield owns translation/telegraph/damage. Death grounded and Respawn reassemble in place.','provenance':'Original textured-by-material geometry and animations, no external assets.'},indent=2))
