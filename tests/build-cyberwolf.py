"""Original LAST CITY Cyberwolf. Run Blender -b -t 4 --python build_cyberwolf.py -- --out DIR.
No dependencies beyond Blender. ISLAND asset, editable .blend and GLB have no external textures.
"""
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
blue=material('Stormsteel • blue graphite','31515f',.47,.36); superblue=material('Moonlit plate','6d9ca1',.41,.37); obs=material('Obsidian / underframe','13232b',.32,.48)
cream=material('Porcelain ceramic inlay','d8d8c7',.21,.38); copper=material('Kintsugi amber','eca455',.53,.33);red=material('Shrine vermilion','c84c37',.26,.46); glow=material('Aoi reactor','55f2e3',.22,.31,1.6); darkRed=material('Guard cord','70352d',.06,.58)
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
def tooth(a,b,g='Jaw',canvas=cream):rod(a,b,.029,.004,g,canvas,6)
# Anatomical bind coordinates: Blender -Y forward, feet Z=0. Body divided into
# root, lumbar linkage, shoulder girdle and independently articulating cervical.
bones={}
def bone(n,a,b,p=None):bones[n]=(V(a),V(b),p)
bone('Root',(0,0,0),(0,0,.28))
bone('Pelvis',(0,.63,1.00),(0,.27,1.09),'Root')
bone('Spine',(0,.27,1.09),(0,-.16,1.18),'Pelvis')
bone('Chest',(0,-.16,1.18),(0,-.64,1.32),'Spine')
bone('Neck',(0,-.64,1.32),(0,-.99,1.51),'Chest')
bone('Head',(0,-.99,1.51),(0,-1.49,1.39),'Neck')
bone('Jaw',(0,-1.24,1.32),(0,-1.75,1.17),'Head')
for side,k in ((-.1,'L'),(.1,'R')):
 bone('Ear.'+k,(side*1.73,-1.0,1.66),(side*2.34,-.96,2.02),'Head')
bone('Tail.01',(0,.87,1.12),(0,1.22,1.12),'Pelvis')
bone('Tail.02',(0,1.22,1.12),(0,1.58,.97),'Tail.01')
bone('Tail.03',(0,1.58,.97),(0,1.89,.99),'Tail.02')
legs={}
for s,k in ((-1,'L'),(1,'R')):
 for typ,a,b,c,d,p in (
  ('Fore',(s*.233,-.54,1.24),(s*.246,-.43,.68),(s*.247,-.59,.226),(s*.249,-.64,.116),'Chest'),
  ('Hind',(s*.226,.63,1.10),(s*.254,.31,.70),(s*.25,.695,.251),(s*.25,.61,.112),'Pelvis')):
  names=[typ+'Upper.'+k,typ+'Lower.'+k,typ+'Paw.'+k]
  bone(names[0],a,b,p);bone(names[1],b,c,names[0]);bone(names[2],c,d,names[1])
  legs[k+typ]=(names,V(a),V(b),V(c),V(d),p)
# Spine/underframe under layered shoulder and rump armor. Blend connected
# mechanical seams longitudinally while individual plates remain rigid.
yloft([(.91,1.10,.16,.15),(.68,1.10,.284,.258),(.29,1.10,.252,.27)],'Pelvis',obs,14)
yloft([(.56,1.12,.237,.207),(.27,1.14,.233,.222),(.02,1.16,.275,.265),(-.25,1.2,.309,.301)],'Spine',obs,14)
yloft([(.06,1.21,.24,.23),(-.28,1.23,.33,.33),(-.57,1.29,.315,.35),(-.79,1.39,.195,.238)],'Chest',blue,14,
 shade=lambda j,i:superblue if i in [2,3,4] else obs if i in [9,10,11] else blue)
yloft([(-.60,1.29,.24,.231),(-.77,1.43,.231,.252),(-1.06,1.48,.183,.174)],'Neck',obs,12)
for side in (-1,1):
 for j in range(4):
  x=side*(.24+.006*j); y=.52-j*.13; z=1.20+.02*j
  panel([(x,y-.16,z+.15),(x*1.18,y-.10,z-.04),(x*1.12,y+.11,z-.10),(x*.9,y+.19,z+.085),(x*.78,y+.03,z+.178)],(side*.021,0,0),'Spine',blue if j%2 else superblue,obs)
 # retractable shoulder plate with a gold leading edge / diagonal vermilion accent
 x=side
 panel([(x*.20,-.16,1.51),(x*.345,-.30,1.48),(x*.405,-.60,1.405),(x*.369,-.76,1.22),(x*.30,-.592,.99),(x*.31,-.31,1.044),(x*.29,-.21,1.25)],(x*.052,-.03,.022),'Chest',blue,copper)
 panel([(x*.373,-.313,1.464),(x*.426,-.582,1.394),(x*.395,-.726,1.260),(x*.384,-.574,1.328)],(x*.007,-.005,0),'Chest',superblue,superblue)
 panel([(x*.451,-.446,1.355),(x*.437,-.623,1.305),(x*.414,-.650,1.245),(x*.435,-.52,1.285)],(x*.009,0,0),'Chest',red,darkRed)
 for i in range(3):
  y=-.25-i*.115; z=1.25+i*.019
  rod((x*.388,y,z),(x*.412,y,z),.019,.014,'Chest',copper,8)
 # Porcelain tailhousing and side vent lines
 panel([(x*.12,.86,1.29),(x*.23,.65,1.39),(x*.33,.48,1.28),(x*.355,.55,1.05),(x*.303,.80,.959),(x*.23,.88,1.045)],(x*.028,.012,0),'Pelvis',blue,superblue)
 for i in range(4):
  rod((x*.333,.65-i*.049,1.16),(x*.334,.69-i*.049,1.20),.012,.012,'Pelvis',red if i==0 else obs,7)
 # Layered cheek ruff behind the skull
 for i in range(3):
  y=-.75+i*.076;x=side*(.207+.016*i);z=1.52-.067*i
  panel([(x,y-.20,z+.15),(x*1.12,y-.16,z+.045),(x*1.45,y-.005,z-.095),(x*1.30,y+.085,z-.045),(x*.93,y+.022,z+.08)],(side*.019,.003,0),'Neck',cream if i!=1 else superblue,copper if i==0 else blue)
# Collar and articulated throat have a ceremonial torii motif.
rod((0,-.67,1.40),(0,-.81,1.47),.237,.215,'Neck',red,14,pattern=lambda i:copper if i in [1,3,10,12] else red)
for s in (-1,1):
 rod((s*.128,-.783,1.23),(s*.105,-.824,1.12),.018,.020,'Neck',darkRed,8)
ell((0,-.811,1.126),(.072,.046,.076),'Neck',copper)
ell((0,-.850,1.126),(.042,.021,.044),'Neck',glow)
# Bezels and ceramic side planes read clearly from play camera; skull extends
# into a tapered ox-nose snout and the similarly fitted physical lower jaw.
yloft([(-.88,1.55,.165,.144),(-1.03,1.55,.249,.205),(-1.20,1.51,.247,.200),(-1.39,1.413,.172,.130),(-1.70,1.344,.114,.100),(-1.79,1.327,.081,.068)],'Head',blue,14,
 shade=lambda j,i:superblue if i in [2,3,4] else obs if i in [9,10,11] else blue)
yloft([(-1.22,1.317,.195,.086),(-1.41,1.277,.158,.069),(-1.68,1.240,.108,.058),(-1.775,1.239,.078,.042)],'Jaw',obs,12,
 shade=lambda j,i:superblue if i in [7,8,9] else blue if i in [0,10,11] else obs)
ell((0,-1.779,1.376),(.10,.064,.057),'Head',obs,9)
panel([(-.052,-1.130,1.748),(.052,-1.130,1.748),(.041,-1.398,1.548),(0,-1.505,1.505),(-.041,-1.398,1.548)],(0,0,.014),'Head',cream,copper)
for s,k in ((-1,'L'),(1,'R')):
 # Head cheek/smile panel and long oblique eyes, pupil intentionally dark.
 panel([(s*.195,-1.062,1.631),(s*.277,-1.203,1.539),(s*.176,-1.444,1.405),(s*.136,-1.34,1.328),(s*.235,-1.145,1.40)],(s*.035,0,.018),'Head',cream,superblue)
 panel([(s*.250,-1.083,1.641),(s*.330,-1.183,1.585),(s*.249,-1.371,1.499),(s*.276,-1.240,1.524)],(s*.018,-.003,.003),'Head',obs,copper)
 panel([(s*.286,-1.121,1.628),(s*.348,-1.190,1.584),(s*.272,-1.339,1.524),(s*.302,-1.242,1.551)],(s*.011,-.002,.008),'Head',glow,glow)
 rod((s*.361,-1.191,1.587),(s*.334,-1.213,1.557),.008,.008,'Head',obs,6)
 rod((s*.215,-1.348,1.399),(s*.145,-1.581,1.374),.018,.010,'Head',red,7)
 for i in range(5):
  y=-1.408-i*.062;x=s*(.123-i*.011)
  tooth((x,y,1.326-i*.006),(x,y-.013,1.270-i*.006),'Head')
  tooth((x,y+.015,1.262-i*.003),(x,y+.006,1.309-i*.007),'Jaw')
 tooth((s*.148,-1.40,1.348),(s*.151,-1.432,1.243),'Head')
 ear='Ear.'+k
 panel([(s*.11,-1.13,1.67),(s*.235,-1.047,1.65),(s*.274,-.905,2.04),(s*.17,-.901,1.867)],(s*.044,.029,.005),ear,blue,copper)
 panel([(s*.15,-1.105,1.73),(s*.238,-1.043,1.71),(s*.268,-.921,1.989),(s*.188,-.930,1.84)],(-s*.007,-.021,0),ear,red,obs)
# Narrow crest ridges and tail tassel bulk diminish toward tip.
for i,(n,r) in enumerate((('Tail.01',.134),('Tail.02',.095),('Tail.03',.075))):
 a,b,_=bones[n]; v=b-a
 rod(a,b,r*.67,r*.43,n,obs,10)
 rod(a+v*.12,a+v*.73,r,r*.62,n,blue,9,pattern=lambda j:superblue if j in (2,3) else cream if j==4 else blue)
 rod(a+v*.18,a+v*.26,r*1.05,r*.94,n,red,9)
 if i==2:
  rod(a+v*.6,b,r*.95,.021,n,cream,9)
  for k in range(3): rod(a+v*.74+V(((k-1)*.041,0,.02)),b+V(((k-1)*.033,.088,-.018)),.035,.008,n,cream if k else copper,6)
for i,(y,z,n,w) in enumerate([(.48,1.34,'Pelvis',.10),(.27,1.35,'Spine',.10),(.08,1.41,'Spine',.12),(-.14,1.49,'Chest',.115),(-.31,1.55,'Chest',.12),(-.50,1.57,'Chest',.10)]):
 panel([(-w,y+.15,z-.032),(0,y+.081,z+.085),(w,y+.15,z-.032),(w*.70,y-.10,z+.02),(-w*.70,y-.10,z+.02)],(0,0,.025),n,superblue,copper)
# Digitigrade segmented legs; actuator overlaps protect knee pivots. Paws
# have separate metatarsal shape at toes and three stylized claws.
for k,(n,a,b,c,d,p) in legs.items():
 u,l,foot=n;s=-1 if k.startswith('L') else 1; fore='Fore' in k
 for j,(start,end,name,r) in enumerate(((a,b,u,.147 if fore else .177),(b,c,l,.090 if fore else .109))):
  q=end-start
  rod(start,end,r*.68,r*.42,name,obs,10)
  rod(start+q*.12,start+q*.78,r,r*.66,name,blue,10,pattern=lambda i:superblue if i in [2,3,4] else blue)
  rod(start+q*.41,start+q*.49,r*.83,r*.79,name,red if j else copper,10)
  plus=V((s*.065,0,0));rod(start+plus+q*.54,end+plus-q*.05,r*.17,r*.12,name,superblue,7)
  ell(end,(r*.67,r*.64,r*.70),name,obs,9)
  rod(end+V((s*r*.45,0,0)),end+V((s*r*.8,0,0)),r*.36,r*.33,name,copper,8)
 rod(c,d,.054,.065,foot,obs,9)
 x,y,z=d
 yloft([(y+.11,.101,.073,.07,x),(y+.03,.115,.112,.10,x),(y-.115,.078,.102,.058,x),(y-.165,.067,.071,.040,x)],foot,blue,12,
 shade=lambda j,i:cream if i in [1,2,3,4,5] else obs if i in [8,9] else blue)
 for i in (-1,0,1):
  xx=x+i*.053
  rod((xx,y-.108,.065),(xx+(i*.010),y-.195+abs(i)*.018,.027),.030,.012,foot,obs,7)
  rod((xx,y-.162,.060),(xx+i*.007,y-.226+abs(i)*.010,.029),.019,.005,foot,copper,6)
rigdata=bpy.data.armatures.new('Cyberwolf · Anatomical Armature');rig=bpy.data.objects.new('CyberwolfRig',rigdata);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=rigdata.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=rigdata.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT')
rig.show_in_front=True
mesh=bpy.data.meshes.new('Cyberwolf · layered surface');mesh.from_pydata(verts,[],faces)
for m in M:mesh.materials.append(m)
for f,m in zip(mesh.polygons,mats):f.material_index=m
import bmesh
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
actor=bpy.data.objects.new('Cyberwolf',mesh);bpy.context.collection.objects.link(actor);actor.parent=rig
gr={n:actor.vertex_groups.new(name=n) for n in bones}
for i,w in enumerate(weights):
 for n,value in w.items():gr[n].add([i],value,'REPLACE')
mod=actor.modifiers.new('Skin • calibrated limb segments','ARMATURE');mod.object=rig
rest={n:rigdata.bones[n].matrix_local.copy() for n in bones}
inverted={n:m.inverted() for n,m in rest.items()}
# Named, hand-authored motion signatures. Channels are world additive body
# bob/pitch/roll/yaw, neck pitch/yaw, skull pitch/yaw, jaw, ears, tail rise/sweep.
OFF=(0,)*12
def cue(t,**values):
 order=('bob','pitch','roll','yaw','neck','look','nose','scan','jaw','ear','tail','sweep')
 return t,tuple(values.get(k,0.0) for k in order)
A={
'Idle':(3.2,[cue(0),cue(.25,bob=.018,look=.055,ear=.18,sweep=.27),cue(.55,bob=.008,nose=.04,scan=-.085,sweep=-.20),cue(.8,bob=.024,neck=-.035,ear=-.16,sweep=.09),cue(1)]),
'Sniff':(2.05,[cue(0),cue(.25,bob=-.11,pitch=.12,neck=.39,nose=.22,ear=.09,tail=.21),cue(.43,bob=-.13,pitch=.135,neck=.49,nose=.26,scan=.22),cue(.60,bob=-.12,neck=.48,nose=.18,scan=-.19),cue(.75,bob=-.08,neck=.32,nose=.17,scan=.08),cue(1)]),
'LookLeft':(1.32,[cue(0),cue(.27,look=.36,scan=.24,ear=-.20,sweep=-.19),cue(.66,look=.38,scan=.25,nose=-.08),cue(1)]),
'LookRight':(1.30,[cue(0),cue(.25,look=-.38,scan=-.25,ear=.30,sweep=.18),cue(.62,look=-.32,scan=-.30,nose=.07),cue(1)]),
'Listen':(1.52,[cue(0),cue(.24,bob=.025,neck=-.12,ear=.32,scan=.11),cue(.45,nose=-.13,ear=-.31,scan=.16),cue(.71,ear=.22,scan=-.10),cue(1)]),
'Stalk':(1.52,[cue(0,bob=-.117,neck=.15,nose=.035,tail=.12),cue(.25,bob=-.131,roll=.035,neck=.16,nose=.025,tail=.16,sweep=.075),cue(.5,bob=-.114,neck=.163,tail=.13),cue(.75,bob=-.140,roll=-.034,neck=.145,nose=.045,tail=.16,sweep=-.095),cue(1,bob=-.117,neck=.15,nose=.035,tail=.12)]),
'Walk':(1.11,[cue(0,bob=.025,neck=.027),cue(.25,bob=-.017,pitch=.028,roll=.046,scan=-.035,sweep=.23),cue(.5,bob=.027,pitch=-.034,nose=.038),cue(.75,bob=-.027,roll=-.046,neck=.035,scan=.039,sweep=-.19),cue(1,bob=.025,neck=.027)]),
'Run':(.68,[cue(0,bob=-.105,pitch=.11,neck=-.055,ear=.10,tail=.18),cue(.24,bob=.035,pitch=-.093,neck=.075,jaw=-.11,ear=.14,tail=.206),cue(.49,bob=-.065,pitch=-.055,nose=.117,jaw=-.12,tail=.09),cue(.77,bob=.10,pitch=.093,neck=-.029,tail=.18,sweep=.095),cue(1,bob=-.105,pitch=.11,neck=-.055,ear=.10,tail=.18)]),
'TurnLeft':(.79,[cue(0),cue(.28,bob=.038,yaw=.18,look=.27,roll=-.047,sweep=-.19),cue(.65,yaw=.26,look=.22,roll=.064,sweep=-.15),cue(1)]),
'TurnRight':(.79,[cue(0),cue(.28,bob=.038,yaw=-.18,look=-.27,roll=.047,sweep=.19),cue(.65,yaw=-.26,look=-.22,roll=-.064,sweep=.15),cue(1)]),
'Backstep':(.79,[cue(0),cue(.3,bob=-.073,pitch=-.07,neck=.31,tail=.21),cue(.65,bob=.053,pitch=.07,neck=.13,tail=.12),cue(1)]),
'Crouch':(.86,[cue(0),cue(.52,bob=-.199,pitch=.084,neck=.26,ear=-.18,tail=.29),cue(1,bob=-.215,pitch=.08,neck=.21,nose=-.04,tail=.26)]),
'Alert':(1.02,[cue(0),cue(.24,bob=.041,pitch=-.072,neck=-.139,ear=.32,tail=-.17),cue(.70,bob=.026,neck=-.11,ear=.11,sweep=.27),cue(1)]),
'Warning':(1.31,[cue(0),cue(.22,bob=-.070,pitch=.09,neck=.105,nose=.042,ear=-.32,tail=.19),cue(.43,bob=-.096,pitch=.105,neck=.083,nose=-.094,jaw=-.47,ear=-.22,tail=.29),cue(.71,bob=-.104,pitch=.09,neck=.13,nose=-.07,jaw=-.36,tail=.23),cue(1,bob=-.105,pitch=.088,neck=.135,jaw=-.12,tail=.19)]),
'Howl':(2.29,[cue(0),cue(.24,bob=-.12,pitch=.03,neck=.17,nose=.079,ear=-.26),cue(.43,bob=.072,pitch=-.129,neck=-.48,nose=-.38,jaw=-.59,tail=.23),cue(.68,bob=.055,pitch=-.095,neck=-.46,nose=-.36,jaw=-.51,ear=.12),cue(.81,bob=.01,pitch=-.04,neck=-.19,nose=-.18,jaw=-.18),cue(1)]),
'Lunge':(.97,[cue(0,bob=-.105,pitch=.088,neck=.135,jaw=-.12,tail=.19),cue(.20,bob=-.23,pitch=.10,neck=.115,ear=-.16,tail=.19),cue(.43,bob=.30,pitch=-.168,neck=.14,nose=-.14,jaw=-.59,tail=-.15),cue(.62,bob=.045,pitch=.168,neck=.20,nose=.028,jaw=-.066,sweep=.11),cue(.78,bob=-.09,pitch=.11,nose=-.09,tail=.12),cue(1)]),
'Bite':(.69,[cue(0),cue(.19,bob=-.085,roll=-.066,pitch=.08,look=.19,scan=.055,nose=.1,jaw=-.11),cue(.39,bob=.056,pitch=-.078,neck=.19,look=-.163,jaw=-.57,ear=-.17),cue(.53,bob=-.016,pitch=.048,neck=.205,look=-.098,jaw=-.018,nose=.059),cue(.74,bob=-.075,pitch=.046,tail=.18,sweep=.19),cue(1)]),
'SwipeLeft':(.83,[cue(0),cue(.23,bob=.035,yaw=-.11,look=.245,roll=-.10,jaw=-.11),cue(.52,bob=.062,pitch=-.10,yaw=.24,roll=.215,look=.20,jaw=-.11,sweep=-.24),cue(.73,bob=-.07,pitch=.075,roll=.079,sweep=-.07),cue(1)]),
'SwipeRight':(.83,[cue(0),cue(.21,bob=.036,yaw=.11,look=-.20,roll=.10,jaw=-.16),cue(.49,bob=.067,pitch=-.106,yaw=-.24,roll=-.194,look=-.22,jaw=-.10,sweep=.246),cue(.71,bob=-.073,pitch=.08,roll=-.061,sweep=.06),cue(1)]),
'Hit':(.52,[cue(0),cue(.18,bob=-.025,pitch=-.12,roll=.17,yaw=-.095,look=-.26,jaw=-.13,ear=-.23,sweep=-.26),cue(.46,bob=-.105,pitch=.088,roll=-.068,neck=.24,tail=.31),cue(.79,pitch=-.05,ear=.23),cue(1)]),
'HeavyHit':(.86,[cue(0),cue(.21,bob=.06,pitch=-.173,roll=-.23,look=.175,scan=.13,jaw=-.31,ear=-.14,sweep=.38),cue(.59,bob=-.15,pitch=.132,roll=.19,yaw=.128,neck=.15,tail=.22),cue(.81,bob=-.05,pitch=.04,roll=.045),cue(1)]),
'Recover':(1.64,[cue(0,bob=-.17,pitch=.18,neck=.48,nose=.13,jaw=-.13,ear=-.20,tail=.18),cue(.28,bob=-.14,pitch=.11,neck=.29,nose=.115,jaw=-.16),cue(.68,bob=-.04,neck=.05,jaw=-.075,ear=.12,sweep=.25),cue(1)]),
'Recall':(1.23,[cue(0),cue(.22,bob=-.035,roll=.06,yaw=-.14,look=-.24,ear=.22,sweep=.29),cue(.61,bob=.081,yaw=-.23,look=-.11,ear=-.07,sweep=-.20),cue(1)]),
'Death':(1.76,[cue(0),cue(.15,bob=-.09,pitch=-.08,roll=-.18,yaw=.13,neck=-.08,jaw=-.34,ear=.28,tail=.19),cue(.4,bob=-.20,pitch=.14,roll=.50,yaw=.12,neck=.24,nose=-.13,jaw=-.15,ear=-.31,tail=.26),cue(.72,bob=-.28,pitch=-.025,roll=1.26,neck=.12,scan=.16,jaw=-.18,ear=-.29,sweep=-.25),cue(.87,bob=-.25,roll=1.41,neck=.09,jaw=-.17,ear=-.28,sweep=-.23),cue(1,bob=-.25,roll=1.41,neck=.09,jaw=-.17,ear=-.28,sweep=-.23)]),
'Respawn':(1.31,[cue(0,bob=-.30,roll=.31,pitch=.14,neck=.14,ear=-.21,tail=.3),cue(.34,bob=-.21,roll=.14,pitch=.15,neck=.23,jaw=-.14,tail=.26),cue(.62,bob=.056,roll=-.04,pitch=-.05,neck=-.13,ear=.23,tail=.11),cue(1)])
}
A.update({
 'Scan':(2.07,[cue(0),cue(.21,look=.39,scan=.26,ear=.17,tail=.14),cue(.45,look=.185,scan=.16,nose=.037),cue(.70,look=-.40,scan=-.24,ear=-.165),cue(.88,look=-.13,nose=-.058),cue(1)]),
 'Stretch':(2.10,[cue(0),cue(.28,bob=-.12,pitch=.14,neck=.205,nose=.10,tail=.25),cue(.55,bob=-.18,pitch=.26,neck=.31,nose=.15,tail=.40,sweep=.1),cue(.82,bob=-.075,pitch=.06,neck=.16,sweep=.23),cue(1)]),
 'Yawn':(1.56,[cue(0),cue(.27,bob=.031,pitch=-.062,neck=-.16,nose=-.16,ear=.125,jaw=-.57),cue(.52,bob=.019,neck=-.111,nose=-.15,ear=-.15,jaw=-.69),cue(.76,look=.055,nose=.085,jaw=-.15,ear=.125),cue(1)]),
 'IdleAlert':(2.27,[cue(0,neck=-.078,ear=.13,tail=-.061),cue(.26,bob=.025,look=.18,ear=.25,tail=-.125),cue(.55,bob=.016,nose=-.071,scan=.10,ear=.23,sweep=.09),cue(.76,bob=.01,look=-.135,ear=.10,tail=-.081),cue(1,neck=-.078,ear=.13,tail=-.061)]),
 'IdleRelax':(3.68,[cue(0,bob=-.12,neck=.19,nose=.08,tail=-.22,ear=-.18),cue(.23,bob=-.084,neck=.17,nose=.065,tail=-.14,sweep=.12),cue(.56,bob=-.127,neck=.22,nose=.095,ear=-.22,tail=-.24),cue(.79,bob=-.092,neck=.18,nose=.07,ear=-.22,sweep=-.09),cue(1,bob=-.12,neck=.19,nose=.08,tail=-.22,ear=-.18)]),
 'Circle':(1.35,[cue(0,bob=-.043,yaw=.08,look=.17),cue(.26,bob=-.095,roll=.09,yaw=.13,look=.18,sweep=-.20),cue(.52,bob=-.048,yaw=.14,look=.16,sweep=-.13),cue(.78,bob=-.089,roll=-.083,look=.21,sweep=-.24),cue(1,bob=-.043,yaw=.08,look=.17)]),
 'Return':(1.28,[cue(0,bob=.028,neck=.07,tail=.195),cue(.25,bob=-.026,roll=.06,neck=.09,sweep=.27,nose=.038),cue(.5,bob=.033,pitch=-.064,neck=.065),cue(.75,bob=-.026,roll=-.05,neck=.05,sweep=-.26,tail=.105),cue(1,bob=.028,neck=.07,tail=.195)]),
 'Stagger':(.89,[cue(0),cue(.14,bob=.04,pitch=-.19,roll=-.19,look=.32,jaw=-.18,sweep=.32),cue(.42,bob=-.164,pitch=.16,roll=.25,yaw=.19,neck=.19,jaw=-.13,ear=-.16),cue(.65,bob=-.10,pitch=.08,roll=-.13,yaw=-.13,neck=.13,tail=.28),cue(.84,roll=.07,look=-.11),cue(1)])
})
# Bite closes at normalized .24; use this for the runtime contact cue.
A['Bite']=(.69,[cue(0),cue(.12,bob=-.056,roll=-.045,neck=.11,look=.10,nose=.125,jaw=-.61),
 cue(.24,bob=.016,pitch=-.065,neck=.23,look=-.14,nose=.055,jaw=-.02),
 cue(.43,bob=-.041,pitch=.073,neck=.135,nose=.075,jaw=-.06),
 cue(.72,bob=-.061,pitch=.046,tail=.18,sweep=.19),cue(1)])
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
 bob,pitch,roll,yaw,neck,look,nose,scan,jaw,ear,tail,sweep=sample(A[name][1],t)
 pose={}
 def fixed(n,rot=None):
  a,b,p=bones[n];home=rest[n] if not p else pose[p] @ inverted[p] @ rest[n]
  if rot is not None:
   q=(rot @ home.to_quaternion()).to_matrix().to_4x4();q.translation=home.translation;home=q
  pose[n]=home
 center=V((0,.065,1.11))
 turn=rz(yaw)@ry(roll)@rx(pitch)
 body=Matrix.Translation(center+V((0,-.095*sin(pi*t) if name=='Lunge' else 0,bob))) @ turn.to_matrix().to_4x4() @ Matrix.Translation(-center)
 pose['Root']=body@rest['Root']
 fixed('Pelvis',ry(-roll*.09)@rx(-pitch*.12));fixed('Spine',ry(roll*.08)@rx(pitch*.12))
 fixed('Chest',rx(pitch*.14));fixed('Neck',rz(look)@rx(neck));fixed('Head',rz(scan)@rx(nose))
 fixed('Jaw',rx(-jaw))
 for k,sign in (('L',-1),('R',1)):fixed('Ear.'+k,rz(sign*(.42*ear))@ry(sign*.31*ear)@rx(-ear*.4))
 for i,n in enumerate(['Tail.01','Tail.02','Tail.03']):
  fixed(n,rz(sweep*(.68+.24*i))@rx(tail*(.67+.18*i)))
 def orient(n,origin,tip):
  a,b,_=bones[n];rot=(b-a).normalized().rotation_difference((tip-origin).normalized())
  q=(rot@rest[n].to_quaternion()).to_matrix().to_4x4();q.translation=origin;pose[n]=q
 for k,(names,a,b,c,d,parent) in legs.items():
  fore='Fore' in k;s=-1 if k.startswith('L') else 1
  hip=(pose[parent]@inverted[parent])@a
  goal=c.copy();dy,dz=0.,0.
  phase={'LFore':0,'RFore':.5,'LHind':.26,'RHind':.76}[k]
  if name in ['Walk','Stalk','Run','Backstep','Return','Circle']:
   if name=='Walk':dy,dz=foot_path(t+phase,.58,.62,.165)
   if name=='Return':dy,dz=foot_path(t+phase,.51,.66,.119)
   if name=='Circle':
    delta,dz=foot_path(t+phase,.285,.65,.097);goal.x+=delta;dy=delta*(-.45 if fore else .27)
   if name=='Stalk':dy,dz=foot_path(t+phase,.38,.72,.10)
   if name=='Run':dy,dz=foot_path(t+{'LFore':0,'RFore':.5,'LHind':.46,'RHind':.96}[k],.99,.46,.27)
   if name=='Backstep':
    dy,dz=foot_path(t+phase,-.38,.61,.144);dy*=sin(pi*t);dz*=sin(pi*t)
  if name=='Stretch':dy-=.20*sin(pi*t)**1.7 if fore else -.06*sin(pi*t)
  if name in ['TurnLeft','TurnRight','Recall']:
   x=(1 if name=='TurnLeft' else -1)*sin(pi*t)*(1 if fore else -.65)
   goal.x+=x*.156;dy+=s*x*.124;dz+=max(0,s*x)*.123
  if name=='Lunge':
   q=max(0,sin(pi*max(0,min(1,(t-.22)/.40))))
   dy+=q*(-.32 if fore else .19);dz+=q*(.29 if fore else .35)
  if name=='Bite' and fore:dy-=sin(pi*t)*(.13 if s>0 else .046)
  if name.startswith('Swipe') and fore and ((s<0)==(name=='SwipeLeft')):
   q=sin(pi*t)**1.8;goal.x+=s*q*.23;dy-=q*.25;dz+=q*.265
  if name in ['Hit','HeavyHit','Stagger'] and abs(roll)>.10 and s*roll<0:
   dz+=abs(roll)*.4;dy+=.10*sin(pi*t)
  if name=='Death':
   u=smooth((t-.16)/.60)
   goal=c.lerp(body@c,u);goal.y+=u*(.14 if fore else -.10);goal.z+=u*(.08 if s<0 else -.04)
  if name=='Respawn':
   u=1-smooth(t/.68);goal=c.lerp(body@c,u*.85);goal.y+=u*(.09 if fore else -.10)
  goal.y+=dy;goal.z+=dz
  l1=(a-b).length;l2=(b-c).length
  vec=goal-hip;dlen=max(.0001,min(l1+l2-.002,max(abs(l1-l2)+.003,vec.length)))
  direction=vec.normalized();goal=hip+direction*dlen
  pole=V((s*.18,.87 if fore else -.90,-.03))
  if name in ('Death','Respawn'):pole=turn@pole
  bend=(pole-direction*direction.dot(pole)).normalized()
  along=(l1*l1-l2*l2+dlen*dlen)/(2*dlen)
  knee=hip+direction*along+bend*sqrt(max(0,l1*l1-along*along))
  orient(names[0],hip,knee);orient(names[1],knee,goal)
  offset=d-c
  if name=='Death':offset=Quaternion((0,1,0),roll*smooth((t-.12)/.50))@offset
  elif dz>.045:offset=rx(-min(.49,dz*1.58))@offset
  orient(names[2],goal,goal+offset)
 # Entire terminal death shape rests on floor without moving collision root.
 if name in ('Death','Respawn') and (t>.17 or name=='Respawn'):
  skin={n:p@inverted[n] for n,p in pose.items()}
  z=min((skin[next(iter(w))]@V(v)).z for v,w in zip(verts,weights))
  for mat in pose.values(): mat.translation.z+=.001-z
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
bpy.ops.wm.save_as_mainfile(filepath=str(D/'cyberwolf.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'cyberwolf.glb'),export_format='GLB',use_selection=True,
 export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
 export_optimize_animation_size=True,export_keep_originals=False,export_def_bones=False)
# Machine-readable asset notes; values here are for visual matching only.
(D/'cyberwolf-source.json').write_text(json.dumps({'asset':'Original Cyberwolf • Aoi','version':1,'unit':'Blender meters','forwardBlender':'-Y','forwardBabylon':'+Z','bones':list(bones),'vertices':len(verts),'faces':len(faces),'clips':{k:v[0] for k,v in A.items()},'movement':{'Stalk':{'speed':.25,'planted':.72},'Walk':{'speed':.52,'planted':.62},'Run':{'speed':1.46,'planted':.46}},'impact':{'Bite':.24,'Lunge':.62},'poseSafety':{'Death':'floor sampled in authoring, world capsule unchanged','Lunge':'visual leap; runtime controls position and impact'}},indent=2))
