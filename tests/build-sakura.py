"""Sakura • original shrine duelist for LAST CITY Classic; Blender 4.3+, no purchased/third-party assets."""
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
skin=mat('Warm complexion','d49f86',0,.58);rose=mat('Sakura silk','d5577b',0,.55)
rose2=mat('Mulberry embroidery','87274f',.03,.58); ivory=mat('Pale dawn ceramic','f5ddcc',.21,.41)
gold=mat('Brushed gold fittings','e7b567',.48,.32);navy=mat('Night indigo woven cloth','263448',.08,.64)
hair=mat('Black-violet silk hair','261e33',.09,.49);steel=mat('Glazed blue steel','829ba8',.49,.34)
blush=mat('Warm rose rouge','bd7471',0,.64);plum=mat('Plum-black lining','482840',.12,.62)
hair_glint=mat('Violet lacquer sheen in hair','3f324f',.08,.46)
plate=mat('Crimson lacquer armor','a73557',.12,.42); petal=mat('Pale petal lacquer','ef8ba2',.18,.38)
iris=mat('Rosewood iris','844753',.02,.39); darktrim=mat('Black plum armor binding','34233c',.14,.47)
ink=mat('Ink & leather','181d29',.14,.54);amber=mat('Chestnut iris','573334',0,.43)
light=mat('Sakura bloom inlay','ff9abc',.12,.4,.12)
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
def bloom(x,y,z,r,b,m=light):
 ball((x,y,z),(.19*r,.085*r,.19*r),b,gold,8,4)
 for j in range(5):
  a=2*pi*j/5;ball((x+.52*r*cos(a),y,z+.52*r*sin(a)),(.35*r,.085*r,.32*r),b,m,8,4)
bones={}
def bone(n,a,b,p=None):bones[n]=(V(a),V(b),p)
bone('Root',(0,0,0),(0,0,.29))
bone('Hips',(0,.027,.99),(0,.023,1.235),'Root')
bone('Spine',(0,.023,1.235),(0,.017,1.44),'Hips')
bone('Chest',(0,.017,1.44),(0,.012,1.695),'Spine')
bone('Neck',(0,-.004,1.70),(0,-.027,1.825),'Chest')
bone('Head',(0,-.027,1.825),(0,-.028,2.121),'Neck')
bone('Plait',(0,.13,2.005),(0,.30,1.73),'Head')
bone('PlaitTip',(0,.3,1.73),(0,.351,1.55),'Plait')
bone('Bow',(0,.176,1.19),(0,.383,1.19),'Hips')
arms={};legs={}
for s,k in ((-1,'L'),(1,'R')):
 a=(s*.115,.019,.995);b=(s*.137,-.017,.583);c=(s*.145,.025,.177);d=(s*.148,-.093,.083)
 n=['Hip.'+k,'Shin.'+k,'Foot.'+k];bone(n[0],a,b,'Hips');bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1]);legs[k]=(n,V(a),V(b),V(c),V(d),'Hips')
 a=(s*.228,.010,1.65);b=(s*.315,-.017,1.353);c=(s*.344,-.066,1.09);d=(s*.344,-.072,.955)
 n=['Shoulder.'+k,'Forearm.'+k,'Hand.'+k];bone(n[0],a,b,'Chest');bone(n[1],b,c,n[0]);bone(n[2],c,d,n[1]);arms[k]=(n,V(a),V(b),V(c),V(d),'Chest')
 bone('Digits.'+k,d,(s*.345,-.071,.890),n[2])
 bone('Haori.'+k,(s*.207,.045,1.63),(s*.318,.082,1.35),n[0])
 bone('Skirt.'+k,(s*.137,.02,1.156),(s*.233,-.016,.741),'Hips')
 bone('Stream.'+k,(s*.167,.17,1.19),(s*.239,.30,.887),'Bow')
bone('Glaive',(.342,-.115,1.022),(.342,-.115,1.32),'Hand.R')
bone('GlaiveTip',(.409,-.147,2.685),(.409,-.147,2.735),'Glaive')
bone('GlaiveHeel',(.342,-.115,.435),(.342,-.115,.365),'Glaive')
# Body underdress, regular fabric compression across hips and torso.
loft([(.86,0,.036,.152,.124),(.995,0,.039,.189,.146),(1.095,0,.036,.187,.141),(1.202,0,.03,.145,.119)],'Hips',navy,16,True)
def torso(z):
 u=max(0,min(1,(z-1.19)/.4));return {'Spine':1-u,'Chest':u}
loft([(1.10,0,.036,.153,.121),(1.27,0,.018,.145,.107),(1.44,0,.012,.203,.141),(1.57,0,-.014,.226,.137),(1.68,0,.006,.213,.111),(1.731,0,.004,.086,.081)],torso,rose2,18,True)
loft([(1.097,0,.018,.171,.14),(1.143,0,.012,.192,.15),(1.238,0,.010,.169,.139),(1.259,0,.013,.156,.126)],'Hips',rose,16,False,lambda j,i:gold if j!=1 else (ivory if i in [10,11] else rose2))
for s,k in ((-1,'L'),(1,'R')):
 # Five folds in each skirt half are continuous fabric with actual root attachment.
 rows=[]
 for j in range(6):
  f=j/5;row=[]
  for i in range(13):
   u=i/12; ang=.062+u*pi/2*1.89
   row.append((s*(.171+.171*f)*sin(ang)*(1+.063*sin(u*22)),
              .025+(.132+.131*f)*(-cos(ang))*(1+.046*sin(u*17)),
              1.16-.49*f+.055*f*sin(u*pi)-.047*f*cos(u*7),))
  rows.append(row)
 for j in range(5):
  for i in range(12):
   p=[rows[j][i],rows[j+1][i],rows[j+1][i+1],rows[j][i+1]]
   def cloth(p):
    z=p[2];w=max(0,min(1,(1.155-z)/.24));return add(p,{'Hips':1-w,'Skirt.'+k:w})
   ids=[cloth(v) for v in p];poly(ids if s==1 else ids[::-1],gold if j==4 else rose if i%3 else rose2,True)
 for i in range(11):
  rod(rows[5][i],rows[5][i+1],.008,.008,'Skirt.'+k,ivory,6)
 # Rear sleeve below the laminated shoulder guards.
 panel([(s*.195,.101,1.644),(s*.326,.091,1.588),(s*.427,.130,1.314),(s*.397,.234,1.245),(s*.28,.225,1.336)],(0,.012,0),'Haori.'+k,rose2,gold)
 # Bow and forked trailing streamers, useful gait silhouettes from back camera.
 ribbon([(s*.042,.187,1.206),(s*.278,.303,1.262),(s*.321,.350,1.184),(s*.210,.28,1.144),(s*.067,.192,1.197)],.057,'Bow',ivory,10)
 panel([(s*.16,.228,1.202),(s*.209,.257,1.225),(s*.352,.344,.896),(s*.301,.35,.835),(s*.228,.32,.890)],(0,.014,0),'Stream.'+k,rose,gold)
bloom(0,-.169,1.184,.058,'Hips',light)
# The shrine guard has the compact, large-eyed proportions of the Classic
# roster. Facial layers are placed in front of the actual curved cheeks.
rod((0,-.013,1.684),(0,-.026,1.849),.079,.087,'Neck',skin,16,1,True)
loft([(1.795,0,-.057,.066,.074),(1.819,0,-.074,.102,.100),
 (1.858,0,-.062,.144,.121),(1.919,0,-.046,.170,.143),
 (1.982,0,-.030,.176,.149),(2.046,0,-.025,.165,.139),
 (2.104,0,-.011,.137,.117),(2.147,0,.005,.081,.078),
 (2.169,0,.008,.019,.021)],'Head',skin,24,True)
ball((0,-.192,1.913),(.020,.024,.027),'Head',skin,10,5)
ribbon([(-.031,-.187,1.866),(-.014,-.198,1.864),(.009,-.199,1.864),(.034,-.186,1.870)],.006,'Head',rose2,6)
ribbon([(-.018,-.196,1.859),(.002,-.199,1.855),(.021,-.193,1.860)],.004,'Head',blush,6)
for q in (-1,1):
 ball((q*.170,-.017,1.921),(.027,.041,.045),'Head',skin,10,5)
 # A layered optical shape: lash frame, sclera, colored iris, pupil and catchlight.
 ball((q*.090,-.159,1.967),(.064,.021,.030),'Head',ink,12,5)
 ball((q*.089,-.175,1.962),(.055,.014,.023),'Head',ivory,12,5)
 ball((q*.080,-.188,1.963),(.025,.008,.021),'Head',iris,12,5)
 ball((q*.078,-.194,1.963),(.012,.004,.017),'Head',ink,9,4)
 ball((q*.085,-.199,1.973),(.008,.003,.006),'Head',ivory,7,3)
 ribbon([(q*.041,-.170,2.006),(q*.080,-.177,2.020),(q*.112,-.163,2.022),(q*.137,-.146,2.012)],.009,'Head',hair,6)
 ball((q*.128,-.142,1.916),(.027,.014,.010),'Head',blush,8,4)
 rod((q*.171,-.039,1.927),(q*.184,-.063,1.860),.007,.006,'Head',gold,6)
 panel([(q*.183,-.072,1.875),(q*.198,-.072,1.857),(q*.183,-.076,1.823),(q*.170,-.072,1.853)],(0,.011,0),'Head',petal,gold)
# Asymmetric sweep, violet surface locks, lacquer pin and articulated braid.
loft([(1.914,0,.085,.148,.086),(1.991,0,.062,.184,.128),
 (2.056,0,.030,.194,.160),(2.125,0,.013,.174,.144),
 (2.179,0,.032,.127,.109),(2.196,0,.046,.052,.049)],'Head',hair,22,True)
for i in range(6):
 q=(i-2.5)/2.5
 pts=[(q*.115,.056,2.164),(q*.126-.020,-.051,2.167),
   (q*.117-.037,-.132,2.121),(q*.101-.050,-.156,2.087+.025*q)]
 ribbon(pts,.045,'Head',hair,9)
 ribbon([(x,y-.012,z+.026) for x,y,z in pts[1:]],.009,'Head',hair_glint,6)
for q in (-1,1):
 ribbon([(q*.137,.036,2.107),(q*.181,-.025,2.047),(q*.173,-.076,1.974),
   (q*.166,-.090,1.913),(q*.146,-.104,1.864)],.047,'Head',hair,9)
 ribbon([(q*.164,.071,2.046),(q*.175,.050,1.982),(q*.163,.049,1.927)],.026,'Head',hair_glint,8)
ball((.020,.141,2.105),(.114,.107,.092),'Head',hair,14,6)
for i in range(3):
 x=(i-1)*.037
 ribbon([(x,.161,2.065),(x*1.20,.243,1.991),(x*1.25,.298,1.846),(x*.90,.304,1.756)],.042,'Plait',hair if i!=2 else hair_glint,8)
 ribbon([(x*.90,.304,1.756),(x,.332,1.672),(x*.80,.348,1.614),(x*1.31,.363,1.57)],.030,'PlaitTip',hair,7)
rod((-.022,.062,2.122),(.207,-.034,2.113),.015,.012,'Head',gold,8)
bloom(.157,-.074,2.100,.072,'Head',petal);bloom(.212,-.025,2.124,.044,'Head',ivory)
# A dark plum armor foundation and three faceted petals give the torso a
# clear hierarchy at match zoom. Decorative seams are backed with geometry.
for q,k in ((-1,'L'),(1,'R')):
 for j in range(3):
  x=q*(.210+j*.038); z=1.700-j*.069
  p=[(x-q*.041,-.139,z-.020),(x+q*.090,-.167,z+.023),
     (x+q*.172,-.100,z-.015),(x+q*.165,.066,z-.068),
     (x+q*.088,.103,z-.091),(x-q*.026,.029,z-.076)]
  panel(p,(0,0,-.034),'Haori.'+k,darktrim,gold)
  center=sum((V(v) for v in p),V())/6
  top=[tuple(center+(V(v)-center)*.82+V((0,-.009,.008))) for v in p]
  panel(top,(0,0,-.016),'Haori.'+k,ivory if j==0 else petal if j==1 else plate,gold)
  for t in (0,1):
   x1=x+q*(.053+.03*t);ball((x1,-.153,z-.010),(.009,.007,.009),'Haori.'+k,gold,7,3)
 p=[(q*.024,-.181,1.562),(q*.151,-.164,1.613),(q*.205,-.157,1.522),
    (q*.148,-.192,1.412),(q*.047,-.204,1.373)]
 panel(p,(0,-.018,0),'Chest',plate,gold)
 ribbon([(q*.041,-.214,1.397),(q*.134,-.213,1.432),(q*.179,-.187,1.520)],.008,'Chest',petal,6)
 # Split short armored tassets over the long silk folds, each on the skirt rig.
 for j in range(2):
  z=1.124-j*.117; x=q*(.061+j*.010)
  panel([(x,-.158-j*.021,z),(x+q*.130,-.132-j*.021,z+.014),
         (x+q*.151,-.149-j*.030,z-.104),(x+q*.058,-.198-j*.028,z-.130),
         (x-q*.016,-.187-j*.024,z-.076)],(0,-.013,0),'Skirt.'+k,plate if j else darktrim,gold)
bloom(0,-.245,1.462,.053,'Chest',petal)
# Fitted sleeves, slim gauntlets and boots (sculpted vamps, not boxes).
for k,(n,a,b,c,d,p) in arms.items():
 s=-1 if k=='L' else 1
 rod(a,b,.092,.057,n[0],rose,12,1.12,True)
 rod(b,c,.058,.043,n[1],navy,12,1,True);rod(b+(c-b)*.26,b+(c-b)*.83,.070,.056,n[1],ivory,10)
 rod(b+(c-b)*.28,b+(c-b)*.37,.072,.071,n[1],gold,10)
 ball(d.lerp(c,.42),(.048,.039,.068),n[2],skin,12,6)
 for j in range(4):
  x=s*(.312+j*.017);z=.963+[.006,0,.0,.011][j]
  rod((x,-.071,z+.043),(x,-.089,z-.029),.010,.008,'Digits.'+k,skin,7,1,True)
 rod((s*.315,-.090,1.051),(s*.307,-.123,1.007),.014,.012,n[2],skin,8,1,True)
for k,(n,a,b,c,d,p) in legs.items():
 s=-1 if k=='L' else 1;x=c.x
 rod(a,b,.107,.069,n[0],navy,11,1.15,True)
 rod(b,c,.072,.060,n[1],navy,12,1.1,True)
 for j in range(2):
  z=.572-j*.159; w=.066-j*.008
  panel([(x-w,-.116,z-.030),(x,-.145,z+.016),(x+w,-.116,z-.030),
         (x+w*.80,-.098,z-.123),(x,-.117,z-.160),(x-w*.80,-.099,z-.125)],(0,-.021,0),n[1],ivory if j==0 else plate,gold)
  rod((x,-.154+j*.023,z-.013),(x,-.139+j*.013,z-.103),.009,.006,n[1],petal,6)
 loft([(.011,x,-.089,.076,.143),(.048,x,-.084,.092,.157),(.097,x,-.078,.090,.145),(.136,x,-.044,.071,.108),(.186,x,.003,.062,.070)],n[2],ivory,13,True,lambda j,i:ink if j==0 else rose if i in (8,9,10) else ivory)
# Original naginata, rigid mounted to right palm. Geometry follows hand/tip marker.
x=.342;y=-.115
rod((x,y,.430),(x,y,2.144),.023,.026,'Glaive',plum,10)
for z in (.449,.48,.716,.747,.921,1.065,1.18,1.723,1.952,2.101):
 rod((x,y,z-.023),(x,y,z+.025),.032,.033,'Glaive',gold,10)
for i in range(11):
 z=.944+i*.013;rod((x-.023,y-.004,z-.006),(x+.008,y-.025,z+.012),.007,.007,'Glaive',rose,6)
panel([(x,y,2.061),(x+.128,y,2.115),(x+.222,y,2.258),(x+.233,y,2.411),(x+.146,y,2.565),(x+.067,y,2.685),(x+.072,y,2.474),(x+.021,y,2.316),(x-.038,y,2.181)],(0,-.032,0),'Glaive',steel,gold)
panel([(x-.014,y-.049,2.129),(x+.119,y-.049,2.134),(x+.190,y-.049,2.274),(x+.191,y-.049,2.426),(x+.115,y-.049,2.526),(x+.089,y-.049,2.357)],(0,-.009,.006),'Glaive',ivory,light)
bloom(x+.064,y-.067,2.219,.054,'Glaive',rose)
panel([(x-.040,y,2.048),(x+.11,y,2.031),(x+.106,y,1.971),(x+.035,y,1.945),(x-.061,y,1.992)],(0,-.049,0),'Glaive',gold,rose)
arm=bpy.data.armatures.new('Sakura · articulated character and weapon');rig=bpy.data.objects.new('SakuraRig',arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(a,b,p) in bones.items():
 e=arm.edit_bones.new(n);e.head=a;e.tail=b
 if p:e.parent=arm.edit_bones[p];e.use_connect=False
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
# Per-corner palette keeps each authored detail; three physically different
# shader families cap material splitting without baking a texture or using a CDN.
palette=[m.diffuse_color[:] for m in M]
metalFamily={gold,ivory,steel,petal,plate}
glowFamily={light}
shader=[M[mat('Fabric and skin palette','ffffff',.06,.54)],
 M[mat('Metal and glazed tile palette','ffffff',.39,.36)],
 M[mat('Inlay palette','ffffff',.13,.40,.12)]]
for m in shader:
 nodes=m.node_tree.nodes
 col=nodes.new('ShaderNodeVertexColor');col.layer_name='Palette'
 m.node_tree.links.new(col.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
 if m==shader[2]:m.node_tree.links.new(col.outputs['Color'],nodes.get('Principled BSDF').inputs['Emission Color'])
# Separate skinned body and weapon mesh so gameplay can normalize by body
# height, inspect armature sockets and omit duplicate legacy props.
def mesh_from(name,subset):
 used=sorted({i for j in subset for i in faces[j]}); idx={x:i for i,x in enumerate(used)}
 mesh=bpy.data.meshes.new(name+' surface');mesh.from_pydata([verts[i] for i in used],[],[[idx[x] for x in faces[j]] for j in subset])
 for m in shader:mesh.materials.append(m)
 # Face material indices carry source palette through the winding pass, then
 # get remapped to the three render families.
 for p,j in zip(mesh.polygons,subset):p.material_index=mats[j];p.use_smooth=smooths[j]
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 attr=mesh.color_attributes.new(name='Palette',type='BYTE_COLOR',domain='CORNER')
 mesh.color_attributes.active_color=attr
 for p,j in zip(mesh.polygons,subset):
  color=mats[j];p.material_index=1 if color in metalFamily else (2 if color in glowFamily else 0)
  for loop in p.loop_indices:attr.data[loop].color=palette[color]
 actor=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(actor);actor.parent=rig
 gr={n:actor.vertex_groups.new(name=n) for n in bones}
 for i,orig in enumerate(used):
  for n,w in weights[orig].items():
   if w>0:gr[n].add([i],w,'REPLACE')
 mod=actor.modifiers.new('Skin • fitted skeleton','ARMATURE');mod.object=rig
 return actor
bodyfaces=[i for i,f in enumerate(faces) if 'Glaive' not in weights[f[0]]]
weaponfaces=[i for i,f in enumerate(faces) if 'Glaive' in weights[f[0]]]
actor=mesh_from('SakuraBody',bodyfaces);weapon=mesh_from('SakuraGlaive',weaponfaces)
rest={n:arm.bones[n].matrix_local.copy() for n in bones};inverted={n:m.inverted() for n,m in rest.items()}
keys=('bob','pitch','yaw','roll','look','nod','lx','ly','lz','rx','ry','rz','wp','wy','wr','grip','stage','cloth')
def cue(t,**v):return t,tuple(v.get(k,0.) for k in keys)
def act(length,*k):return length,[cue(0,wp=.16,wy=.07),*k,cue(1,wp=.16,wy=.07)]
A={
 'Idle_Loop':(3.3,[cue(0,wp=.16,wy=.07),cue(.26,bob=.019,roll=.043,look=.105,ly=-.075,lz=.044,ry=-.070,wp=.23,wy=.21,cloth=.12),cue(.53,bob=.009,pitch=.037,nod=.045,wp=.16,wy=-.12,cloth=-.09),cue(.79,bob=.024,roll=-.038,look=-.085,wp=.144,wy=.13,cloth=.17),cue(1,wp=.16,wy=.07)]),
 'PetalIdle_Loop':(2.87,[cue(0,bob=.01,ly=-.082,lz=.086,wp=.17,wy=.06),cue(.30,bob=.015,pitch=.075,look=.13,nod=.152,lx=.27,ly=-.202,lz=.301,wp=.193,wy=.14,wr=.103,cloth=.15),cue(.56,bob=.022,pitch=.081,nod=.191,lx=.31,ly=-.221,lz=.34,wp=.15,wy=.01,wr=.19,cloth=-.11),cue(.77,look=-.16,nod=.07,lx=.166,ly=-.135,lz=.201,wp=.19,wy=-.07),cue(1,bob=.01,ly=-.082,lz=.086,wp=.17,wy=.06)]),
 'Inspect_Loop':(2.56,[cue(0,bob=.01,wp=.19,wy=.025),cue(.28,pitch=.102,yaw=.08,nod=.215,look=-.13,rx=.09,ry=-.147,rz=.163,lx=.16,ly=-.234,lz=.216,wp=.582,wy=-.29,wr=.30,grip=.63),cue(.56,pitch=.092,yaw=.068,nod=.202,look=.12,ry=-.171,rz=.195,lx=.22,ly=-.24,lz=.213,wp=.624,wy=.18,wr=.10,grip=.65),cue(.78,nod=.092,rx=.06,rz=.089,wp=.314,wy=.12,grip=.21),cue(1,bob=.01,wp=.19,wy=.025)]),
 'Ready_Loop':(1.96,[cue(0,bob=-.064,pitch=.058,rx=.04,ry=-.13,rz=.132,wp=.85,wy=.31,wr=.2,grip=.67),cue(.30,bob=-.074,pitch=.086,look=.09,rx=.081,ry=-.16,rz=.14,wp=.91,wy=.38,wr=.18,grip=.72,cloth=.19),cue(.64,bob=-.065,pitch=.061,look=-.092,ry=-.136,rz=.16,wp=.81,wy=.24,wr=.18,grip=.74,cloth=-.11),cue(1,bob=-.064,pitch=.058,rx=.04,ry=-.13,rz=.132,wp=.85,wy=.31,wr=.2,grip=.67)]),
 'Walk_Fwd_Loop':(1.16,[cue(0,bob=-.012,pitch=.037,ry=-.036,wp=.43,wy=.23,grip=.18),cue(.24,bob=.025,pitch=.041,roll=.061,yaw=.063,ly=-.198,lz=.040,ry=.121,rz=.086,wp=.55,wy=.31,wr=.112,cloth=.21),cue(.50,bob=-.012,pitch=.038,ry=-.023,wp=.42,wy=.22,grip=.19),cue(.76,bob=.026,pitch=.044,roll=-.061,yaw=-.052,ly=.15,ry=-.110,rz=.114,wp=.49,wy=.31,wr=.086,cloth=-.19),cue(1,bob=-.012,pitch=.037,ry=-.036,wp=.43,wy=.23,grip=.18)]),
 'Walk_Formal_Loop':(1.38,[cue(0,bob=-.026,pitch=.03,ry=-.060,rz=.104,wp=.28,wy=.18,grip=.26),cue(.25,bob=.02,roll=.041,yaw=.029,ly=-.10,rz=.112,wp=.32,wy=.21,cloth=.15),cue(.5,bob=-.023,pitch=.034,ry=-.061,rz=.104,wp=.278,wy=.177,grip=.27),cue(.75,bob=.018,roll=-.040,yaw=-.031,ly=.07,ry=-.039,rz=.102,wp=.31,wy=.173,cloth=-.14),cue(1,bob=-.026,pitch=.03,ry=-.060,rz=.104,wp=.28,wy=.18,grip=.26)]),
 'Jog_Fwd_Loop':(.79,[cue(0,bob=-.046,pitch=.108,ly=-.13,ry=-.05,rz=.132,wp=.91,wy=.42,grip=.40),cue(.26,bob=.063,pitch=.135,roll=.075,yaw=.077,ly=-.245,lz=.114,ry=.06,rz=.13,wp=.98,wy=.47,wr=.235,cloth=.35),cue(.52,bob=-.038,pitch=.113,ly=.025,ry=-.163,rz=.126,wp=.90,wy=.42,grip=.41),cue(.76,bob=.065,pitch=.132,roll=-.07,yaw=-.075,ly=.138,ry=-.216,rz=.145,wp=.96,wy=.39,wr=.257,cloth=-.35),cue(1,bob=-.046,pitch=.108,ly=-.13,ry=-.05,rz=.132,wp=.91,wy=.42,grip=.40)]),
 'Sprint_Loop':(.66,[cue(0,bob=-.064,pitch=.19,ly=-.16,ry=-.053,rz=.18,wp=1.14,wy=.36,grip=.51),cue(.23,bob=.092,pitch=.227,roll=.093,yaw=.086,ly=-.28,lz=.15,ry=.05,rz=.20,wp=1.14,wy=.41,wr=.21,cloth=.47),cue(.51,bob=-.064,pitch=.20,ly=.11,ry=-.19,rz=.17,wp=1.11,wy=.38,grip=.53),cue(.76,bob=.093,pitch=.222,roll=-.09,yaw=-.082,ly=.21,ry=-.25,rz=.25,wp=1.19,wy=.36,wr=.247,cloth=-.46),cue(1,bob=-.064,pitch=.19,ly=-.16,ry=-.053,rz=.18,wp=1.14,wy=.36,grip=.51)]),
 'Attack01':act(.59,cue(.21,bob=-.080,pitch=.076,yaw=-.28,roll=-.10,look=.14,rx=.14,ry=.15,rz=.17,wp=.80,wy=-.74,wr=.23,grip=.83,stage=.24,cloth=-.25),cue(.48,bob=-.111,pitch=.146,yaw=.30,roll=.121,rx=.018,ry=-.232,rz=.236,wp=1.45,wy=.485,wr=.04,grip=.88,stage=.45,cloth=.38),cue(.68,bob=-.09,pitch=.101,yaw=.24,look=-.092,ry=-.135,rz=.150,wp=1.22,wy=.63,wr=.12,grip=.57,cloth=.19)),
 'Attack02':act(.64,cue(.24,bob=-.068,pitch=.086,yaw=.34,roll=.126,look=-.14,rx=-.19,ry=-.085,rz=.30,wp=1.18,wy=.77,wr=.36,grip=.85,stage=.24,cloth=.32),cue(.52,bob=-.138,pitch=.189,yaw=-.309,roll=-.137,rx=.115,ry=-.184,rz=.131,wp=1.74,wy=-.499,wr=-.15,grip=.89,stage=.48,cloth=-.41),cue(.75,bob=-.098,pitch=.102,yaw=-.221,ry=-.108,rz=.11,wp=1.36,wy=-.67,wr=-.06,grip=.59,cloth=-.25)),
 'Attack03':act(.73,cue(.22,bob=-.075,pitch=-.06,yaw=-.19,look=.12,rx=.14,ry=.029,rz=.526,wp=-.573,wy=-.225,wr=.11,grip=.87,stage=.18,cloth=-.29),cue(.41,bob=.082,pitch=-.101,rx=.13,ry=-.08,rz=.73,wp=-.259,wy=-.29,wr=.03,grip=.80,stage=.36,cloth=-.30),cue(.58,bob=-.236,pitch=.285,yaw=.185,nod=.137,rx=.022,ry=-.29,rz=.13,wp=1.57,wy=.02,wr=.031,grip=.91,stage=.52,cloth=.41),cue(.76,bob=-.151,pitch=.18,ry=-.19,rz=.114,wp=1.26,wy=.15,grip=.77,cloth=.27)),
 'PetalSweep':act(.86,cue(.21,bob=-.129,pitch=.14,yaw=-.38,roll=-.124,look=.18,rx=.127,ry=.04,rz=.186,wp=1.02,wy=-.938,wr=.296,grip=.85,stage=.33,cloth=-.42),cue(.56,bob=-.168,pitch=.209,yaw=.45,roll=.168,look=.012,rx=-.1,ry=-.284,rz=.242,wp=1.535,wy=.767,wr=.062,grip=.96,stage=.58,cloth=.62),cue(.77,bob=-.092,pitch=.111,yaw=.329,ry=-.114,rz=.137,wp=1.38,wy=1.003,wr=.132,grip=.71,cloth=.37)),
 'PetalWard':act(.74,cue(.24,bob=-.112,pitch=.176,look=-.055,lx=.25,ly=-.27,lz=.376,ry=-.098,rz=.142,wp=.93,wy=.50,wr=.17,cloth=.13),cue(.44,bob=-.178,pitch=.155,lx=.22,ly=-.38,lz=.39,rx=.059,ry=-.171,rz=.297,wp=.95,wy=.635,wr=.19,cloth=.21),cue(.73,bob=-.081,pitch=.083,lx=.164,ly=-.224,lz=.264,wp=.74,wy=.31,cloth=-.17)),
 'Hit_Chest':act(.44,cue(.17,bob=.018,pitch=-.19,roll=.123,yaw=-.064,look=-.163,lx=-.046,ly=-.149,lz=.21,rx=.117,rz=.215,wp=.92,wy=-.60,wr=.24,cloth=.32),cue(.49,bob=-.127,pitch=.177,roll=-.082,look=.071,lz=.119,ry=-.153,rz=.105,wp=.64,wy=.245,cloth=-.28)),
 'Hit_Stomach':act(.49,cue(.19,bob=-.128,pitch=.38,roll=-.053,nod=.22,lx=.14,ly=-.163,lz=.164,ry=-.091,rz=.244,wp=1.06,wy=-.09,cloth=.24),cue(.59,bob=-.099,pitch=.201,nod=.17,lz=.13,wp=.61,wy=.27,cloth=-.12)),
 'Turn90_L':act(.75,cue(.29,bob=.025,yaw=.28,look=.28,roll=.08,rz=.096,wp=.56,wy=.44,cloth=.27),cue(.64,bob=-.024,yaw=.40,look=.218,roll=-.058,wp=.46,wy=.25,cloth=.31)),
 'Turn90_R':act(.75,cue(.29,bob=.026,yaw=-.29,look=-.293,roll=-.078,rz=.104,wp=.54,wy=-.40,cloth=-.27),cue(.62,bob=-.028,yaw=-.39,look=-.22,roll=.061,wp=.47,wy=-.26,cloth=-.31)),
 'Dodge_Left':act(.62,cue(.26,bob=-.152,pitch=.203,roll=.21,yaw=.07,lx=-.151,ly=-.109,lz=.199,ry=-.072,rz=.26,wp=.82,wy=.59,cloth=.34,stage=.43),cue(.56,bob=-.104,pitch=.121,roll=.171,wp=.75,wy=.46,rz=.176,cloth=.28,stage=.49)),
 'Dodge_Right':act(.62,cue(.24,bob=-.147,pitch=.199,roll=-.213,yaw=-.083,rx=.158,ry=-.085,rz=.271,wp=.83,wy=-.48,cloth=-.35,stage=.42),cue(.54,bob=-.108,pitch=.145,roll=-.175,wp=.745,wy=-.40,rz=.183,cloth=-.29,stage=.48)),
 'Death01':(1.6,[cue(0,wp=.16,wy=.07),cue(.15,bob=-.125,pitch=-.085,roll=.132,look=.138,lx=.093,ly=-.066,lz=.15,ry=-.124,rz=.068,wp=.41,wy=.28,cloth=.32),cue(.43,bob=-.274,pitch=.24,roll=.175,nod=.19,lx=.12,ly=-.21,lz=.054,rx=.11,ry=-.148,rz=-.094,wp=1.21,wy=.41,wr=.19,cloth=-.31),cue(.76,bob=-.435,pitch=.45,roll=.33,nod=.241,lx=.11,ly=-.334,lz=-.080,rx=.116,ry=-.16,rz=-.164,wp=1.65,wy=.65,wr=.19,cloth=.13),cue(1,bob=-.435,pitch=.45,roll=.33,nod=.241,lx=.11,ly=-.334,lz=-.080,rx=.116,ry=-.16,rz=-.164,wp=1.65,wy=.65,wr=.19,cloth=.13)]),
 'Crouch_Exit':(1.14,[cue(0,bob=-.407,pitch=.401,roll=.179,nod=.203,ly=-.243,lz=-.077,ry=-.163,rz=-.114,wp=1.23,wy=.43),cue(.36,bob=-.28,pitch=.327,nod=.17,ly=-.172,lz=.055,ry=-.171,rz=.078,wp=.91,wy=.26,cloth=.28),cue(.63,bob=.023,pitch=-.069,nod=-.089,ly=-.107,ry=-.078,rz=.17,wp=.45,wy=.15,cloth=.16),cue(1,wp=.16,wy=.07)]),
 'Victory':act(2.03,cue(.23,bob=-.081,pitch=.086,nod=.095,lx=.18,ly=-.21,lz=.31,ry=-.12,rz=.138,wp=.39,wy=.273,cloth=.34),cue(.47,bob=.062,pitch=-.083,nod=-.129,lx=.059,ly=-.23,lz=.29,rx=.148,ry=-.095,rz=.55,wp=.014,wy=-.23,cloth=-.27),cue(.68,bob=.049,nod=-.093,rz=.43,lz=.263,wp=.034,wy=.049,cloth=.19),cue(.83,bob=.029,look=.13,lz=.12,rz=.22,wp=.147,wy=.122))
}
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
def evaluate(name,t):
 bob,pitch,yaw,roll,look,nod,lx,ly,lz,xx,yy,zz,wp,wy,wr,grip,stage,cloth=sample(A[name][1],t)
 pose={}
 def fixed(n,rot=None):
  a,b,p=bones[n];home=rest[n] if not p else pose[p]@inverted[p]@rest[n]
  if rot is not None:
   q=(rot@home.to_quaternion()).to_matrix().to_4x4();q.translation=home.translation;home=q
  pose[n]=home
 center=V((0,0,1.005));body=Matrix.Translation(center+V((0,-.073*stage,bob)))@(rz(yaw)@ry(roll)@rx(pitch)).to_matrix().to_4x4()@Matrix.Translation(-center)
 pose['Root']=body@rest['Root']
 fixed('Hips',rx(-.28*pitch)@ry(-.15*roll)@rz(-.18*yaw))
 fixed('Spine',rx(.12*pitch)@ry(.11*roll));fixed('Chest',rz(.12*yaw)@rx(.21*pitch))
 fixed('Neck',rx(.25*nod)@rz(.36*look));fixed('Head',rx(.75*nod)@rz(.64*look))
 fixed('Plait',rz(.44*cloth)@rx(-cloth*.39));fixed('PlaitTip',rz(.56*cloth)@rx(-cloth*.49));fixed('Bow',rz(.37*cloth))
 def orient(n,origin,tip):
  a,b,_=bones[n];q=((b-a).normalized().rotation_difference((tip-origin).normalized())@rest[n].to_quaternion()).to_matrix().to_4x4();q.translation=origin;pose[n]=q
 def chain(names,a,b,c,d,p,goal,pole,end):
  hip=(pose[p]@inverted[p])@a;l1=(a-b).length;l2=(b-c).length;vec=goal-hip
  L=max(.0001,min(l1+l2-.001,max(abs(l1-l2)+.002,vec.length)));di=vec.normalized();goal=hip+di*L
  bend=(pole-di*di.dot(pole)).normalized();delta=(l1*l1-l2*l2+L*L)/(2*L)
  middle=hip+di*delta+bend*sqrt(max(0,l1*l1-delta*delta))
  orient(names[0],hip,middle);orient(names[1],middle,goal);orient(names[2],goal,goal+end)
 locomotion={'Walk_Fwd_Loop':(.76,.64,.132),'Walk_Formal_Loop':(.59,.70,.101),'Jog_Fwd_Loop':(1.015,.54,.186),'Sprint_Loop':(1.20,.49,.25)}
 for k,(n,a,b,c,d,p) in legs.items():
  s=-1 if k=='L' else 1;goal=c.copy();dy=dz=0
  if name in locomotion:dy,dz=foot(t+(0 if k=='L' else .5),*locomotion[name])
  if name.startswith('Turn90_'):
   x=(1 if name.endswith('_L') else -1)*sin(pi*t)*s
   goal.x+=x*.117;dy+=x*.064;dz+=max(0,x)*.109
  if name.startswith('Dodge_'):
   x=(1 if name.endswith('_L') else -1)*sin(pi*t);goal.x+=x*.176;dz+=max(0,s*x)*.13
  dy-=stage*(.22 if s>0 else -.128)
  if name in ('Death01','Crouch_Exit'):
   q=smooth((t-.14)/.62) if name=='Death01' else 1-smooth(t/.70)
   goal.x+=s*q*.084;dy+=q*(.23 if s<0 else -.08)
  goal.y+=dy;goal.z+=dz
  chain(n,a,b,c,d,p,goal,V((s*.13,-1,.03)),rx(-min(.33,dz*1.12))@(d-c))
  fixed('Skirt.'+k,rx(-.26*pitch-dz*.67)@ry(s*.08+cloth*.20)@rz(.12*cloth))
  fixed('Stream.'+k,rx(-.64*cloth)@rz(cloth*.57))
 # Right hand sets the weapon pivot. Guided action poses can place the
 # opposite hand on the haft instead of unconstrained crossed-arm poses.
 n,a,b,c,d,p=arms['R'];goal=(pose[p]@inverted[p])@c+V((xx,yy,zz))
 chain(n,a,b,c,d,p,goal,V((.78,.31,-.36)),rz(wy*.37)@rx(wp*.36)@(d-c))
 a,b,p=bones['Glaive'];pivot=(pose[p]@inverted[p])@a
 plate=(rz(wy)@ry(wr)@rx(wp)@rest['Glaive'].to_quaternion()).to_matrix().to_4x4();plate.translation=pivot;pose['Glaive']=plate
 fixed('GlaiveTip');fixed('GlaiveHeel')
 n,a,b,c,d,p=arms['L'];guide=V((lx,ly,lz))
 goal=(pose[p]@inverted[p])@c+guide
 axis=(pose['GlaiveTip'].translation-pivot).normalized()
 if grip>.08:
  anchor=pivot+axis*(.112 if name!='Attack03' else .175)
  goal=goal.lerp(anchor+V((-.055,.025,.107)),grip)
 chain(n,a,b,c,d,p,goal,V((-.79,.32,-.33)),rz(wy*.40)@rx(wp*.44)@(d-c))
 for k,s in [('L',-1),('R',1)]:
  fixed('Digits.'+k,rx(-.55*(.16+grip*.89)))
  fixed('Haori.'+k,rx(-cloth*.31)@ry(s*.13+cloth*.16))
 # Offline stance lock uses real heel vertices, no collision changes.
 land=all(not key.startswith('air') for key in [name])
 if land:
  skin={n:pose[n]@inverted[n] for n in ['Foot.L','Foot.R','Glaive','Hand.L','Hand.R','Digits.L','Digits.R']}
  z=min((skin[next(iter(w))]@V(v)).z for v,w in zip(verts,weights) if next(iter(w)) in skin)
  if name not in ('Death01','Crouch_Exit') and z<-.08:
   # Shorten vertical attack arc only when the glaive would clip through dirt.
   pivot=pose['Glaive'].translation.copy()
   adjust=Matrix.Translation(pivot)@rx(-.16).to_matrix().to_4x4()@Matrix.Translation(-pivot)
   for n in ('Glaive','GlaiveTip','GlaiveHeel'):pose[n]=adjust@pose[n]
   skin['Glaive']=pose['Glaive']@inverted['Glaive'];z=min((skin[next(iter(w))]@V(v)).z for v,w in zip(verts,weights) if next(iter(w)) in skin)
  dz=max(-.09,min(.17,.011-z))
  for m in pose.values():m.translation.z+=dz
 return pose
rig.animation_data_create();fps=30;scene=bpy.context.scene;scene.render.fps=fps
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
scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);actor.select_set(True);weapon.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.wm.save_as_mainfile(filepath=str(D/'sakura.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(D/'sakura.glb'),export_format='GLB',use_selection=True,
 export_animations=True,export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
 export_optimize_animation_size=True,export_keep_originals=False,export_def_bones=False)
(D/'sakura-source.json').write_text(json.dumps({'asset':'Original Sakura • shrine duelist','version':2,'unit':'Blender meters','forwardBlender':'-Y','forwardBabylon':'+Z','bones':list(bones),'normalizationMesh':'SakuraBody','weaponMesh':'SakuraGlaive','trailSockets':['GlaiveHeel','GlaiveTip'],'clips':{k:v[0] for k,v in A.items()},'strideMeters':{k:v[0] for k,v in {'Walk_Fwd_Loop':(.76,),'Walk_Formal_Loop':(.59,),'Jog_Fwd_Loop':(1.015,),'Sprint_Loop':(1.20,)}.items()},'impact':{'Attack01':.48,'Attack02':.52,'Attack03':.58,'PetalSweep':.56,'PetalWard':.44},'provenance':'Original mesh, materials, skin and all actions; no external assets.'},indent=2))
