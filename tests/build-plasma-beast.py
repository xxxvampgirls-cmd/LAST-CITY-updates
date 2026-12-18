"""Original low-built plasma salamander for LAST CITY. Blender 4.3+."""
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
indigo=material('Dark indigo plasma chitin','222352',.18,.43)
plum=material('Pomegranate iridescent cuticle','63305e',.20,.28)
orchid=material('Carmine quartz armour','923d7d',.23,.31)
iris=material('Pale crystal facets','d37fae',.16,.36)
dark=material('Basalt skin plates','171a31',.12,.48)
light=material('Active crystal veins','ff5fa0',.12,.28,1.65)
blue=material('Violet-blue inner plasma','ac8fff',.11,.29,1.10)
bonecolor=material('Ivory gold iris and claw','f0d8a9',.15,.35)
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
bone('Root',(0,0,0),(0,0,.34))
bone('Pelvis',(0,.54,.635),(0,.20,.66),'Root')
bone('Spine',(0,.20,.66),(0,-.21,.69),'Pelvis')
bone('Ribcage',(0,-.21,.69),(0,-.65,.73),'Spine')
bone('Neck',(0,-.65,.73),(0,-.99,.75),'Ribcage')
bone('Crown',(0,-.99,.75),(0,-1.46,.67),'Neck')
bone('Jaw',(0,-1.11,.59),(0,-1.60,.46),'Crown')
bone('Throat',(0,-.93,.51),(0,-1.18,.46),'Neck')
bone('Crest',(0,-1.014,.95),(0,-.99,1.31),'Crown')
bone('Paddle',(0,.74,.69),(0,1.16,.58),'Pelvis')
bone('Tail.01',(0,1.16,.58),(.03,1.54,.47),'Paddle')
bone('Tail.02',(.03,1.54,.47),(.17,1.91,.38),'Tail.01')
bone('Tail.03',(.17,1.91,.38),(.38,2.24,.33),'Tail.02')
bone('Tail.Fin',(.38,2.24,.33),(.57,2.52,.36),'Tail.03')
for s,k in ((-1,'L'),(1,'R')):
 bone('Frill.'+k,(s*.347,-.90,.74),(s*.55,-.80,.83),'Neck')
 bone('Horn.'+k,(s*.257,-1.07,.875),(s*.435,-.87,1.145),'Crown')
legs={}
for s,k in ((-1,'L'),(1,'R')):
 for typ,a,b,c,d,p in (
  ('Fore',(s*.333,-.551,.67),(s*.61,-.645,.473),(s*.76,-.760,.155),(s*.77,-.885,.082),'Ribcage'),
  ('Hind',(s*.292,.526,.650),(s*.609,.31,.424),(s*.73,.565,.148),(s*.76,.45,.082),'Pelvis')):
  n=[typ+'Arm.'+k,typ+'Shin.'+k,typ+'Paddle.'+k];bone(n[0],a,b,p);bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1])
  legs[(k,typ)]=(n,V(a),V(b),V(c),V(d),p)
def crystal(base,tip,w,b,m=orchid,n=5,mix=None):
 a,z=V(base),V(tip);v=(z-a);d=v.normalized()
 u=d.cross(V((0,1,.13))).normalized();u2=d.cross(u)
 rr=[]
 for pos,r in ((a,w*.48),(a+v*.32,w),(a+v*.69,w*.67),(z,w*.06)):
  rr.append([add(pos+r*(u*cos(2*pi*j/n)+u2*sin(2*pi*j/n)),b) for j in range(n)])
 for i in range(len(rr)-1):
  for j in range(n):
   poly([rr[i][j],rr[i][(j+1)%n],rr[i+1][(j+1)%n],rr[i+1][j]],mix(i,j) if mix else ((iris if j in (1,2) else blue if i==2 and j==0 else m)))
 poly(rr[0][::-1],m);poly(rr[-1],iris)
def vein(pts,r,b,col=light):
 for a,c in zip(pts,pts[1:]):rod(a,c,r,r,b,col,6)
# Flattened salamander body with full rib cage, belly fins, layered crystal scales.
yloft([(.86,.62,.25,.165),(.63,.635,.397,.245),(.35,.637,.467,.286),(.18,.643,.444,.248)],'Pelvis',indigo,14,
 shade=lambda j,i:plum if i in (3,4,5) else dark if i in (8,9,10) else indigo)
yloft([(.47,.65,.345,.213),(.26,.665,.453,.275),(.02,.682,.483,.265),(-.25,.687,.45,.256)],'Spine',indigo,16)
yloft([(.04,.661,.446,.243),(-.278,.686,.502,.294),(-.52,.714,.486,.280),(-.714,.746,.414,.241),(-.85,.748,.315,.187)],'Ribcage',indigo,16,
 shade=lambda j,i:plum if i in (1,2,3,4,5) else dark if i in (9,10,11) else indigo)
yloft([(-.57,.718,.326,.197),(-.80,.771,.369,.223),(-1.043,.752,.309,.192)],'Neck',plum,14,
 shade=lambda j,i:orchid if i in (2,3,4) else dark if i in (9,10,11) else plum)
# The broad wedge head is soft-edged granite and not a long canine snout.
yloft([(-.92,.764,.29,.17),(-1.066,.758,.395,.232),(-1.287,.724,.403,.200),(-1.50,.683,.347,.152),(-1.672,.651,.249,.117),(-1.756,.639,.137,.072)],'Crown',plum,16,
 shade=lambda j,i:orchid if i in (1,2,3,4,5) else plum if i in (0,6,7) else indigo)
yloft([(-1.09,.576,.279,.087),(-1.38,.53,.334,.071),(-1.62,.496,.237,.063),(-1.729,.492,.149,.047)],'Jaw',dark,14,
 shade=lambda j,i:iris if i in (0,6,7,13) else plum if i in (8,9,10) else dark)
ell((0,-1.011,.514),(.209,.198,.166),'Throat',plum,12,5)
ell((0,-1.181,.472),(.128,.074,.111),'Throat',light,10,4)
crystal((0,-1.075,.916),(0,-1.017,1.258),.148,'Crest',orchid,6)
crystal((0,-1.221,.904),(0,-1.294,1.076),.110,'Crest',blue,6)
for s,k in ((-1,'L'),(1,'R')):
 # Frills with sawtooth highlights & triangular horn made of layered crystals.
 for j in range(3):
  base=(s*(.252+j*.056),-.965+j*.080,.796-j*.026)
  tip=(s*(.563+j*.07),-.761+j*.15,1.04-j*.028)
  crystal(base,tip,[.107,.093,.065][j],'Frill.'+k,orchid,6)
 crystal((s*.241,-1.101,.874),(s*.470,-.947,1.258),.129,'Horn.'+k,orchid,6,
         lambda i,j:blue if i==2 else iris if j in (2,3) else orchid)
 crystal((s*.292,-1.195,.850),(s*.435,-1.130,1.061),.079,'Horn.'+k,plum,5)
 # Large amber reptilian eyes under angled brows - protrude beyond skull facets.
 panel([(s*.313,-1.099,.844),(s*.404,-1.233,.862),(s*.372,-1.416,.751),(s*.330,-1.256,.756)],(s*.037,-.007,0),'Crown',dark,orchid)
 panel([(s*.365,-1.148,.847),(s*.450,-1.242,.850),(s*.413,-1.373,.781),(s*.373,-1.259,.788)],(s*.010,-.006,.006),'Crown',bonecolor,light)
 rod((s*.466,-1.239,.855),(s*.447,-1.260,.803),.012,.012,'Crown',dark,7)
 vein([(s*.321,-1.394,.682),(s*.279,-1.541,.671),(s*.215,-1.671,.641)],.020,'Crown',light)
 for j in range(5):
  y=-1.311-j*.072;x=s*(.288-j*.026)
  rod((x,y,.626-j*.006),(x,y-.049,.544-j*.006),.023,.002,'Crown',bonecolor,6)
  rod((x,y+.008,.541-j*.008),(x,y-.027,.601-j*.006),.020,.003,'Jaw',bonecolor,6)
 # Gills in a deliberate curved pattern rather than arbitrary noise.
 for j in range(3):
  a=(s*(.325+j*.017),-.930+j*.078,.569+j*.035);b=(s*(.385+j*.022),-.858+j*.078,.669+j*.026)
  rod(a,b,.018,.015,'Neck',light if j%2==0 else blue,7)
 # Lateral diamond armor. Highlights and warm interior plasma fissures.
 for j,(y,z,w,part) in enumerate([(-.55,.775,.46,'Ribcage'),(-.29,.77,.51,'Ribcage'),(-.02,.758,.467,'Spine'),(.22,.724,.461,'Spine'),(.46,.713,.418,'Pelvis'),(.69,.66,.343,'Pelvis')]):
  panel([(s*(w-.10),y-.145,z+.119),(s*(w+.02),y-.087,z+.07),(s*(w+.05),y+.087,z-.008),(s*(w-.029),y+.193,z-.116),(s*(w-.087),y+.078,z-.158),(s*(w-.059),y-.080,z-.072)],(s*.028,0,.015),part,orchid if j%3 else plum,iris)
  vein([(s*(w+.01),y-.09,z+.066),(s*(w+.07),y+.079,z-.017),(s*(w+.044),y+.103,z-.078)],.014,part,light if j%2 else blue)
# Crown of coarse asymmetrical crystal clusters; silhouette recognizable far from camera.
for j,(y,z,part) in enumerate([(-.69,.99,'Ribcage'),(-.47,1.015,'Ribcage'),(-.23,1.006,'Ribcage'),(.01,.949,'Spine'),(.24,.923,'Spine'),(.47,.902,'Pelvis'),(.68,.837,'Pelvis')]):
 h=[.39,.465,.366,.335,.282,.256,.142][j]
 crystal((.025*sin(j*1.4),y,z-.06),(-.035*sin(j*1.6),y+.20,z+h),.139-j*.007,part,orchid,6)
 for k in (-1,1):
  p=(k*(.112+.018*j),y-.045,z-.062);q=(k*(.206+.019*j),y+.103,z+h*.57)
  crystal(p,q,.084-j*.006,part,plum,5)
# Sinuous distal body. Each overlapping cuff and glowing spline follows its own segment.
for j,(n,r) in enumerate((('Paddle',.223),('Tail.01',.184),('Tail.02',.157),('Tail.03',.120),('Tail.Fin',.089))):
 a,b,_=bones[n];v=b-a
 rod(a,b,r,r*.76,n,indigo,11,pattern=lambda i:plum if i in (2,3,4,5) else indigo)
 rod(a+v*.10,a+v*.67,r*1.10,r*.88,n,orchid,10,pattern=lambda i:iris if i in (4,5) else plum)
 p=a+v*.18+V((0,0,r*.58));q=b+V((.02,.065,r*1.49))
 crystal(p,q,r*.47,n,orchid,6)
 for s in (-1,1):
  vein([a+v*.26+V((s*r*.91,0,.018)),a+v*.49+V((s*r*.87,0,r*.19)),a+v*.77+V((s*r*.75,0,r*.21))],.013,n,light if j%2==0 else blue)
  if j>=2:crystal(a+v*.42,b+V((s*r*.85,.018,r*.54)),r*.39,n,plum,5)
# Stumpy powerful amphibian thighs, independent skinned tarsi and spread claws.
for (k,typ),(n,a,b,c,d,p) in legs.items():
 s=-1 if k=='L' else 1
 for j,(p1,p2,nm,r) in enumerate(((a,b,n[0],.15 if typ=='Fore' else .175),(b,c,n[1],.105 if typ=='Fore' else .136))):
  v=p2-p1;rod(p1,p2,r*.81,r*.67,nm,dark,10)
  rod(p1+v*.097,p1+v*.885,r,r*.67,nm,plum,11,pattern=lambda i:iris if i in (3,4) else orchid if i in (0,1,2,5) else indigo)
  ell(p2,(r*.64,r*.70,r*.75),nm,indigo,9,4)
  crystal(p1+v*.42,p1+v*.70+V((s*r*.90,.04,r*1.04)),r*.49,nm,orchid,5)
 rod(c,d,.074,.057,n[2],dark,8)
 x,y,z=d;ell((x,y-.051,z-.012),(.116,.149,.065),n[2],plum,10,4)
 for j in (-1,0,1):
  a=(x+.058*j,y-.123,z-.019);b=(x+.071*j+s*.022,y-.225+abs(j)*.023,.019)
  rod(a,b,.028,.013,n[2],dark,6)
  crystal((b[0],b[1]+.025,.035),(b[0]+s*.009,b[1]-.055,.010),.019,n[2],bonecolor,5,lambda i,j:bonecolor if i<2 else iris)
arm=bpy.data.armatures.new('Plasmabeast · flowing segmented spine');rig=bpy.data.objects.new('PlasmabeastRig',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=arm.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=arm.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
mesh=bpy.data.meshes.new('Plasmabeast • crystal salamander skin');mesh.from_pydata(verts,[],faces)
for m in M:mesh.materials.append(m)
for f,m in zip(mesh.polygons,mats):f.material_index=m
import bmesh
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
actor=bpy.data.objects.new('Plasmabeast',mesh);bpy.context.collection.objects.link(actor);actor.parent=rig
gr={n:actor.vertex_groups.new(name=n) for n in bones}
for i,w in enumerate(weights):
 for n,value in w.items():gr[n].add([i],value,'REPLACE')
mod=actor.modifiers.new('Skin • pelvic and appendage linkage','ARMATURE');mod.object=rig
rest={n:arm.bones[n].matrix_local.copy() for n in bones};inverted={n:m.inverted() for n,m in rest.items()}
def cue(t,**v):return t,tuple(v.get(k,0.) for k in ('bob','pitch','roll','yaw','back','neck','look','head','jaw','frill','charge','tail','sweep'))
def act(length,*keys):return (length,[cue(0),*keys,cue(1)])
A={
 'Idle':act(3.11,cue(.24,bob=.024,back=.045,head=.056,frill=.12,tail=.13,sweep=.22),cue(.51,bob=.009,neck=.047,look=.10,frill=-.09,tail=.07,sweep=-.18),cue(.78,bob=.021,back=.041,head=-.056,charge=.11,tail=.17,sweep=.22)),
 'IdleRelax':(3.42,[cue(0,bob=-.08,neck=.064,tail=-.08),cue(.31,bob=-.062,neck=.076,look=.076,sweep=.096),cue(.56,bob=-.086,neck=.09,head=.09,tail=-.07,frill=-.14),cue(.81,bob=-.062,neck=.056,sweep=-.09),cue(1,bob=-.08,neck=.064,tail=-.08)]),
 'IdleAlert':(2.24,[cue(0,bob=.037,neck=-.111,frill=.12,tail=.16),cue(.28,bob=.063,pitch=-.07,look=.174,frill=.27,charge=.20,sweep=.21),cue(.55,bob=.042,neck=-.141,head=-.09,frill=.21,charge=.14),cue(.79,bob=.053,look=-.095,sweep=-.21,frill=.16),cue(1,bob=.037,neck=-.111,frill=.12,tail=.16)]),
 'Sniff':act(1.89,cue(.28,bob=-.072,pitch=.096,neck=.230,head=.14,frill=.20,sweep=.12),cue(.46,bob=-.091,pitch=.119,neck=.277,head=.17,look=.25,frill=-.16),cue(.66,bob=-.08,neck=.221,look=-.192,frill=.16),cue(.82,bob=-.040,look=-.072,tail=.14)),
 'Scan':act(1.72,cue(.22,bob=.044,pitch=-.046,look=.361,head=-.065,frill=.159,sweep=-.21),cue(.52,bob=.01,look=.118,frill=.066,tail=.088),cue(.69,bob=.041,look=-.359,head=-.055,frill=.19,sweep=.216)),
 'Listen':act(1.21,cue(.27,bob=.03,head=-.084,look=.149,frill=.27,sweep=.123),cue(.48,bob=.02,head=.052,frill=-.24,look=.11,sweep=-.104),cue(.68,head=-.064,look=-.181,frill=.29)),
 'Stretch':act(2.01,cue(.28,bob=-.087,pitch=.14,back=.095,neck=.21,frill=.07,tail=.24),cue(.54,bob=-.11,pitch=.179,neck=.27,head=.09,tail=.43,sweep=.089),cue(.79,bob=-.038,pitch=.05,back=.051,neck=.115,tail=.17)),
 'Yawn':act(1.63,cue(.27,bob=.042,pitch=-.069,head=-.167,jaw=.52,frill=.18),cue(.47,bob=.046,neck=-.121,head=-.14,jaw=.63,frill=.21,charge=.11),cue(.73,bob=-.025,neck=.083,jaw=.26,charge=.07)),
 'Walk':(1.13,[cue(0,bob=.016,back=.051,tail=.107),cue(.24,bob=-.012,pitch=.026,roll=.061,yaw=.083,neck=-.061,look=-.08,sweep=.22),cue(.5,bob=.017,back=-.036,tail=.103,frill=.09),cue(.75,bob=-.014,pitch=.027,roll=-.060,yaw=-.078,look=.082,sweep=-.223),cue(1,bob=.016,back=.051,tail=.107)]),
 'Run':(.69,[cue(0,bob=-.063,pitch=.101,back=.07,sweep=.16,tail=.12),cue(.22,bob=.075,pitch=-.042,roll=.057,back=.086,neck=.063,jaw=.17,tail=.17,sweep=.31),cue(.48,bob=-.033,pitch=.085,roll=-.038,back=-.062,head=.084,jaw=.16,sweep=-.17),cue(.76,bob=.079,pitch=-.054,roll=-.058,neck=.082,tail=.21,sweep=-.31),cue(1,bob=-.063,pitch=.101,back=.07,sweep=.16,tail=.12)]),
 'Stalk':(1.52,[cue(0,bob=-.085,pitch=.022,tail=-.048,neck=.1),cue(.26,bob=-.10,roll=.029,yaw=.071,back=.045,neck=.116,sweep=.176),cue(.52,bob=-.079,neck=.102,back=-.042,tail=-.07),cue(.75,bob=-.104,roll=-.032,yaw=-.076,look=.042,sweep=-.187),cue(1,bob=-.085,pitch=.022,tail=-.048,neck=.1)]),
 'Circle':(1.38,[cue(0,bob=-.043,yaw=.069,look=.145),cue(.24,bob=-.061,roll=.068,yaw=.16,back=.083,look=.20,sweep=-.237),cue(.49,bob=-.047,yaw=.119,look=.16,tail=.085,sweep=-.134),cue(.75,bob=-.066,roll=-.073,look=.219,sweep=-.23),cue(1,bob=-.043,yaw=.069,look=.145)]),
 'Return':(1.27,[cue(0,bob=.021,neck=.048,tail=.123),cue(.25,bob=-.026,roll=.055,yaw=.06,sweep=.33,frill=.13),cue(.52,bob=.024,pitch=-.043,neck=.063,tail=.099),cue(.75,bob=-.022,roll=-.05,yaw=-.061,sweep=-.31,frill=-.12),cue(1,bob=.021,neck=.048,tail=.123)]),
 'TurnLeft':act(.89,cue(.27,bob=.027,roll=.062,yaw=.17,look=.254,sweep=-.29),cue(.57,bob=-.016,roll=-.055,yaw=.247,look=.198,sweep=-.22)),
 'TurnRight':act(.89,cue(.26,bob=.029,roll=-.063,yaw=-.173,look=-.248,sweep=.29),cue(.58,bob=-.018,roll=.053,yaw=-.246,look=-.201,sweep=.23)),
 'Alert':act(.94,cue(.25,bob=.069,pitch=-.091,neck=-.148,head=-.115,frill=.30,tail=.32,charge=.30),cue(.64,bob=.031,neck=-.122,frill=.18,charge=.18,sweep=.23)),
 'Warning':(1.18,[cue(0),cue(.208,bob=-.095,pitch=.14,neck=.087,jaw=.08,frill=.13,charge=.20,tail=.29,sweep=-.32),cue(.428,bob=.048,pitch=-.08,neck=-.171,head=-.20,jaw=.28,frill=.43,charge=.53,tail=.46,sweep=.18),cue(.69,bob=.067,pitch=-.12,neck=-.215,head=-.24,jaw=.38,frill=.52,charge=.84,tail=.49,sweep=.35),cue(1,bob=.047,pitch=-.107,neck=-.170,head=-.197,jaw=.41,frill=.45,charge=.82,tail=.32,sweep=.246)]),
 'Discharge':(1.27,[cue(0,bob=.047,pitch=-.107,neck=-.17,head=-.197,jaw=.41,frill=.45,charge=.82,tail=.32,sweep=.246),cue(.22,bob=-.065,pitch=.12,neck=.16,head=.040,jaw=.23,frill=.32,charge=.98,tail=.32,sweep=-.28),cue(.41,bob=-.094,pitch=.09,neck=.071,head=-.158,jaw=.37,frill=.56,charge=1.12,tail=.19,sweep=-.38),cue(.55,bob=.097,pitch=-.14,neck=-.15,head=.141,jaw=.92,frill=.61,charge=1.45,tail=.52,sweep=.44),cue(.67,bob=.077,pitch=-.1,neck=-.133,head=.123,jaw=.53,frill=.46,charge=.81,tail=.31,sweep=.26),cue(.83,bob=-.107,pitch=.092,neck=.181,head=.096,jaw=.18,frill=.095,charge=.23,tail=.16,sweep=-.22),cue(1)]),
 'Bite':act(.66,cue(.13,bob=-.043,pitch=.073,neck=.062,look=-.153,head=.056,jaw=.63,frill=.27,tail=.195),cue(.29,bob=.041,pitch=-.092,neck=.178,look=.11,jaw=.017,frill=.16,tail=.197,sweep=-.25),cue(.57,bob=-.072,pitch=.139,neck=.137,jaw=.133,tail=.27)),
 'Lunge':act(.83,cue(.22,bob=-.132,pitch=.14,neck=.133,jaw=.226,tail=.37,sweep=.21),cue(.43,bob=.165,pitch=-.115,neck=.18,head=-.065,jaw=.58,frill=.39,tail=.27),cue(.64,bob=-.091,pitch=.156,neck=.131,jaw=.06,tail=.22,sweep=-.22)),
 'TailSweep':act(1.17,cue(.22,bob=.053,pitch=.059,roll=-.110,yaw=-.23,look=.29,frill=.19,tail=.22,sweep=-.65),cue(.50,bob=-.046,pitch=.03,roll=.14,yaw=.38,back=.169,look=.151,tail=.13,sweep=.83),cue(.68,bob=-.062,roll=.086,yaw=.208,tail=.23,sweep=.46)),
 'Recover':(1.58,[cue(0,bob=-.132,pitch=.116,neck=.221,head=.104,frill=.14,charge=.12,tail=.05),cue(.29,bob=-.105,pitch=.094,neck=.153,head=.085,charge=.075,sweep=.17),cue(.59,bob=-.039,neck=.067,frill=.15,tail=.14),cue(1)]),
 'Hit':act(.54,cue(.15,bob=.063,pitch=-.147,roll=.168,look=-.229,jaw=.187,frill=-.21,charge=.35,tail=.30,sweep=-.29),cue(.46,bob=-.112,pitch=.104,roll=-.093,neck=.194,frill=.23,tail=.21,sweep=.196),cue(.76,bob=-.038,look=.091,frill=-.12)),
 'Stagger':act(.93,cue(.18,bob=.081,pitch=-.175,roll=-.210,look=.225,jaw=.29,frill=.23,charge=.28,tail=.40,sweep=.45),cue(.42,bob=-.170,pitch=.162,roll=.254,yaw=.19,look=-.16,neck=.164,frill=-.20,tail=.245,sweep=-.365),cue(.66,bob=-.076,roll=-.136,yaw=-.114,neck=.06,head=.093,tail=.13,sweep=.31)),
 'Death':(1.68,[cue(0),cue(.14,bob=-.062,pitch=-.063,roll=-.154,look=.16,jaw=.209,frill=.288,tail=.18,sweep=.398),cue(.40,bob=-.199,pitch=.114,roll=.163,back=.09,neck=.149,head=.169,jaw=.16,frill=-.119,tail=.21,sweep=-.244),cue(.72,bob=-.361,pitch=.035,roll=.076,back=-.092,neck=.116,head=.135,jaw=.09,frill=-.158,charge=-.59,tail=.095,sweep=.274),cue(.86,bob=-.377,pitch=.023,roll=.07,back=-.076,neck=.035,head=.050,jaw=.044,frill=-.19,charge=-.78,tail=.119,sweep=.258),cue(1,bob=-.377,pitch=.023,roll=.07,back=-.076,neck=.035,head=.050,jaw=.044,frill=-.19,charge=-.78,tail=.119,sweep=.258)]),
 'Respawn':(1.39,[cue(0,bob=-.239,pitch=.113,roll=.057,neck=.099,jaw=.047,frill=-.14,charge=-.63,tail=-.103,sweep=.13),cue(.32,bob=-.149,pitch=.094,roll=.064,neck=.065,frill=.276,charge=.41,tail=.17,sweep=-.18),cue(.58,bob=.057,pitch=-.064,roll=-.054,neck=-.154,head=-.10,jaw=.24,frill=.36,charge=.62,tail=.31,sweep=.141),cue(1)])
}
def smooth(q):q=max(0,min(1,q));return q*q*(3-2*q)
def sample(keys,t):
 for i in range(1,len(keys)):
  if t<=keys[i][0]+1e-8:
   a,x=keys[i-1];b,y=keys[i];u=smooth((t-a)/(b-a));return [v+(w-v)*u for v,w in zip(x,y)]
 return keys[-1][1]
def footpath(p,stride,duty,up):
 p=p%1
 if p<duty:return (p-duty/2)*stride,0
 u=(p-duty)/(1-duty);return (.5*duty+u*(1-duty)-smooth(u))*stride,16*u*u*(1-u)*(1-u)*up
headNames=('Neck','Crown','Jaw','Throat','Crest','Frill.L','Frill.R','Horn.L','Horn.R')
tailNames=('Paddle','Tail.01','Tail.02','Tail.03','Tail.Fin')
headProbes=[(V(v),next(iter(w))) for v,w in zip(verts,weights) if next(iter(w)) in headNames and v[2]<.65]
tailProbes=[(V(v),next(iter(w))) for v,w in zip(verts,weights) if next(iter(w)) in tailNames and v[2]<.5]
def evaluate(name,t):
 bob,pitch,roll,yaw,back,neck,look,head,jaw,frill,charge,tail,sweep=sample(A[name][1],t)
 pose={}
 def fixed(n,rot=None,stretch=1):
  a,b,p=bones[n];home=rest[n] if not p else pose[p]@inverted[p]@rest[n]
  if rot is not None:
   q=(rot@home.to_quaternion()).to_matrix().to_4x4();q.translation=home.translation;home=q
  if stretch!=1:home=home@Matrix.Diagonal((stretch,stretch,stretch,1))
  pose[n]=home
 pivot=V((0,0,.63));turn=rz(yaw)@ry(roll)@rx(pitch)
 body=Matrix.Translation(pivot+V((0,-.076*sin(pi*t) if name in ('Lunge','Bite') else 0,bob)))@turn.to_matrix().to_4x4()@Matrix.Translation(-pivot)
 pose['Root']=body@rest['Root']
 fixed('Pelvis',rz(-yaw*.24)@rx(-pitch*.16))
 fixed('Spine',rz(.53*back)@rx(back*.54)@ry(-roll*.27))
 fixed('Ribcage',rz(-.40*back)@rx(back*.29)@ry(roll*.11))
 fixed('Neck',rz(look*.59)@rx(neck));fixed('Crown',rz(look*.42)@rx(head))
 fixed('Jaw',rx(jaw));fixed('Throat',rx(neck*.14),max(.55,1+charge*.33))
 fixed('Crest',rx(-head*.14))
 for k,s in [('L',-1),('R',1)]:
  fixed('Frill.'+k,ry(s*frill*.53)@rz(s*frill*.55))
  fixed('Horn.'+k,rx(-frill*.17)@rz(s*frill*.13))
 # Against an inflexible identical procedural wolf tail, this taper has a
 # mobile paddle base and delayed lateral wave between each tapered cuff.
 for j,n in enumerate(['Paddle','Tail.01','Tail.02','Tail.03','Tail.Fin']):
  offset=.03*sin(2*pi*t-j*.52)
  fixed(n,rz(sweep*(.47+.092*j)+offset)@rx(tail*(.51+.138*j)))
 def orient(n,origin,tip):
  a,b,_=bones[n];q=((b-a).normalized().rotation_difference((tip-origin).normalized())@rest[n].to_quaternion()).to_matrix().to_4x4();q.translation=origin;pose[n]=q
 for (k,typ),(n,a,b,c,d,p) in legs.items():
  s=-1 if k=='L' else 1;fore=typ=='Fore';hip=(pose[p]@inverted[p])@a
  goal=c.copy();dy=dz=0.
  ph=(0 if k=='L' else .5)+(0 if fore else .38)
  data={'Walk':(.43,.65,.113),'Stalk':(.26,.76,.071),'Run':(.77,.48,.191),'Return':(.35,.68,.095)}
  if name in data:dy,dz=footpath(t+ph,*data[name])
  if name=='Circle':
   dx,dz=footpath(t+ph,.216,.65,.089);goal.x+=dx;dy=dx*(.59 if fore else -.32)
  if name.startswith('Turn'):
   q=(1 if name=='TurnLeft' else -1)*sin(pi*t)*(1 if fore else -.64)
   goal.x+=q*.132;dy+=s*q*.131;dz+=max(0,s*q)*.111
  if name=='Stretch':dy+=sin(pi*t)*(-.164 if fore else .12)
  if name=='Lunge':
   q=sin(pi*max(0,min(1,(t-.17)/.47)));dz+=q*.212;dy+=q*(-.18 if fore else .13)
  if name=='Bite' and fore:dy-=sin(pi*t)*.105
  if name=='Discharge':
   q=sin(pi*t)**1.6;goal.x+=s*q*.075;dy+=q*(-.07 if fore else .075)
  if name=='TailSweep' and not fore:
   q=sin(pi*t)**2;goal.x+=s*q*.15;dz+=q*.118 if s<0 else 0
  if name in ('Hit','Stagger') and abs(roll)>.075 and s*roll<0:
   dz+=abs(roll)*.34;dy+=.085*sin(pi*t)
  if name in ('Death','Respawn'):
   u=smooth((t-.13)/.57) if name=='Death' else 1-smooth(t/.64)
   goal=c.lerp(body@c,u)
   goal.x-=s*u*.19;goal.y+=u*(.064 if fore else -.045);goal.z+=u*(.421 if name=='Death' else .210)
  goal.y+=dy;goal.z+=dz
  l1=(a-b).length;l2=(b-c).length;vec=goal-hip
  dlen=max(.0001,min(l1+l2-.002,max(abs(l1-l2)+.003,vec.length)))
  direction=vec.normalized();goal=hip+direction*dlen
  pole=V((s*.87,-.54 if fore else -.69,.51))
  if name in ('Death','Respawn'):pole=turn@pole
  bend=(pole-direction*direction.dot(pole)).normalized()
  along=(l1*l1-l2*l2+dlen*dlen)/(2*dlen)
  knee=hip+direction*along+bend*sqrt(max(0,l1*l1-along*along))
  orient(n[0],hip,knee);orient(n[1],knee,goal)
  lower=d-c
  if dz>.04:lower=rx(-min(.39,dz*1.55))@lower
  orient(n[2],goal,goal+lower)
 if name not in ('Death','Respawn'):
  # Retarget the neck and tail locally if they approach the floor. This keeps
  # crouches, planted paws and jaw opening without dropping teeth through dirt.
  for names,probes,k,sign in ((headNames,headProbes,.59,-1),(tailNames,tailProbes,1.14,1)):
   for j in range(3):
    mats={n:pose[n]@inverted[n] for n in names};gap=.006-min((mats[n]@v).z for v,n in probes)
    if gap<=.001:break
    center=pose[names[0]].translation.copy()
    adjust=Matrix.Translation(center)@rx(sign*min(.28,gap/k)).to_matrix().to_4x4()@Matrix.Translation(-center)
    for n in names:pose[n]=adjust@pose[n]
 if name in ('Death','Respawn') and (t>.14 or name=='Respawn'):
  skin={n:p@inverted[n] for n,p in pose.items()};z=min((skin[next(iter(w))]@V(v)).z for v,w in zip(verts,weights))
  for mat in pose.values():mat.translation.z+=.002-z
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
   loc,q,scale=basis.decompose();pb.location=loc
   if frame and pb.rotation_quaternion.dot(q)<0:q.negate()
   pb.rotation_quaternion=q;pb.scale=scale;pb.keyframe_insert('location',frame=frame,group=n);pb.keyframe_insert('rotation_quaternion',frame=frame,group=n)
   if n=='Throat':pb.keyframe_insert('scale',frame=frame,group=n)
 for fc in act.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
 rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name=name;track.strips.new(name,0,act);track.mute=True
scene=bpy.context.scene;scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);actor.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(D/'plasmabeast.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'plasmabeast.glb'),export_format='GLB',use_selection=True,
 export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
 export_optimize_animation_size=True,export_keep_originals=False,export_def_bones=False)
(D/'plasmabeast-source.json').write_text(json.dumps({'asset':'Original plasma salamander • Amethyst','version':1,'unit':'Blender meters','forwardBlender':'-Y','forwardBabylon':'+Z','bones':list(bones),'vertices':len(verts),'faces':len(faces),'clips':{k:v[0] for k,v in A.items()},'movement':{'Stalk':{'speed':.17,'planted':.76},'Walk':{'speed':.38,'planted':.65},'Run':{'speed':1.12,'planted':.48}},'impact':{'Discharge':.55,'Bite':.29,'Lunge':.64,'TailSweep':.50},'poseSafety':{'Death':'low belly collapse with body surface contact','Discharge':'visual throat/gill and jaw actuation; FX and damage owned by gameplay'}},indent=2))
