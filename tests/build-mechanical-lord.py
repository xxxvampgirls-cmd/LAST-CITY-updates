"""Original temple war automaton for LAST CITY. Blender 4.3+; no third-party assets."""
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
gold=material('Ancient gilded copper','daa651',.42,.36)
red=material('Vermilion shrine lacquer','a93a35',.23,.36)
cream=material('Ivory porcelain glaze','e4dfcc',.25,.39)
obs=material('Indigo steel underframe','142936',.35,.44)
teal=material('Weathered jade patina','45666b',.38,.43)
halo=material('Reactor · glacier light','71e9ed',.13,.28,1.65)
orange=material('Reactor secondary amber','ffa15a',.19,.32,1.1)
darkred=material('Woven red banner','712c30',.06,.55)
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
bone('Root',(0,0,0),(0,0,.58))
bone('Pelvis',(0,.04,1.84),(0,.09,2.28),'Root')
bone('Spine',(0,.09,2.28),(0,.04,2.76),'Pelvis')
bone('Chest',(0,.04,2.76),(0,-.04,3.37),'Spine')
bone('Head',(0,-.09,3.48),(0,-.33,3.94),'Chest')
bone('Crest',(0,-.22,3.97),(0,-.24,4.58),'Head')
bone('Faceplate',(0,-.37,3.62),(0,-.55,3.30),'Head')
bone('Reactor',(0,-.48,2.97),(0,-.78,2.97),'Chest')
bone('Halo',(0,.45,3.55),(0,.48,4.52),'Chest')
arms={};legs={}
for s,k in ((-1,'L'),(1,'R')):
 a=(s*.41,.03,1.83);b=(s*.49,-.04,1.00);c=(s*.53,.06,.348);d=(s*.53,-.22,.165)
 n=['Hip.'+k,'Shin.'+k,'Foot.'+k]
 bone(n[0],a,b,'Pelvis');bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1]);legs[k]=(n,V(a),V(b),V(c),V(d),'Pelvis')
 a=(s*.83,.02,3.23);b=(s*1.14,-.015,2.52);c=(s*1.245,-.12,1.92);d=(s*1.25,-.19,1.66)
 n=['Shoulder.'+k,'Forearm.'+k,'Gauntlet.'+k]
 bone(n[0],a,b,'Chest');bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1]);arms[k]=(n,V(a),V(b),V(c),V(d),'Chest')
 bone('Finger.'+k,d,(s*1.25,-.18,1.39),n[2]);bone('Thumb.'+k,(s*1.05,-.25,1.80),(s*.96,-.33,1.56),n[2])
 bone('Pauldron.'+k,(s*.85,.04,3.41),(s*1.24,.04,3.49),n[0])
 bone('Flag.'+k,(s*.65,.45,3.31),(s*.83,.5,4.26),'Chest')
 bone('FlagTip.'+k,(s*.84,.5,4.21),(s*.87,1.02,4.04),'Flag.'+k)
 bone('Skirt.'+k,(s*.42,-.30,2.13),(s*.50,-.43,1.56),'Pelvis')
# Beveled octagonal shells with hard porcelain and softer underbody segmentation.
def zloft(rows,b,m,n=10,shade=None):
 ids=[]
 for z,x,y,w,d in rows:
  ids.append([add((x+w*cos(pi/n+2*pi*i/n),y+d*sin(pi/n+2*pi*i/n),z),b) for i in range(n)])
 for j in range(len(ids)-1):
  for i in range(n):poly([ids[j][i],ids[j][(i+1)%n],ids[j+1][(i+1)%n],ids[j+1][i]],shade(j,i) if shade else m)
 poly(ids[0][::-1],m);poly(ids[-1],m)
def shell(c,dim,b,m,bevel=.14,n=8,pattern=None):
 x,y,z=c;w,d,h=dim;zloft([(z-h,x,y,w*(1-bevel),d*(1-bevel)),(z-h*(1-bevel),x,y,w,d),(z+h*(1-bevel),x,y,w,d),(z+h,x,y,w*(1-bevel),d*(1-bevel))],b,m,n,pattern)
def ring(cx,y,cz,rad,width,b,m,n=20,partial=None):
 a,stop=partial or (0,2*pi)
 for i in range(n):
  p=a+(stop-a)*i/n;q=a+(stop-a)*(i+1)/n
  rod((cx+rad*cos(p),y,cz+rad*sin(p)),(cx+rad*cos(q),y,cz+rad*sin(q)),width,width,b,m,7)
# Distinct octagonal hip frame; segmented spine and broad layered shrine breastplate.
zloft([(1.69,0,.055,.43,.283),(1.88,0,.052,.60,.372),(2.04,0,.03,.593,.355),(2.19,0,.04,.47,.326)],'Pelvis',obs,12)
zloft([(2.02,0,.015,.447,.305),(2.21,0,.030,.49,.369),(2.45,0,.045,.53,.384),(2.68,0,.037,.59,.39)],'Spine',obs,12)
for j in range(4):
 z=2.12+j*.106
 zloft([(z,0,.012,.49+j*.014,.356+j*.013),(z+.065,0,.009,.52+j*.015,.38+j*.013)],'Spine',teal,12,lambda _,i:gold if i in (7,10) else cream if i in (8,9) else teal)
zloft([(2.53,0,.012,.47,.355),(2.66,0,.035,.68,.45),(2.92,0,.036,.755,.49),(3.24,0,.02,.85,.451),(3.39,0,.041,.758,.408),(3.50,0,.024,.43,.28)],'Chest',cream,12,
      lambda j,i:gold if j in (0,4) else teal if i in (1,2,3,4) else cream if i in [5,6,7,8,9,10] else obs)
# Copper retaining ribs sweep to the shoulders around the recessed glowing core.
for s,k in ((-1,'L'),(1,'R')):
 panel([(s*.15,-.453,3.316),(s*.49,-.394,3.445),(s*.77,-.222,3.39),(s*.773,-.30,3.18),(s*.56,-.475,2.986),(s*.375,-.519,3.125)],(0,-.075,.014),'Chest',cream,gold)
 panel([(s*.074,-.321,2.668),(s*.322,-.469,2.718),(s*.59,-.386,2.87),(s*.60,-.368,3.031),(s*.42,-.465,2.98),(s*.191,-.5,2.812)],(0,-.076,0),'Chest',red,gold)
 for j in range(3):
  a=(s*(.421+.085*j),-.522+.044*j,3.168+.052*j)
  rod(a,(a[0]+s*.10,a[1],a[2]+.05),.022,.022,'Chest',gold,7)
# Floating core mounted to actual reactor bone, with transparent-free silhouette.
rod((0,-.461,2.984),(0,-.539,2.984),.266,.265,'Chest',obs,16)
ring(0,-.572,2.985,.231,.031,'Chest',gold,18)
ring(0,-.588,2.985,.182,.020,'Chest',teal,14)
ell((0,-.611,2.985),(.153,.057,.156),'Reactor',halo,9,4)
panel([(-.063,-.669,2.982),(0,-.678,3.092),(.063,-.669,2.985),(0,-.679,2.875)],(0,-.008,0),'Reactor',orange,gold)
for i in range(8):
 p=i*pi/4
 rod((.24*cos(p),-.567,2.985+.24*sin(p)),(.284*cos(p),-.533,2.985+.284*sin(p)),.013,.022,'Chest',halo if i%2 else gold,7)
# Waist band, apron face and overlapping hip skirts.
zloft([(2.046,0,.013,.548,.355),(2.145,0,.01,.613,.403),(2.18,0,.01,.562,.374)],'Pelvis',gold,12,
      lambda j,i:red if i in (7,10) else gold)
panel([(-.24,-.362,2.083),(.24,-.362,2.083),(.203,-.420,1.619),(0,-.452,1.488),(-.203,-.420,1.619)],(0,-.052,-.012),'Pelvis',red,gold)
ring(0,-.485,1.905,.103,.019,'Pelvis',gold,12)
for s,k in ((-1,'L'),(1,'R')):
 for q in range(4):
  z=2.115-q*.112
  panel([(s*.34,-.345,z),(s*(.62+q*.032),-.258,z+.057),(s*(.69+q*.027),-.208,z-.015),(s*(.655+q*.02),-.259,z-.146),(s*.386,-.421,z-.152)],(s*.016,-.026,0),'Skirt.'+k,cream if q%2==0 else red,gold)
# Head: kabuto with engineered ceramic visor and broad ochre crest wings.
zloft([(3.353,0,-.09,.247,.187),(3.485,0,-.097,.324,.253),(3.73,0,-.099,.357,.281),(3.91,0,-.036,.343,.273),(4.068,0,-.03,.265,.225),(4.111,0,-.032,.158,.149)],'Head',teal,12,
      lambda j,i:gold if j==3 else cream if i in (6,7,8,9,10) else obs if j<2 else teal)
panel([(-.249,-.352,3.734),(-.077,-.418,3.68),(0,-.433,3.727),(.079,-.419,3.680),(.249,-.353,3.735),(.217,-.388,3.582),(0,-.472,3.421),(-.217,-.388,3.582)],(0,-.056,-.026),'Faceplate',cream,gold)
for s,k in ((-1,'L'),(1,'R')):
 panel([(s*.039,-.440,3.743),(s*.255,-.377,3.784),(s*.220,-.408,3.712),(s*.058,-.481,3.692)],(0,-.025,0),'Head',obs,gold)
 panel([(s*.055,-.466,3.732),(s*.231,-.409,3.762),(s*.205,-.439,3.714),(s*.069,-.493,3.710)],(0,-.014,0),'Head',halo,halo)
 rod((s*.06,-.510,3.551),(s*.175,-.442,3.587),.017,.021,'Faceplate',red,7)
 for j in range(3):
  z=3.85-j*.112; x=s*(.304+.035*j)
  panel([(x,-.147,z),(x*1.28,.125,z-.008),(x*1.31,.143,z-.087),(x,-.226,z-.121)],(s*.025,-.006,0),'Head',cream if j!=1 else red,gold)
 a=(s*.11,-.302,4.02);b=(s*.423,-.221,4.166);c=(s*.582,-.151,4.334);d=(s*.68,-.086,4.654)
 panel([a,b,c,d,(s*.63,-.084,4.36),(s*.524,-.153,4.10),(s*.249,-.235,3.989)],(0,-.069,.018),'Crest',gold,cream)
 rod(a,b,.047,.048,'Crest',red,8)
ell((0,-.308,4.033),(.092,.082,.106),'Crest',orange,8,4)
# Gate rim behind shoulders and actual folded cloth flags with separate tips.
for s,k in ((-1,'L'),(1,'R')):
 rod((s*.327,.373,2.68),(s*.650,.455,3.466),.068,.075,'Chest',obs,8)
 rod((s*.634,.441,3.32),(s*.868,.507,4.304),.045,.046,'Flag.'+k,gold,8)
 rod((s*.849,.505,4.219),(s*.873,.512,4.389),.047,.012,'Flag.'+k,orange,7)
 rod((s*.631,.47,4.244),(s*1.020,.507,4.237),.038,.037,'Flag.'+k,obs,8)
 panel([(s*.681,.472,4.23),(s*.976,.499,4.23),(s*1.016,.606,3.891),(s*.960,.667,3.648),(s*.80,.640,3.737),(s*.70,.535,3.927)],(0,.020,-.010),'Flag.'+k,darkred,gold)
 panel([(s*.713,.534,3.938),(s*1.018,.609,3.891),(s*.993,.817,3.719),(s*.875,.823,3.699),(s*.740,.703,3.774)],(0,.013,-.007),'FlagTip.'+k,red,gold)
 ring(s*.832,.544,4.037,.085,.011,'Flag.'+k,cream,12)
 rod((s*.747,.537,4.041),(s*.915,.549,4.041),.014,.014,'Flag.'+k,cream,6)
ring(0,.347,3.79,.645,.038,'Halo',gold,20,(.08*pi,.92*pi))
ring(0,.374,3.80,.577,.025,'Halo',teal,16,(.12*pi,.88*pi))
for j in range(9):
 a=(.104+j*.099)*pi; p=V((.648*cos(a),.351,3.79+.648*sin(a)));q=V((.757*cos(a),.347,3.79+.757*sin(a)))
 rod(p,q,.035,.010,'Halo',orange if j%2 else gold,7)
# Humanoid-linked force mechanisms, oversized hands and protected individual digits.
for k,(n,a,b,c,d,p) in arms.items():
 s=-1 if k=='L' else 1
 u,low,hand=n
 rod(a,b,.219,.163,u,obs,10);rod(b,c,.169,.136,low,obs,10)
 for j,(p1,p2,q,r) in enumerate(((a,b,u,.19),(b,c,low,.204))):
  v=p2-p1;r2=r*.72
  rod(p1+v*.17,p1+v*.84,r*1.17,r2,q,cream,10,1.19,
      lambda i:gold if i in (2,5) else red if i in (1,6) else cream)
  rod(p1+v*.49,p1+v*.58,r*1.15,r*1.11,q,red,10)
  ell(p2,(r*.87,r*.82,r*.87),q,obs,10,4)
  x=p2.x+s*r*.73
  rod((x,p2.y,p2.z),(x+s*.062,p2.y,p2.z),.094,.082,q,gold,8)
  rod((x+s*.058,p2.y,p2.z),(x+s*.077,p2.y,p2.z),.054,.054,q,halo,8)
 # stacked shoulder skirts as architectural pagoda eaves / sugi tile profile
 for j in range(4):
  x=s*(.855+j*.077);z=3.52-j*.13
  panel([(x-s*.267,-.261,z-.04),(x-s*.108,-.429,z+.046),(x+s*.263,-.409,z+.025),(x+s*.389,-.215,z-.047),(x+s*.31,.218,z-.08),(x-s*.191,.216,z-.11)],(0,0,-.12),'Pauldron.'+k,cream if j%2==0 else red,gold)
  rod((x-s*.108,-.445,z+.041),(x+s*.273,-.423,z+.029),.025,.022,'Pauldron.'+k,teal,7)
 shell((s*1.245,-.17,1.86),(.241,.218,.207),hand,cream,.25,10,lambda j,i:gold if j!=1 else red if i in [0,1,2,3] else cream)
 panel([(s*1.35,-.376,1.974),(s*1.460,-.337,1.879),(s*1.345,-.390,1.746),(s*1.178,-.412,1.848)],(0,-.048,0),hand,teal,gold)
 for f in range(4):
  x=s*(1.107+f*.094);z=1.653+(.026 if f in (0,3) else 0)
  rod((x,-.182,z+.084),(x,-.208,z-.18),.052,.047,'Finger.'+k,obs,8)
  rod((x,-.240,z+.03),(x,-.253,z-.13),.052,.039,'Finger.'+k,gold,8)
 rod((s*1.059,-.275,1.798),(s*.975,-.346,1.577),.075,.066,'Thumb.'+k,red,8)
 rod((s*.981,-.347,1.586),(s*.968,-.360,1.503),.066,.048,'Thumb.'+k,gold,8)
# Heavy upright planted boots, armour hinges and separate gait limbs.
for k,(n,a,b,c,d,p) in legs.items():
 s=-1 if k=='L' else 1;up,low,foot=n
 rod(a,b,.24,.19,up,obs,10);rod(b,c,.188,.149,low,obs,10)
 for j,(p1,p2,q,r) in enumerate(((a,b,up,.238),(b,c,low,.193))):
  v=p2-p1
  rod(p1+v*.13,p1+v*.79,r,r*.77,q,cream,10,1.16,lambda i:gold if i in (1,4) else cream if i in (2,3,5) else teal)
  rod(p1+v*.15,p1+v*.24,r*1.12,r*1.1,q,red,10)
  ell(p2,(r*.76,r*.76,r*.73),q,obs,10,4)
  rod((p2.x+s*r*.51,p2.y,p2.z),(p2.x+s*r*.79,p2.y,p2.z),r*.40,r*.37,q,gold,8)
  panel([(p1.x-s*.104,p1.y-.198,p1.z-.13),(p1.x+s*.154,p1.y-.194,p1.z-.107),(p2.x+s*.151,p2.y-.181,p2.z+.17),(p2.x-s*.101,p2.y-.178,p2.z+.147)],(0,-.04,0),q,red,gold)
 rod(c,d,.142,.166,foot,obs,11)
 x,y,z=d
 zloft([(.017,x,y-.09,.196,.357),(.071,x,y-.11,.236,.384),(.174,x,y-.11,.236,.385),(.284,x,y+.059,.169,.246)],foot,cream,10,
       lambda j,i:obs if j==0 else red if i in (7,8) else gold if j==2 else cream)
 for i in range(3):
  xx=x+(i-1)*.099
  panel([(xx-.03,y-.32,.141),(xx+.03,y-.32,.141),(xx+.04,y-.46,.110),(xx-.04,y-.46,.110)],(0,-.013,-.016),foot,gold,red)
arm=bpy.data.armatures.new('Temple Lord · force linkage');rig=bpy.data.objects.new('LordRig',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=arm.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=arm.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
mesh=bpy.data.meshes.new('Temple Lord • weighted mechanical shell');mesh.from_pydata(verts,[],faces)
for m in M:mesh.materials.append(m)
for f,m in zip(mesh.polygons,mats):f.material_index=m
import bmesh
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
actor=bpy.data.objects.new('Lord',mesh);bpy.context.collection.objects.link(actor);actor.parent=rig
gr={n:actor.vertex_groups.new(name=n) for n in bones}
for i,w in enumerate(weights):
 for n,value in w.items():gr[n].add([i],value,'REPLACE')
mod=actor.modifiers.new('Skin • chambered mechanical joints','ARMATURE');mod.object=rig
rest={n:arm.bones[n].matrix_local.copy() for n in bones};inverted={n:m.inverted() for n,m in rest.items()}
# Hand-authored key scoring in world axes. X/Y/Z wrists sampled together with
# spine, hips, flag panels, helmet, and feet. Impacts retime by normalized phase.
channels=('bob','pitch','yaw','roll','look','nod','glow','flag','grip','lx','ly','lz','rx','ry','rz','step','foot')
def cue(t,**values):return t,tuple(values.get(k,0.) for k in channels)
def action(length,*keys):return (length,[cue(0),*keys,cue(1)])
A={
 'Idle':action(3.2,cue(.24,bob=.034,pitch=.018,nod=.042,glow=.25,flag=.16,ly=.055,rz=.039),cue(.54,bob=.014,look=-.09,glow=.48,flag=-.115,grip=.14,ry=-.05),cue(.78,bob=.03,nod=-.067,flag=.07,lz=.058)),
 'IdleRelax':(3.7,[cue(0,bob=-.057,pitch=.03,lz=-.055,rz=-.055),cue(.28,bob=-.078,look=.046,nod=.046,glow=.19,flag=.07),cue(.57,bob=-.054,nod=.078,lz=.012,glow=.30),cue(.82,bob=-.07,look=-.079,flag=-.12,ly=.05),cue(1,bob=-.057,pitch=.03,lz=-.055,rz=-.055)]),
 'IdleAlert':(2.17,[cue(0,bob=.038,nod=-.06,ly=-.19,ry=-.162,lz=.078,rz=.076),cue(.24,bob=.069,pitch=.029,yaw=.096,look=.19,lz=.10,ry=-.28,flag=.19,grip=.35),cue(.61,bob=.05,look=-.18,grip=.15,glow=.29,lz=.07,ly=-.21),cue(1,bob=.038,nod=-.06,ly=-.19,ry=-.162,lz=.078,rz=.076)]),
 'Scan':action(2.34,cue(.22,bob=.035,pitch=.035,yaw=.19,look=.30,glow=.35,flag=.09,ly=-.139),cue(.46,bob=.04,look=.19,lz=.09,rz=.06),cue(.70,yaw=-.19,look=-.34,flag=-.11,ry=-.16,nod=-.033),cue(.85,pitch=.035,look=-.13,grip=.14)),
 'Walk':(1.26,[cue(0,bob=-.025,ly=-.10,ry=.10),cue(.24,bob=.038,roll=.074,yaw=.065,ly=-.27,lz=.073,ry=.29,flag=.175,glow=.08),cue(.5,bob=-.023,ly=.10,ry=-.10),cue(.76,bob=.039,roll=-.073,yaw=-.062,ly=.273,ry=-.275,rz=.073,flag=-.169),cue(1,bob=-.025,ly=-.10,ry=.10)]),
 'Run':(.74,[cue(0,bob=-.088,pitch=.15,ly=-.22,ry=.18,lz=.19,rz=.14,grip=.42),cue(.24,bob=.076,pitch=.16,roll=.112,yaw=.075,ly=-.38,ry=.32,lz=.39,rz=.21,flag=.29,grip=.57),cue(.5,bob=-.086,pitch=.16,ly=.16,ry=-.21,lz=.15,rz=.18,grip=.43),cue(.76,bob=.068,pitch=.17,roll=-.10,yaw=-.075,ly=.34,ry=-.375,lz=.19,rz=.37,flag=-.24,grip=.57),cue(1,bob=-.088,pitch=.15,ly=-.22,ry=.18,lz=.19,rz=.14,grip=.42)]),
 'Stalk':(1.54,[cue(0,bob=-.158,pitch=.06,grip=.16,ly=-.154,ry=-.14,lz=.116,rz=.12),cue(.26,bob=-.174,pitch=.079,roll=.048,look=.09,ly=-.24,ry=-.038,lz=.14,rz=.10,flag=.12),cue(.62,bob=-.155,pitch=.068,roll=-.047,look=-.08,ly=-.049,ry=-.248,lz=.10,rz=.148,flag=-.094),cue(1,bob=-.158,pitch=.06,grip=.16,ly=-.154,ry=-.14,lz=.116,rz=.12)]),
 'Circle':(1.36,[cue(0,bob=-.04,yaw=.07,look=.15),cue(.25,bob=-.09,roll=.088,yaw=.18,look=.19,ly=-.239,lz=.16,ry=.079,flag=.125),cue(.52,bob=-.067,yaw=.13,look=.15,ly=-.16,ry=-.082),cue(.76,bob=-.093,roll=-.077,yaw=.057,look=.174,lz=.11,ry=-.161,flag=-.08),cue(1,bob=-.04,yaw=.07,look=.15)]),
 'Return':(1.41,[cue(0,bob=.031,nod=-.052),cue(.26,bob=.063,roll=.059,look=.078,ly=-.217,ry=.13,flag=.175,lz=.049),cue(.53,bob=.027,nod=-.071,glow=.27),cue(.74,bob=.061,roll=-.057,look=-.079,ly=.139,ry=-.222,flag=-.165,rz=.045),cue(1,bob=.031,nod=-.052)]),
 'TurnLeft':action(.85,cue(.27,bob=.043,yaw=.245,look=.28,roll=.063,step=.21,ly=-.21,lz=.13),cue(.58,bob=-.027,yaw=.32,look=.25,roll=-.047,step=.29,flag=.135)),
 'TurnRight':action(.85,cue(.27,bob=.047,yaw=-.245,look=-.28,roll=-.064,step=-.21,ry=-.23,rz=.135),cue(.58,bob=-.028,yaw=-.32,look=-.25,roll=.049,step=-.29,flag=-.142)),
 'Alert':action(.91,cue(.29,bob=.084,pitch=-.069,nod=-.16,glow=.39,flag=.24,grip=.42,lz=.43,rz=.36,ly=-.35,ry=-.23),cue(.64,bob=.056,nod=-.13,glow=.21,lz=.19,rz=.16)),
 'Guard':(1.33,[cue(0,bob=-.16,pitch=.12,lx=.186,rx=-.18,ly=-.61,ry=-.60,lz=.69,rz=.69,grip=.72),cue(.34,bob=-.225,pitch=.155,yaw=.053,look=-.11,glow=.23,lx=.23,rx=-.21,ly=-.67,ry=-.64,lz=.73,rz=.70,grip=.82),cue(.73,bob=-.198,pitch=.16,look=.095,flag=.16,lx=.24,rx=-.22,ly=-.64,ry=-.63,lz=.73,rz=.73,grip=.81),cue(1,bob=-.16,pitch=.12,lx=.186,rx=-.18,ly=-.61,ry=-.60,lz=.69,rz=.69,grip=.72)]),
 'Warning':(1.36,[cue(0),cue(.25,bob=-.097,pitch=.073,nod=.138,glow=.35,flag=.23,ly=-.16,ry=-.19,lz=.15,rz=.19,grip=.16),cue(.47,bob=.061,pitch=-.073,nod=-.08,glow=.72,lx=-.34,rx=.34,ly=-.30,ry=-.31,lz=.76,rz=.81,flag=.37,grip=.55),cue(.74,bob=.072,pitch=-.152,nod=-.095,glow=.51,lx=-.21,rx=.23,ly=-.109,ry=-.085,lz=1.31,rz=1.26,flag=.46,grip=.83),cue(1,bob=.062,pitch=-.139,lx=-.2,rx=.2,ly=-.077,ry=-.075,lz=1.29,rz=1.28,glow=.43,flag=.36,grip=.81)]),
 'Windup':(.74,[cue(0,bob=-.10,pitch=.095,lz=.26,rz=.23,ly=-.16,ry=-.14),cue(.32,bob=.02,pitch=-.07,nod=-.09,lz=.92,rz=.93,lx=-.23,rx=.24,flag=.29,grip=.56),cue(.63,bob=.101,pitch=-.155,nod=-.095,lx=-.18,rx=.18,lz=1.49,rz=1.47,glow=.64,flag=.42,grip=.88),cue(1,bob=.059,pitch=-.139,lx=-.2,rx=.2,ly=-.077,ry=-.075,lz=1.29,rz=1.28,glow=.43,flag=.36,grip=.81)]),
 'Slam':(1.23,[cue(0,bob=.061,pitch=-.139,lx=-.2,rx=.2,ly=-.077,ry=-.075,lz=1.29,rz=1.28,glow=.43,flag=.36,grip=.81),cue(.25,bob=-.28,pitch=.26,nod=.10,lx=.10,rx=-.11,ly=-.76,ry=-.80,lz=.77,rz=.728,flag=-.31,grip=.96),cue(.42,bob=-.705,pitch=.68,nod=.17,ly=-.76,ry=-.79,lz=-.137,rz=-.13,glow=.69,grip=.94,flag=-.39),cue(.56,bob=-1.12,pitch=.76,nod=.095,lx=.14,rx=-.14,ly=-.56,ry=-.53,lz=-.74,rz=-.75,glow=.98,flag=-.22,grip=.87),cue(.68,bob=-.76,pitch=.46,nod=.084,lx=.11,rx=-.116,ly=-.65,ry=-.54,lz=-.34,rz=-.38,glow=.7,grip=.75),cue(.82,bob=-.35,pitch=.259,nod=.089,ly=-.31,ry=-.28,lz=-.15,rz=-.21,grip=.69),cue(1)]),
 'Sweep':action(1.17,cue(.23,bob=-.12,pitch=.101,yaw=-.46,roll=-.123,look=.24,lx=-.34,ly=-.14,lz=.39,rx=.56,ry=.16,rz=.76,grip=.74,flag=-.24),cue(.50,bob=-.192,pitch=.159,yaw=.42,roll=.17,look=.095,ly=-.345,lz=.32,rx=-.87,ry=-.95,rz=.42,grip=.92,flag=.33,glow=.61),cue(.71,bob=-.20,pitch=.171,yaw=.39,roll=.144,ly=-.19,ry=-.84,rx=-.57,rz=.28,glow=.35,flag=.30,grip=.8)),
 'Pulse':action(1.43,cue(.23,bob=-.075,pitch=.10,nod=.11,glow=.56,lx=.27,rx=-.27,ly=-.64,ry=-.65,lz=.93,rz=.93,flag=.31,grip=.17),cue(.43,bob=-.131,pitch=.19,nod=-.155,lx=.38,rx=-.38,ly=-.78,ry=-.78,lz=1.03,rz=1.04,glow=.985,flag=.40),cue(.62,bob=.109,pitch=-.199,nod=-.11,lx=-.55,rx=.55,ly=-.24,ry=-.21,lz=.75,rz=.755,glow=1.37,flag=.60,grip=.39),cue(.81,bob=.044,pitch=-.06,lx=-.36,rx=.36,lz=.30,rz=.31,glow=.49,flag=.27)),
 'Enrage':action(2.08,cue(.19,bob=-.28,pitch=.25,nod=.182,glow=.48,lx=.46,rx=-.46,ly=-.65,ry=-.61,lz=.32,rz=.34,grip=.79),cue(.42,bob=.12,pitch=-.232,nod=-.18,glow=1.56,lx=-.67,rx=.67,ly=-.14,ry=-.143,lz=.77,rz=.79,flag=.82,grip=.88),cue(.61,bob=.098,pitch=-.189,nod=-.16,glow=1.22,lx=-.57,rx=.59,lz=.57,rz=.59,flag=.66,grip=.92),cue(.83,bob=-.14,pitch=.143,glow=.96,grip=.68,ly=-.21,ry=-.205)),
 'Stomp':action(.94,cue(.31,bob=.118,pitch=-.05,roll=-.14,foot=.49,ly=-.19,ry=-.39,lz=.41,rz=.28,grip=.58,flag=.28),cue(.47,bob=.018,pitch=.13,roll=-.099,foot=.29,ly=-.21,ry=-.43,lz=.31,rz=.36,grip=.72),cue(.58,bob=-.252,pitch=.197,roll=.097,foot=0,nod=.12,glow=.75,ly=-.11,ry=-.29,lz=.24,rz=.11,grip=.71,flag=-.27),cue(.79,bob=-.132,pitch=.10,glow=.37,flag=.18)),
 'Bite':action(.83,cue(.21,bob=-.107,pitch=.23,nod=-.16,ly=-.47,lz=.22,ry=-.47,rz=.19,lx=.19,rx=-.217,grip=.33),cue(.36,bob=-.21,pitch=.34,nod=.109,ly=-.67,ry=-.69,lx=.32,rx=-.34,lz=.32,rz=.31,grip=.90,glow=.49,flag=-.14),cue(.66,bob=-.12,pitch=.20,lx=.21,rx=-.22,ly=-.42,ry=-.43,lz=.16,rz=.19,flag=.13)),
 'Lunge':action(.95,cue(.23,bob=-.24,pitch=.11,roll=-.143,foot=.14,ly=-.302,lz=.24,ry=.24,rz=.60,rx=.16,flag=.31,grip=.6),cue(.43,bob=.055,pitch=.26,roll=.08,foot=.21,ry=-.73,rz=.57,rx=-.15,ly=-.16,lx=.17,lz=.54,glow=.47,grip=.86,flag=-.32),cue(.64,bob=-.230,pitch=.30,roll=.101,foot=0,ry=-.98,rz=.35,rx=-.21,lz=.12,glow=.72,grip=.93,flag=-.25),cue(.83,bob=-.107,pitch=.165,ry=-.48,rz=.2,flag=.12)),
 'Recover':(1.51,[cue(0,bob=-.41,pitch=.33,nod=.19,ly=-.38,ry=-.39,lz=-.145,rz=-.143,glow=.52,grip=.49),cue(.28,bob=-.30,pitch=.24,nod=.13,ly=-.21,ry=-.20,lz=-.08,rz=-.07,glow=.35,flag=.13),cue(.59,bob=-.122,pitch=.074,look=.128,glow=.22,grip=.2),cue(1)]),
 'Hit':action(.52,cue(.18,bob=.062,pitch=-.092,roll=.145,yaw=-.079,look=-.211,glow=.37,lx=-.20,ry=-.25,rz=.37,flag=.37),cue(.49,bob=-.186,pitch=.166,roll=-.102,look=.142,lz=.20,rz=.14,grip=.59,flag=-.23),cue(.76,bob=-.055,pitch=.04,glow=.17,grip=.22)),
 'Stagger':action(.96,cue(.19,bob=.083,pitch=-.176,roll=-.203,yaw=-.121,nod=-.16,lx=-.37,lz=.38,rx=.31,rz=.58,glow=.51,flag=-.43,step=-.17),cue(.47,bob=-.34,pitch=.239,roll=.215,yaw=.108,look=.184,ly=-.54,ry=-.51,lz=.18,rz=.19,glow=.68,flag=.45,step=.19),cue(.71,bob=-.205,pitch=.131,roll=-.122,ly=-.19,rz=.12,glow=.26,flag=-.25)),
 'Death':(2.27,[cue(0),cue(.14,bob=-.19,pitch=-.091,roll=-.11,look=.177,lz=.19,ry=-.24,glow=-.35,flag=.24,step=.08),cue(.36,bob=-.47,pitch=.22,roll=.14,look=-.136,ly=-.48,ry=-.42,lz=.14,rz=.12,glow=-.72,flag=-.29,step=.14),cue(.63,bob=-.99,pitch=.47,roll=.19,nod=.23,ly=-.66,ry=-.47,lz=-.32,rz=-.22,glow=-.93,flag=.35,step=.09),cue(.84,bob=-1.18,pitch=.57,roll=.19,nod=.23,ly=-.63,ry=-.48,lz=-.44,rz=-.37,glow=-1.,flag=.16,grip=.29),cue(1,bob=-1.18,pitch=.57,roll=.19,nod=.23,ly=-.63,ry=-.48,lz=-.44,rz=-.37,glow=-1,flag=.16,grip=.29)]),
 'Respawn':(1.74,[cue(0,bob=-.91,pitch=.45,roll=.11,nod=.175,ly=-.53,ry=-.47,lz=-.34,rz=-.29,glow=-.65,flag=.09),cue(.28,bob=-.70,pitch=.37,roll=.078,nod=.20,ly=-.49,ry=-.51,lz=-.15,rz=-.18,glow=.52,flag=.19),cue(.56,bob=-.24,pitch=.156,roll=-.091,nod=.07,lz=.25,rz=.22,ly=-.23,ry=-.25,glow=.86,flag=.45,grip=.52),cue(.81,bob=.055,pitch=-.055,glow=.61,flag=.27),cue(1)])
}
def smooth(q):q=max(0,min(1,q));return q*q*(3-2*q)
def sample(keys,t):
 for i in range(1,len(keys)):
  if t<=keys[i][0]+1e-8:
   a,x=keys[i-1];b,y=keys[i];u=smooth((t-a)/(b-a));return [v+(w-v)*u for v,w in zip(x,y)]
 return keys[-1][1]
def path(p,stride,duty,up):
 p=p%1
 if p<duty:return (p-duty/2)*stride,0
 u=(p-duty)/(1-duty);return (.5*duty+u*(1-duty)-smooth(u))*stride,16*u*u*(1-u)*(1-u)*up
support=[(V(v),next(iter(w))) for v,w in zip(verts,weights) if next(iter(w)).startswith('Foot.') and v[2]<.082]
def evaluate(name,t):
 bob,pitch,yaw,roll,look,nod,glow,flag,grip,lx,ly,lz,xx,yy,zz,step,foot=sample(A[name][1],t)
 pose={}
 def fixed(n,rot=None,offset=None):
  a,b,p=bones[n];home=rest[n] if not p else pose[p] @ inverted[p] @ rest[n]
  if rot is not None:
   q=(rot @ home.to_quaternion()).to_matrix().to_4x4();q.translation=home.translation;home=q
  if offset is not None:home.translation+=offset
  pose[n]=home
 center=V((0,.02,1.94));turn=rz(yaw)@ry(roll)@rx(pitch)
 body=Matrix.Translation(center+V((step*.31,-.095*sin(pi*t) if name in ['Lunge','Slam'] else 0,bob))) @ turn.to_matrix().to_4x4() @ Matrix.Translation(-center)
 pose['Root']=body@rest['Root']
 fixed('Pelvis',rx(-pitch*.29)@ry(-roll*.13))
 fixed('Spine',rx(pitch*.14)@ry(roll*.13))
 fixed('Chest',rx(pitch*.16)@ry(roll*.10)@rz(yaw*.14))
 fixed('Head',rz(look)@rx(nod));fixed('Crest',rx(-nod*.15));fixed('Faceplate',rx(-nod*.11))
 fixed('Reactor',ry(glow*.56),V((0,-max(0,glow)*.024-max(-.02,glow*.02),0)))
 fixed('Halo',ry(glow*.09)@rx(-flag*.12))
 def orient(n,origin,tip):
  a,b,_=bones[n];q=((b-a).normalized().rotation_difference((tip-origin).normalized())@rest[n].to_quaternion()).to_matrix().to_4x4();q.translation=origin;pose[n]=q
 def chain(names,a,b,c,d,parent,goal,pole,lower):
  p=(pose[parent]@inverted[parent])@a;l1=(a-b).length;l2=(b-c).length
  vec=goal-p;dlen=max(.0001,min(l1+l2-.002,max(abs(l1-l2)+.003,vec.length)))
  direction=vec.normalized();goal=p+direction*dlen
  bend=(pole-direction*direction.dot(pole)).normalized()
  along=(l1*l1-l2*l2+dlen*dlen)/(2*dlen)
  middle=p+direction*along+bend*sqrt(max(0,l1*l1-along*along))
  orient(names[0],p,middle);orient(names[1],middle,goal);orient(names[2],goal,goal+lower)
 for k,(names,a,b,c,d,parent) in legs.items():
  s=-1 if k=='L' else 1;goal=c.copy();dy=dz=0.
  ph=0 if k=='L' else .5
  locomotion={'Walk':(.89,.65,.201),'Run':(1.45,.54,.40),'Stalk':(.48,.75,.145),'Return':(.736,.68,.179)}
  if name in locomotion:dy,dz=path(t+ph,*locomotion[name])
  if name=='Circle':dx,dz=path(t+ph,.30,.68,.166);goal.x+=dx;dy=.11*s*dx
  if name.startswith('Turn'):
   dx=(1 if name=='TurnLeft' else -1)*sin(pi*t)*(1 if k=='R' else -.63)
   goal.x+=dx*.192;dy+=s*dx*.192;dz+=max(0,s*dx)*.21
  if name in ('Stomp','Lunge') and k=='R':
   dz+=foot;dy-=foot*.64;goal.x+=foot*.13
  if name=='Stagger':goal.x+=step*.37;dz+=max(0,step*s)*.39
  if name=='Slam':goal.y-=.16*sin(pi*t)
  if name in ('Death','Respawn'):
   u=smooth((t-.19)/.63) if name=='Death' else 1-smooth(t/.72)
   goal.y+=u*.19;goal.x+=s*u*.215
  goal.y+=dy;goal.z+=dz
  chain(names,a,b,c,d,parent,goal,V((s*.22,-1,.008)),rx(-max(0,min(.26,dz*.80)))@(d-c))
  fixed('Skirt.'+k,rx(-pitch*.38-dz*.42)@ry(s*.07*max(0,-bob)))
 for k,(names,a,b,c,d,parent) in arms.items():
  s=-1 if k=='L' else 1
  movement=V((lx,ly,lz) if k=='L' else (xx,yy,zz))
  # Wrist follows shoulder translation but keeps authored frontal reach.
  goal=((pose[parent]@inverted[parent])@c)+movement
  yawhand=yaw*.45+(s*.42 if name in ('Slam','Guard') else s*.06)
  handPitch=(max(0,-movement.y)*.84+(.25 if name in ('Slam','Lunge') else .04))
  if name in ('Warning','Windup') and movement.z>.65:handPitch=-movement.z*.55
  lower=rz(yawhand)@rx(handPitch)@(d-c)
  chain(names,a,b,c,d,parent,goal,V((s*.84,.29,-.26)),lower)
  fixed('Finger.'+k,rx(grip*.84));fixed('Thumb.'+k,ry(s*grip*.45)@rx(-grip*.21))
  fixed('Pauldron.'+k,ry(s*min(.42,max(0,movement.z)*.25)-roll*.12)@rx(-movement.z*.18))
  fixed('Flag.'+k,ry(s*flag*.13)@rx(flag*.34))
  fixed('FlagTip.'+k,ry(s*flag*.31)@rz(flag*.51))
 if name not in ('Death','Respawn'):
  footskin={n:pose[n]@inverted[n] for n in ('Foot.L','Foot.R')}
  gap=min((footskin[n]@v).z for v,n in support)-.017
  for mat in pose.values():mat.translation.z-=max(-.12,min(.16,gap))
 if name in ('Death','Respawn') and (t>.14 or name=='Respawn'):
  skin={n:p@inverted[n] for n,p in pose.items()}
  z=min((skin[next(iter(w))]@V(v)).z for v,w in zip(verts,weights))
  for mat in pose.values():mat.translation.z+=.005-z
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
 rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,act);track.mute=True
scene=bpy.context.scene;scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);actor.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(D/'lord.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'lord.glb'),export_format='GLB',use_selection=True,
 export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
 export_optimize_animation_size=True,export_keep_originals=False,export_def_bones=False)
(D/'lord-source.json').write_text(json.dumps({'asset':'Original Mechanical Lord • shrine sentinel','version':1,'unit':'Blender meters','forwardBlender':'-Y','forwardBabylon':'+Z','bones':list(bones),'vertices':len(verts),'faces':len(faces),'clips':{k:v[0] for k,v in A.items()},'movement':{'Stalk':{'speed':.312,'planted':.75},'Walk':{'speed':.706,'planted':.65},'Run':{'speed':1.96,'planted':.54}},'impact':{'Slam':.56,'Sweep':.50,'Pulse':.62,'Stomp':.58,'Bite':.36,'Lunge':.64},'poseSafety':{'Death':'kneeling structural collapse with sampled floor lock, no rollover','Pulse':'in-place animated reactor and body; gameplay owns hits and light VFX'}},indent=2))
