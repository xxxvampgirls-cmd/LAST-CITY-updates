"""Original Aket scarab game asset for LAST CITY. Blender 4.3+, no external textures."""
import bpy, math, sys, os, json
from mathutils import Matrix,Vector,Quaternion
from pathlib import Path
from math import pi,sin,cos,sqrt
D=Path(__file__).parent
if '--out' in sys.argv: D=Path(sys.argv[sys.argv.index('--out')+1])
D.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
V=Vector; ry=lambda a:Quaternion((0,1,0),a); rx=lambda a:Quaternion((1,0,0),a); rz=lambda a:Quaternion((0,0,1),a)
def color(h):
 a=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in a)
M=[]
def material(n,h,metal=.0,rgh=.6,em=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*color(h),1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 for k,v in {'Base Color':m.diffuse_color,'Metallic':metal,'Roughness':rgh,'Emission Color':m.diffuse_color,'Emission Strength':em}.items():bs.inputs[k].default_value=v
 M.append(m);return len(M)-1
gold=material('Kintsugi gilding','efb651',.45,.36)
red=material('Deep cinnabar • lacquer','a32d30',.31,.39)
light=material('Porcelain champaign gold','f2d59a',.30,.43)
iron=material('Blackened steel composite','2c2927',.40,.45)
dark=material('Warm umber segmentation','482821',.25,.48)
halo=material('Scarab sun core','ffc46e',.15,.34,1.65)
obs=material('Undershell iron','111b27',.32,.47)
jade=material('Green enamel and optic','76efd1',.12,.29,1.1)
verts=[];faces=[];mats=[];weights=[]
def add(p,b):
 verts.append(tuple(p)); weights.append({b:1} if isinstance(b,str) else b); return len(verts)-1
def poly(f,m): faces.append(tuple(f));mats.append(m)
def yloft(rows,b,m,n=12,shade=None):
 """Ellipse sections along chosen y with optional x center and uneven faceting."""
 ids=[]
 for j,(y,z,w,h,*extra) in enumerate(rows):
  sx=extra[0] if extra else 0
  ids.append([add((sx+w*cos(2*pi*i/n+pi/n),y,z+h*sin(2*pi*i/n+pi/n)),b) for i in range(n)])
 normal=rows[-1][0]<rows[0][0]
 for j in range(len(ids)-1):
  for i in range(n):
   face=[ids[j][i],ids[j][(i+1)%n],ids[j+1][(i+1)%n],ids[j+1][i]]
   poly(face if normal else face[::-1],shade(j,i) if shade else m)
 poly(ids[0] if normal else ids[0][::-1],m);poly(ids[-1][::-1] if normal else ids[-1],m)
def rod(a,b,r1,r2,bone,m,n=8,wide=1,pattern=None):
 a,b=V(a),V(b);line=(b-a).normalized()
 u=line.cross(V((0,0,1)) if abs(line.z)<.81 else V((0,1,0))).normalized();v=line.cross(u)
 pp=[]
 for p,r in ((a,r1),(b,r2)):
  pp.append([add(p+u*(r*cos(2*pi*j/n))*wide+v*(r*sin(2*pi*j/n)),bone) for j in range(n)])
 for i in range(n): poly((pp[0][i],pp[0][(i+1)%n],pp[1][(i+1)%n],pp[1][i]),pattern(i) if pattern else m)
 poly(pp[0][::-1],m);poly(pp[1],m)
def ell(p,sc,b,m,n=10,rings=5,shade=None):
 x,y,z=p;w,h,t=sc
 yloft([(y+h*cos(pi*j/rings),z,w*max(.01,sin(pi*j/rings)),t*max(.01,sin(pi*j/rings)),x) for j in range(rings+1)],b,m,n,shade)
def panel(points,off,bone,m,edge=None):
 """Extruded sculpted plates, with a gold side bevel."""
 a=[add(p,bone) for p in points];b=[add(V(p)+V(off),bone) for p in points]
 poly(a,m);poly(b[::-1],m)
 for i in range(len(a)):j=(i+1)%len(a);poly((a[j],a[i],b[i],b[j]),m if edge is None else edge)
bones={}
def bone(n,a,b,p=None):bones[n]=(V(a),V(b),p)
bone('Root',(0,0,0),(0,0,.28))
bone('Abdomen',(0,.46,.76),(0,.94,.75),'Root')
bone('Thorax',(0,-.05,.70),(0,-.48,.75),'Root')
bone('Head',(0,-.62,.72),(0,-1.02,.68),'Thorax')
bone('Horn',(0,-.83,.77),(0,-1.02,1.10),'Head')
for side,k in ((-1,'L'),(1,'R')):
 bone('Wingcase.'+k,(side*.14,.03,.98),(side*.22,.87,.83),'Abdomen')
 bone('Wing.'+k,(side*.20,.14,.80),(side*.54,.84,.76),'Wingcase.'+k)
 bone('Mandible.'+k,(side*.19,-.94,.59),(side*.42,-1.26,.55),'Head')
 bone('Antenna.'+k,(side*.19,-.83,.785),(side*.43,-1.06,.885),'Head')
legs={}
for sign,k in ((-1,'L'),(1,'R')):
 for i in range(3):
  y=[-.50,-.045,.48][i]; z=[.62,.62,.66][i]
  a=(sign*(.31+i*.015),y,z);b=(sign*[.73,.82,.75][i],y+[.05,.11,.22][i],z+[.11,.18,.13][i])
  c=(sign*[.89,1.02,.94][i],y+[-.27,.01,.32][i],.181)
  d=(sign*[.96,1.08,1.02][i],c[1]-.09,.098)
  n=[f'Coxa.{i+1}.{k}',f'Tibia.{i+1}.{k}',f'Tarsus.{i+1}.{k}'];p='Thorax' if i<2 else 'Abdomen'
  bone(n[0],a,b,p);bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1]);legs[(k,i)]=(n,V(a),V(b),V(c),V(d),p)
# Dark segmented ventral body visibly suspended on six legs.
yloft([(-.92,.61,.16,.15),(-.73,.682,.36,.20),(-.41,.702,.46,.28),(-.09,.69,.405,.25),(.12,.67,.34,.17)],'Thorax',obs,16)
yloft([(-.31,.66,.36,.22),(.12,.66,.45,.246),(.59,.66,.54,.245),(.97,.65,.42,.22),(1.16,.68,.24,.128),(1.23,.70,.12,.078)],'Abdomen',dark,16)
for i in range(6):
 y=-.06+i*.188
 rod((0,y,.67),(0,y+.069,.665),.29+sin(pi*i/6)*.09,.30+sin(pi*i/6)*.09,'Abdomen',red if i==4 else iron,12,1.55)
# Pronotum is an independent shield dome, gold lined like a samurai breastplate.
yloft([(-.74,.72,.255,.155),(-.54,.786,.432,.232),(-.33,.81,.510,.285),(-.17,.79,.48,.25),(.04,.782,.351,.205)],'Thorax',red,18,shade=lambda j,i:gold if i in (0,8,9,17) else light if i in (3,5) else red if i<9 else dark)
yloft([(-.62,.735,.29,.129),(-.58,.750,.394,.211),(-.48,.80,.435,.257)],'Thorax',gold,17,shade=lambda j,i:gold if i%5 else light)
# Pair of rounded, separable wing cases with colored tiers and seam.
for sign,side in ((-1,'L'),(1,'R')):
 b='Wingcase.'+side
 rows=[(-.19,.69,.139,.115),(-.04,.75,.29,.285),(.20,.765,.535,.39),(.55,.745,.60,.43),(.86,.714,.51,.370),(1.12,.70,.32,.265),(1.28,.704,.13,.145),(1.33,.704,.02,.047)]
 def f(row,u,outer=0):
  y,z,w,h=row
  return (sign*(.019+(w+outer*h)*sin(u*pi*.542)),y,z+(h+outer*.032)*cos(u*pi*.52))
 r=[[add(f(row,i/10),b) for i in range(11)] for row in rows]
 for j in range(len(r)-1):
  for i in range(10):
   a=[r[j][i],r[j+1][i],r[j+1][i+1],r[j][i+1]]
   poly(a if sign==1 else a[::-1],gold if i in (0,8,9) or j==6 else light if i in (1,7) and j not in (0,5) else red if i in (4,5,6) else dark)
 # faceted armored lower edge and visible colored seam
 for i in range(len(rows)-1):
  a=V(f(rows[i],1));c=V(f(rows[i+1],1))
  rod(a,c,.035,.033,b,gold,6);rod(a+V((0,0,-.035)),c+V((0,0,-.035)),.028,.029,b,obs,6)
 for x in (.04,.31,.57,.79):
  for j in range(1,len(rows)-2):
   a=f(rows[j],x,.012);c=f(rows[j+1],x,.01)
   rod(a,c,.009,.009,b,light if x in (.04,.79) else dark,6)
 # Raised ceremonial diamond stripe. Tangential plates follow the shell rather than float.
 for j,x in enumerate((.31,.43,.55,.66)):
  p=V(f(rows[3],x,.004));m=V(f(rows[2],x+.025,.011));j2=V(f(rows[4],x-.06,.01))
  rod(m,p,.025,.033,b,gold if j!=2 else light,7);rod(p,j2,.032,.017,b,gold if j!=2 else light,7)
 # Opening case reveals folded antenna-like wings: no opacity, fragile structured ceramic.
 bw='Wing.'+side
 panel([(sign*.19,.10,.82),(sign*.42,.29,.831),(sign*.66,.70,.81),(sign*.58,1.11,.75),(sign*.30,.95,.80),(sign*.23,.66,.813)],(0,0,.014),bw,iron,gold)
 for j in range(4):
  a=(sign*(.25+j*.023),.25+j*.12,.851);e=(sign*(.48+j*.025),.57+j*.12,.838)
  rod(a,e,.008,.013,bw,gold,6)
 # gold lamellar lower skirts over abdomen below shell
 for i in range(4):
  y=.02+i*.245
  panel([(sign*.366,y,.694),(sign*.503,y+.12,.745),(sign*.468,y+.23,.603),(sign*.347,y+.182,.544)],(sign*.018,0,0),'Abdomen',red if i%2 else dark,gold)
# Sculpted skull, relief optic tracking and samurai crown horn.
yloft([(-.61,.731,.25,.160),(-.80,.731,.342,.211),(-1.03,.697,.29,.165),(-1.126,.667,.174,.119)],'Head',iron,15,
 shade=lambda j,i:gold if i in (2,3,4,5) else red if i in (0,1,6,7) else obs)
panel([(-.155,-.843,.909),(-.129,-.99,.859),(0,-1.116,.801),(.129,-.99,.859),(.155,-.843,.909),(0,-.818,.956)],(0,0,.018),'Head',light,gold)
rod((0,-.866,.822),(0,-1.008,1.004),.109,.087,'Horn',dark,10)
rod((0,-1.008,1.004),(0,-1.19,1.226),.088,.032,'Horn',gold,10)
rod((0,-1.19,1.226),(0,-1.365,1.29),.031,.003,'Horn',light,8)
for s,k in ((-1,'L'),(1,'R')):
 panel([(s*.245,-.858,.801),(s*.327,-.899,.754),(s*.252,-1.045,.701),(s*.224,-1.01,.721)],(s*.025,0,.012),'Head',obs,gold)
 panel([(s*.262,-.875,.799),(s*.347,-.912,.759),(s*.270,-1.033,.711),(s*.247,-1.001,.73)],(s*.012,0,.009),'Head',jade,jade)
 ell((s*.37,-.827,.66),(.078,.09,.091),'Head',red,9)
 for j in range(4):
  rod((s*.355,-.62+j*.08,.89),(s*.421,-.57+j*.08,.93),.015,.019,'Thorax',light if j%2 else halo,8)
 # Matched hooked pincers: bifurcating serrations and gilded cutting edge.
 m='Mandible.'+k
 jaw=[(s*.159,-.91,.602),(s*.330,-1.063,.604),(s*.441,-1.235,.588),(s*.451,-1.386,.583),(s*.369,-1.534,.598),(s*.242,-1.591,.614),(s*.159,-1.542,.630),(s*.290,-1.478,.633),(s*.337,-1.359,.629),(s*.263,-1.211,.634),(s*.153,-1.089,.654)]
 panel(jaw,(0,0,-.095),m,iron,dark);panel(jaw[1:6]+[jaw[7],jaw[9]],(0,0,.033),m,gold,red)
 for i in range(5):
  x=s*(.24+.023*i);y=-1.13-i*.068;z=.622
  rod((x,y,z),(x-s*.069,y-.054,z-.009),.023,.005,m,light,6)
 ant='Antenna.'+k
 nodes=[(s*.2,-.832,.788),(s*.38,-.887,.912),(s*.497,-.995,1.018),(s*.551,-1.11,1.001)]
 for i in range(3):rod(nodes[i],nodes[i+1],.028-i*.005,.022-i*.005,ant,dark if i<2 else gold,6)
 ell(nodes[-1],(.036,.053,.034),ant,halo,8)
# Abdomen underside daylight rivets. Triple leg armor profile per side:
# fore hooks angle down; middle legs stabilize; rear limbs provide drive.
for (k,i),(n,a,b,c,d,p) in legs.items():
 s=-1 if k=='L' else 1
 for j,(start,end,part,r) in enumerate([(a,b,n[0],[.123,.158,.149][i]),(b,c,n[1],[.092,.095,.107][i])]):
  v=end-start
  rod(start,end,r*.78,r*.35,part,obs,8)
  rod(start+v*.15,start+v*.79,r*1.06,r*.62,part,red if not j else gold,9,pattern=lambda j:gold if j in [1,2,3] else iron if j in (5,6) else red)
  rod(start+v*.58,start+v*.65,r*.78,r*.76,part,light,8)
  ell(end,(r*.51,r*.58,r*.55),part,iron,8,4)
  if j:
   for nsp in range(2):
    q=start+v*(.41+nsp*.181)
    rod(q,q+V((s*(.11-.024*nsp),.04,.01)),.030,.005,part,dark,6)
 rod(c,d,.063,.054,n[2],iron,9)
 x,y,z=d
 ell((x,y-.05,z-.02),(.070,.113,.062),n[2],obs,10,4)
 for j in (-1,1):
  a=(x+.039*j,y-.103,.059);b=(x+.049*j,y-.185,.013)
  rod(a,b,.024,.006,n[2],gold,7)
arm=bpy.data.armatures.new('Aket scarab · 6 independent limbs');rig=bpy.data.objects.new('ScarabRig',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=arm.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=arm.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
mesh=bpy.data.meshes.new('Aket scarab • compact skinned mesh');mesh.from_pydata(verts,[],faces)
for m in M:mesh.materials.append(m)
for f,m in zip(mesh.polygons,mats):f.material_index=m
import bmesh
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
actor=bpy.data.objects.new('Scarab',mesh);bpy.context.collection.objects.link(actor);actor.parent=rig
gr={n:actor.vertex_groups.new(name=n) for n in bones}
for i,w in enumerate(weights):
 for n,value in w.items():gr[n].add([i],value,'REPLACE')
mod=actor.modifiers.new('Skin • scarab anatomy','ARMATURE');mod.object=rig
rest={n:arm.bones[n].matrix_local.copy() for n in bones};inverted={n:m.inverted() for n,m in rest.items()}
# 29 original motion scores. Params are meters/radians: bob, pitch, bank,
# turn, head look/nod, hinge openings, mandibular extension and feelers.
def cue(t,**values):
 order=('bob','pitch','roll','yaw','look','nod','shell','fan','jaw','asym','antenna','rump')
 return t,tuple(values.get(k,0.) for k in order)
def action(length,*keys):return (length,[cue(0),*keys,cue(1)])
A={
 'Idle':action(2.8,cue(.27,bob=.023,nod=.056,jaw=.19,antenna=.15),cue(.55,bob=.011,look=-.13,shell=.057,antenna=-.19),cue(.79,bob=.022,look=.11,jaw=.10)),
 'IdleAlert':(1.92,[cue(0,bob=.064,nod=-.12,antenna=.18),cue(.31,bob=.092,pitch=-.065,look=.13,jaw=.22,antenna=.31),cue(.66,bob=.069,nod=-.15,look=-.105,jaw=.18,antenna=.13),cue(1,bob=.064,nod=-.12,antenna=.18)]),
 'IdleRelax':(3.1,[cue(0,bob=-.086,nod=.15,jaw=.019,antenna=-.2),cue(.26,bob=-.061,nod=.105,antenna=-.05),cue(.53,bob=-.087,nod=.153,jaw=.063,antenna=-.19),cue(.78,bob=-.069,nod=.12,antenna=-.08),cue(1,bob=-.086,nod=.15,jaw=.019,antenna=-.2)]),
 'Sniff':action(1.66,cue(.28,bob=-.09,pitch=.14,nod=.29,look=.08,antenna=.36),cue(.49,bob=-.12,pitch=.15,nod=.36,jaw=.12,asym=.12,antenna=-.18),cue(.69,bob=-.087,nod=.21,look=-.18,antenna=.27)),
 'Scan':action(2.1,cue(.21,bob=.041,nod=-.088,look=.36,antenna=.24),cue(.49,bob=.03,look=.17,asym=.12),cue(.70,bob=.029,nod=-.065,look=-.36,antenna=-.29)),
 'Listen':action(1.30,cue(.29,bob=.032,look=.17,antenna=.41,asym=.1),cue(.49,look=.3,antenna=-.27),cue(.72,look=-.18,antenna=.25)),
 'Stretch':action(1.73,cue(.35,bob=-.11,pitch=.12,nod=.23,shell=.41,fan=.30,antenna=.12),cue(.61,bob=-.15,pitch=.08,nod=.29,shell=.59,fan=.45,jaw=.19),cue(.84,bob=-.047,shell=.20,fan=.17)),
 'Yawn':action(1.42,cue(.25,bob=.04,nod=-.16,jaw=.52,asym=.11,antenna=.2),cue(.52,bob=.026,nod=-.18,jaw=.60,asym=-.13),cue(.74,bob=.016,jaw=.21,nod=.07)),
 'Walk':(1.04,[cue(0,bob=.019),cue(.25,bob=-.008,roll=.042,pitch=.036,nod=-.038,antenna=.156),cue(.5,bob=.028,look=.041,antenna=-.05),cue(.75,bob=-.009,roll=-.040,pitch=.033,nod=-.034,antenna=-.14),cue(1,bob=.019)]),
 'Run':(.59,[cue(0,bob=-.030,nod=.05),cue(.25,bob=.088,pitch=-.041,roll=.068,nod=.075,jaw=.20,antenna=.24),cue(.5,bob=-.025,pitch=.054,nod=-.025,antenna=-.19),cue(.75,bob=.084,pitch=-.047,roll=-.058,jaw=.19,antenna=-.15),cue(1,bob=-.030,nod=.05)]),
 'Stalk':(1.31,[cue(0,bob=-.105,nod=.12),cue(.23,bob=-.13,roll=.024,nod=.175,look=.08,antenna=.09),cue(.55,bob=-.097,pitch=.036,nod=.132,look=-.05),cue(.80,bob=-.13,roll=-.03,nod=.15,antenna=-.12),cue(1,bob=-.105,nod=.12)]),
 'Circle':(1.27,[cue(0,bob=-.040,yaw=.05,look=.18),cue(.25,bob=-.061,roll=.056,yaw=.13,look=.18,nod=.09),cue(.54,bob=-.032,yaw=.09,look=.156,asym=.13),cue(.78,bob=-.067,roll=-.046,look=.18),cue(1,bob=-.040,yaw=.05,look=.18)]),
 'Return':(1.19,[cue(0,bob=.024,nod=.09),cue(.24,bob=-.016,roll=.046,antenna=.25),cue(.5,bob=.030,nod=.11,jaw=.12),cue(.75,bob=-.015,roll=-.065,antenna=-.23),cue(1,bob=.024,nod=.09)]),
 'TurnLeft':action(.73,cue(.26,bob=.025,yaw=.16,look=.28,roll=.06),cue(.57,yaw=.26,look=.22,roll=-.042,antenna=.3)),
 'TurnRight':action(.73,cue(.27,bob=.027,yaw=-.16,look=-.28,roll=-.057),cue(.61,yaw=-.25,look=-.23,roll=.046,antenna=-.28)),
 'Alert':action(.98,cue(.26,bob=.095,pitch=-.075,nod=-.16,shell=.11,jaw=.2,antenna=.36),cue(.62,bob=.047,nod=-.14,look=.13,antenna=.22)),
 'Shell':(1.18,[cue(0,bob=-.02,shell=.40,fan=.44,jaw=.24),cue(.32,bob=-.16,pitch=.057,nod=.19,shell=.25,fan=.18,antenna=-.30),cue(.57,bob=-.225,pitch=.082,nod=.24,antenna=-.33),cue(1,bob=-.225,pitch=.082,nod=.24,antenna=-.33)]),
 'Unshell':(1.03,[cue(0,bob=-.225,pitch=.082,nod=.24,antenna=-.33),cue(.27,bob=-.16,pitch=.06,shell=.34,fan=.31),cue(.58,bob=.042,pitch=-.06,shell=.20,fan=.53,antenna=.2),cue(1)]),
 'Warning':(1.03,[cue(0),cue(.23,bob=.034,pitch=-.06,jaw=.35,antenna=.3,shell=.22,fan=.20),cue(.48,bob=.092,pitch=-.104,nod=-.13,jaw=.49,shell=.53,fan=.4),cue(.78,bob=-.097,pitch=.07,nod=.13,antenna=-.17,jaw=.41,shell=.22),cue(1,bob=-.112,pitch=.085,jaw=.18,nod=.09)]),
 'Charge':(.82,[cue(0,bob=-.112,pitch=.085,jaw=.18,nod=.09),cue(.23,bob=-.052,pitch=.091,jaw=.35,antenna=.19),cue(.43,bob=.093,pitch=-.063,jaw=.535,antenna=-.26),cue(.64,bob=-.065,pitch=.102,nod=.155,jaw=.02,antenna=.24,shell=.074),cue(.84,bob=-.036,pitch=.097,nod=.07),cue(1)]),
 'Lunge':action(.69,cue(.24,bob=-.15,pitch=.10,nod=.145,jaw=.43),cue(.43,bob=.126,pitch=-.10,nod=.095,jaw=.45),cue(.646,bob=-.061,pitch=.119,nod=.13,jaw=.045,shell=.082),cue(.81,bob=-.041,nod=.09)),
 'Bite':action(.60,cue(.14,bob=-.037,pitch=-.041,nod=.14,jaw=.58,asym=.08),cue(.30,bob=-.056,pitch=.069,nod=.115,jaw=.005,antenna=.24),cue(.62,bob=-.03,look=-.08,jaw=.085,antenna=-.18)),
 'SwipeLeft':action(.77,cue(.20,bob=.06,roll=-.14,look=-.21,jaw=.25),cue(.49,bob=.03,yaw=.21,roll=.17,look=.16,asym=.25,shell=.2),cue(.70,bob=-.08,yaw=.134,nod=.17)),
 'SwipeRight':action(.77,cue(.21,bob=.052,roll=.125,look=.215,jaw=.258),cue(.50,bob=.032,yaw=-.205,roll=-.17,look=-.21,asym=-.27,shell=.21),cue(.73,bob=-.077,yaw=-.135,nod=.172)),
 'Recover':(1.41,[cue(0,bob=-.104,pitch=.08,nod=.14,jaw=.07,antenna=-.1),cue(.26,bob=-.110,nod=.16,shell=.089,antenna=.134),cue(.59,bob=-.032,pitch=.031,nod=.072,jaw=.131),cue(1)]),
 'Hit':action(.51,cue(.18,bob=.047,pitch=-.154,roll=.127,look=.19,jaw=.23,antenna=.32),cue(.48,bob=-.103,pitch=.118,roll=-.109,nod=.144,shell=.16,asym=.2),cue(.76,bob=-.032,pitch=.052,nod=.05)),
 'Stagger':action(.89,cue(.17,bob=.063,pitch=-.16,roll=-.16,look=-.249,shell=.23,jaw=.40),cue(.44,bob=-.14,pitch=.16,roll=.24,yaw=.13,look=.167,shell=.29,fan=.15),cue(.67,bob=-.079,roll=-.125,yaw=-.10,antenna=.25),cue(.85,roll=.075)),
 'Death':(1.72,[cue(0),cue(.14,bob=-.085,pitch=-.079,roll=-.115,nod=-.14,jaw=.38,antenna=.29),cue(.42,bob=-.32,pitch=.13,roll=.235,yaw=.11,shell=.35,fan=.20,jaw=.21),cue(.71,bob=-.51,pitch=.034,roll=-.105,nod=.17,shell=.14,antenna=-.26,jaw=.095),cue(.87,bob=-.53,pitch=.026,roll=.075,nod=.15,shell=.08,antenna=-.24,jaw=.085),cue(1,bob=-.53,pitch=.026,roll=.075,nod=.15,shell=.08,antenna=-.24,jaw=.085)]),
 'Respawn':(1.33,[cue(0,bob=-.28,roll=.25,pitch=.06,nod=.17,shell=.20,antenna=-.1),cue(.32,bob=-.17,roll=.10,pitch=.14,shell=.58,fan=.43,jaw=.21),cue(.57,bob=.027,roll=-.06,pitch=-.083,nod=-.15,shell=.29,fan=.24,jaw=.20),cue(1)])
}
def smooth(q):q=max(0,min(1,q));return q*q*(3-2*q)
def sample(keys,t):
 for i in range(1,len(keys)):
  if t<=keys[i][0]+1e-8:
   a,x=keys[i-1];b,y=keys[i];u=smooth((t-a)/(b-a));return [v+(w-v)*u for v,w in zip(x,y)]
 return keys[-1][1]
def foot_path(p,stride,duty,up):
 p=p%1
 if p<duty:return (p-duty/2)*stride,0
 u=(p-duty)/(1-duty);return (.5*duty+u*(1-duty)-smooth(u))*stride,16*u*u*(1-u)*(1-u)*up
def evaluate(name,t):
 bob,pitch,roll,yaw,look,nod,shell,fan,jaw,asym,antenna,rump=sample(A[name][1],t)
 pose={}
 def fixed(n,rot=None):
  a,b,p=bones[n];home=rest[n] if not p else pose[p] @ inverted[p] @ rest[n]
  if rot is not None:
   q=(rot @ home.to_quaternion()).to_matrix().to_4x4();q.translation=home.translation;home=q
  pose[n]=home
 center=V((0,0,.68));turn=rz(yaw)@ry(roll)@rx(pitch)
 body=Matrix.Translation(center+V((0,-.060*sin(pi*t) if name in ('Charge','Lunge') else 0,bob))) @ turn.to_matrix().to_4x4() @ Matrix.Translation(-center)
 pose['Root']=body@rest['Root']
 fixed('Abdomen',rx(-pitch*.35+rump)@ry(-roll*.15));fixed('Thorax',rx(pitch*.09))
 fixed('Head',rx(nod)@rz(look));fixed('Horn',rx(-.11*nod))
 for k,s in [('L',-1),('R',1)]:
  fixed('Mandible.'+k,rz(s*(jaw+s*asym*.3))@rx(-.14*jaw))
  fixed('Antenna.'+k,rz(s*(antenna*.25+s*look*.43))@ry(-s*.24*antenna)@rx(antenna*.55))
  fixed('Wingcase.'+k,ry(-s*shell*.91)@rz(-s*shell*.36))
  fixed('Wing.'+k,ry(-s*fan*.48)@rz(-s*fan*.63))
 def orient(n,origin,tip):
  a,b,_=bones[n];q=((b-a).normalized().rotation_difference((tip-origin).normalized())@rest[n].to_quaternion()).to_matrix().to_4x4();q.translation=origin;pose[n]=q
 for (k,i),(names,a,b,c,d,parent) in legs.items():
  s=-1 if k=='L' else 1;hip=(pose[parent]@inverted[parent])@a
  goal=c.copy();dy=dz=0.
  ph=(0 if (i+(k=='R'))%2==0 else .5)+[0,.024,.048][i]
  profiles={'Walk':(.47,.62,.125),'Stalk':(.26,.76,.061),'Run':(.77,.52,.20),'Return':(.38,.66,.111)}
  if name in profiles:dy,dz=foot_path(t+ph,*profiles[name])
  if name=='Circle':
   fx,dz=foot_path(t+ph,.21,.63,.082);goal.x+=fx;dy=fx*(.68 if i==0 else -.23)
  if name.startswith('Turn'):
   q=(1 if name=='TurnLeft' else -1)*sin(pi*t)*(1-i)
   goal.x+=q*.119;dy+=s*q*.10;dz+=max(0,s*q)*.087
  if name in ('Charge','Lunge'):
   envelope=sin(pi*t)
   # Tripod plant/swing pairs during the dash, ending planted at impact.
   q=min(1,t/.64)
   v,h=foot_path(2*q+ph,.29,.58,.14)
   if t<.64:dy+=v*envelope;dz+=h*envelope
   if name=='Lunge':dz+=max(0,sin(pi*min(1,max(0,(t-.16)/.486))))*.155
  if name in ('Shell','Unshell'):
   q=smooth(t/.61) if name=='Shell' else 1-smooth(t/.64)
   goal.x-=s*.12*q;goal.y+=.064*q if i==0 else -.04*q
  if name=='Stretch':dy-=sin(pi*t)*([.16,.02,-.09][i])
  if name.startswith('Swipe') and i==0 and ((k=='L')==(name=='SwipeLeft')):
   q=sin(pi*t)**2;goal.x+=s*q*.14;dy-=q*.169;dz+=q*.24
  if name in ('Hit','Stagger') and abs(roll)>.065 and s*roll<0: dz+=abs(roll)*.43;dy+=.12*sin(pi*t)
  if name in ('Death','Respawn'):
   u=smooth((t-.12)/.60) if name=='Death' else 1-smooth(t/.68)
   goal=c.lerp(body@c,u)
   # Tuck legs into flexion under progressive belly collapse, not a rollover.
   if name=='Death':
    goal.x-=s*u*(.36 if i!=1 else .29);goal.y+=u*[.11,-.045,-.18][i];goal.z+=u*(.42 if i!=1 else .435)
   else:
    goal.x-=s*u*.23;goal.y+=u*[.12,-.085,-.17][i];goal.z+=u*(.10 if s>0 else .035)
  goal.y+=dy;goal.z+=dz
  l1=(a-b).length;l2=(b-c).length
  vec=goal-hip;dlen=max(.0001,min(l1+l2-.002,max(abs(l1-l2)+.003,vec.length)))
  direction=vec.normalized();goal=hip+direction*dlen
  pole=V((s*.74,.105,.86))
  if name in ('Death','Respawn'):pole=turn@pole
  bend=(pole-direction*direction.dot(pole)).normalized()
  along=(l1*l1-l2*l2+dlen*dlen)/(2*dlen)
  knee=hip+direction*along+bend*sqrt(max(0,l1*l1-along*along))
  orient(names[0],hip,knee);orient(names[1],knee,goal)
  lower=d-c
  if name=='Death':lower=Quaternion((0,1,0),roll*smooth((t-.12)/.50))@lower
  elif dz>.04:lower=rx(-min(.3,dz*1.7))@lower
  orient(names[2],goal,goal+lower)
 if name in ('Death','Respawn') and (t>.14 or name=='Respawn'):
  skin={n:p@inverted[n] for n,p in pose.items()}
  z=min((skin[next(iter(w))]@V(v)).z for v,w in zip(verts,weights))
  for mat in pose.values():mat.translation.z+=.001-z
 return pose
rig.animation_data_create()
fps=30;bpy.context.scene.render.fps=fps
for name,(seconds,points) in A.items():
 act=bpy.data.actions.new(name);act.use_fake_user=True;rig.animation_data.action=act
 count=round(seconds*fps)
 for frame in range(count+1):
  pose=evaluate(name,frame/count)
  for n,(_,__,p) in bones.items():
   pb=rig.pose.bones[n];pb.rotation_mode='QUATERNION'
   basis=inverted[n]@pose[n] if not p else inverted[n]@rest[p]@pose[p].inverted()@pose[n]
   pb.location=basis.to_translation();q=basis.to_quaternion()
   if frame and pb.rotation_quaternion.dot(q)<0:q.negate()
   pb.rotation_quaternion=q;pb.keyframe_insert('location',frame=frame,group=n);pb.keyframe_insert('rotation_quaternion',frame=frame,group=n)
 for fc in act.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
 rig.animation_data.action=None
 track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,act);track.mute=True
scene=bpy.context.scene;scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);actor.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(D/'scarab.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'scarab.glb'),export_format='GLB',use_selection=True,
 export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
 export_optimize_animation_size=True,export_keep_originals=False,export_def_bones=False)
(D/'scarab-source.json').write_text(json.dumps({'asset':'Original scarab • Aket','version':1,'unit':'Blender meters','forwardBlender':'-Y','forwardBabylon':'+Z','bones':list(bones),'vertices':len(verts),'faces':len(faces),'clips':{k:v[0] for k,v in A.items()},'movement':{'Stalk':{'speed':.20,'planted':.76},'Walk':{'speed':.45,'planted':.62},'Run':{'speed':1.31,'planted':.52}},'impact':{'Bite':.30,'Charge':.64,'Lunge':.646},'poseSafety':{'Death':'post-collapse ground-corrected offline','Charge':'tripod plant pairs; travel and damage belong to gameplay'}},indent=2))
