"""Original LAST CITY companion. blender -b -t 3 --python tools/classic-smile.py [-- render]"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector, Euler
from math import sin,cos,pi,sqrt

OUT=Path(__file__).resolve().parents[1]/'arena'/'classic'/'companions'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
arm=bpy.data.armatures.new('Ulybashka skeleton')
rig=bpy.data.objects.new('Ulybashka rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones={
'root':((0,0,0),None),'torso':((0,.04,.66),'root'),'head':((0,-.19,1.17),'torso'),
'fl':((-.26,-.14,1.00),'torso'),'fr':((.26,-.14,1.00),'torso'),
'hl':((-.23,.20,.40),'torso'),'hr':((.23,.20,.40),'torso'),
'earl':((-.27,-.17,1.55),'head'),'earr':((.27,-.17,1.55),'head'),
'tail':((0,.40,.40),'torso'),'stem':((.04,-.39,.78),'fr'),
'bloom':((.025,-.46,1.018),'stem')}
for n,(p,parent) in bones.items():
 b=arm.edit_bones.new(n);b.head=p;b.tail=(p[0],p[1],p[2]+.16)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
mat=bpy.data.materials.new('Ulybashka · honey fur and sakura bloom')
mat.use_nodes=True
ns=mat.node_tree.nodes; bs=ns.get('Principled BSDF')
col=ns.new('ShaderNodeVertexColor');col.layer_name='Paint'
mat.node_tree.links.new(col.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.59
palette={'honey':(.80,.48,.244),'caramel':(.65,.335,.142),'warm':(.91,.605,.334),
         'cream':(.97,.756,.493),'inner':(.77,.384,.34),'bark':(.37,.205,.17),
         'nose':(.195,.10,.097),'ink':(.202,.082,.113),'shine':(.97,.877,.763),
         'tongue':(.92,.315,.42),'rose':(.91,.365,.37),'petal':(.958,.405,.59),
         'petallight':(1,.662,.785),'pollen':(.98,.746,.26),'leaf':(.28,.56,.188),
         'stem':(.218,.414,.156),'tuft':(.859,.53,.29)}
def linear(a):return a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4
def mesh_lod(lod,res):
 vs=[];fs=[];colors=[];groups=[]
 def ell(center,scale,key,bone,seg=18,rings=11,ang=(0,0,0),form=0):
  seg=max(6 if lod=='LOD1' else 7,int(seg*res));rings=max(4 if lod=='LOD1' else 5,int(rings*res));ori=Euler(ang).to_matrix()
  def pix(d):
   c=palette[key]
   lit=1+.12*d[2]+.04*(-d[1]); glow=.017*max(d[2],0) if key in ('honey','cream','warm') else 0
   return tuple(linear(min(1,max(0,x*lit+glow))) for x in c)+(1,)
  def vert(d):
   x,y,z=d
   shift=(1+form*(.3-z*z-.28*z))
   pt=ori@Vector((x*scale[0]*shift,y*scale[1]*shift,z*scale[2]))
   vs.append(tuple(Vector(center)+pt));colors.append(pix(d));groups.append(bone)
  i0=len(vs);vert((0,0,1))
  for j in range(1,rings):
   a=pi*j/rings
   for i in range(seg):
    t=2*pi*i/seg
    vert((sin(a)*cos(t),sin(a)*sin(t),cos(a)))
  end=len(vs);vert((0,0,-1))
  for i in range(seg):
   k=(i+1)%seg
   fs.append((i0,i0+1+i,i0+1+k))
   for j in range(rings-2):
    a=i0+1+j*seg;fs.append((a+i,a+seg+i,a+seg+k,a+k))
   a=end-seg;fs.append((end,a+k,a+i))
 def ribbon(points,r,key,bone):
  for j in range(len(points)-1):
   a,b=Vector(points[j]),Vector(points[j+1]); d=b-a;ang=d.to_track_quat('Z','Y').to_euler()
   ell((a+b)/2,(r,r,d.length*.55+r*.35),key,bone,9,6,ang)
 # Tall pear-shaped forest sprite with heavy hind paws, tiny forepaws,
 # oversize round ears, swept cheek fur and a pink blossom held at the chest.
 ell((0,.11,.65),(.418,.321,.491),'honey','torso',27,17,form=.35)
 ell((0,-.144,.67),(.275,.116,.324),'cream','torso',25,15,form=.24)
 ell((0,-.248,1.325),(.455,.361,.356),'warm','head',33,20,form=.19)
 ell((0,-.479,1.243),(.318,.198,.180),'cream','head',25,16,form=-.08)
 for k,h in [('l',-1),('r',1)]:
  ell((h*.315,-.106,1.588),(.159,.101,.183),'honey','ear'+k,21,12,(0,h*.26,0))
  ell((h*.329,-.186,1.615),(.114,.040,.130),'inner','ear'+k,16,10,(0,h*.26,0))
  ell((h*.219,-.523,1.286),(.164,.124,.107),'cream','head',21,13,(0,-h*.24,h*.22))
  ell((h*.240,-.592,1.292),(.068,.022,.032),'rose','head',17,9,(0,-h*.31,h*.40))
  # Smiling eyelids, tapered toward the tips, stay close to the face.
  pts=[(h*x,y,z) for x,y,z in [( .080,-.581,1.402),(.123,-.595,1.434),(.174,-.595,1.444),(.219,-.576,1.429),(.256,-.548,1.401)]]
  ribbon(pts,.009,'bark','head')
  ell((h*.177,-.546,1.524),(.060,.014,.016),'caramel','head',15,8,(0,h*.27,h*.18))
  # Forepaws lean around the flower; hind thighs and feet remain much heavier.
  ell((h*.274,-.217,.910),(.099,.120,.151),'honey','f'+k,19,11,(-.49,h*.26,0))
  ell((h*.140,-.384,.800),(.103,.085,.086),'bark','f'+k,18,11,form=.15)
  ell((h*.273,.168,.368),(.207,.251,.251),'honey','h'+k,22,12,(0,h*.12,0),.17)
  ell((h*.218,-.043,.133),(.159,.235,.139),'caramel','h'+k,22,12,form=.28)
  for i in (-1,0,1):
   ell((h*.217+i*.062,-.250,.077),(.028,.026,.024),'bark','h'+k,10,7)
  # Two independent tapered cheek locks follow the head, not the torso.
  ell((h*.365,-.296,1.282),(.112,.159,.076),'tuft','head',17,10,(0,0,h*.24),-.25)
  ell((h*.354,-.309,1.216),(.105,.144,.061),'warm','head',16,9,(0,-h*.24,h*.43),-.18)
 ell((0,-.650,1.325),(.065,.033,.042),'nose','head',19,11,form=-.21)
 ell((-.019,-.678,1.337),(.022,.006,.011),'shine','head',12,8)
 # Happy open mouth: asymmetric curve, pink tongue, no cut-through on muzzle.
 mouth=[(-.113,1.247),(-.071,1.254),(0,1.238),(.071,1.255),(.114,1.266),(.088,1.205),(.050,1.175),(0,1.161),(-.059,1.178),(-.099,1.207)]
 center=len(vs);vs.append((0,-.684,1.214));colors.append(tuple(linear(c) for c in palette['ink'])+(1,));groups.append('head')
 for x,z in mouth:
  y=-.479-.198*sqrt(max(.15,1-(x/.318)**2-((z-1.243)/.180)**2))-.020
  vs.append((x,y,z));colors.append(tuple(linear(c) for c in palette['ink'])+(1,));groups.append('head')
 for i in range(len(mouth)):
  fs.append((center,center+1+i,center+1+((i+1)%len(mouth))))
  fs.append((center,center+1+((i+1)%len(mouth)),center+1+i))
 ell((.006,-.684,1.185),(.050,.014,.021),'tongue','head',15,8)
 ell((0,.439,.390),(.128,.140,.133),'caramel','tail',18,10,form=.18)
 # Curved real blossom stem with two attached leaves and layered five petals.
 ribbon([(.118,-.424,.747),(.060,-.457,.856),(.034,-.468,1.039)],.013,'stem','stem')
 ell((-.046,-.445,.833),(.090,.020,.040),'leaf','stem',16,10,(0,.49,-.25))
 ell((.097,-.440,.925),(.090,.019,.042),'leaf','stem',16,10,(0,-.46,.29))
 for j in range(5):
  t=j*2*pi/5;cx=.032+.075*sin(t);cz=1.044+.073*cos(t)
  ell((cx,-.482,cz),(.045,.025,.072),'petal','bloom',17,10,(0,t,0),.22)
  ell((.033+.085*sin(t),-.499,1.042+.082*cos(t)),(.026,.010,.040),'petallight','bloom',11,8,(0,t,0),.20)
 ell((.033,-.516,1.043),(.032,.016,.031),'pollen','bloom',15,9)
 for i,bone in enumerate(groups):
  if bone in ('stem','bloom'):
   x,y,z=vs[i];show=max(0,min(1,(z-.78)/.19));vs[i]=(x,y-.075*show,z-.021*show)
 mesh=bpy.data.meshes.new('smile_'+lod);mesh.from_pydata(vs,[],fs);mesh.update()
 obj=bpy.data.objects.new('smile_'+lod,mesh);scene.collection.objects.link(obj);obj.parent=rig
 obj.data.materials.append(mat);color=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
 mesh.color_attributes.active_color=color
 for i,c in enumerate(colors):color.data[i].color=c
 for n in bones:
  v=obj.vertex_groups.new(name=n);inds=[i for i,b in enumerate(groups) if b==n]
  if inds:v.add(inds,1,'REPLACE')
 mod=obj.modifiers.new('Skin','ARMATURE');mod.object=rig
 for f in mesh.polygons:f.use_smooth=True
 return obj
high=mesh_lod('LOD0',.90);low=mesh_lod('LOD1',.425)
rig.animation_data_create()
for bone in rig.pose.bones:bone.rotation_mode='XYZ'
def motion(name,u):
 t=u*2*pi;s=sin(t);c=cos(t);pulse=sin(pi*u);R={};L={}
 def r(k,x=0,y=0,z=0):R[k]=(x,y,z)
 def l(k,x=0,y=0,z=0):L[k]=(x,y,z)
 if name in ('walk','run'):
  run=name=='run'
  if run:
   p=max(0,sin(t));l('root',0,0,.137*p)
   r('hl',-.32*s,.08*c);r('hr',-.32*s,-.08*c)
   r('torso',.19-.17*c,.072*s,.051*s)
  else:
   for k,d in [('hl',u%1),('hr',(u+.5)%1)]:
    r(k,.28*cos(2*pi*d),.042*s)
    l(k,0,0,.092*max(0,sin(2*pi*d)))
   l('root',0,0,.024*s*s);r('torso',.035*c,.076*s,.068*s)
  r('fl',-.16*s);r('fr',.06*s);r('head',-.075*c,-.12*s,.11*s)
  r('earl',.15*c);r('earr',.15*sin(t+.42));r('stem',-.09*c);r('tail',.17*s)
 elif name in ('idle','idle_alt'):
  l('root',0,0,.008*(1+s));r('torso',.025*s,.029*c,.03*s)
  r('head',.022*c,-.07*s,.21*s if name=='idle_alt' else .058*s)
  r('earl',.13*sin(t*2)*pulse);r('earr',-.10*cos(t*2)*pulse);r('bloom',.09*sin(t*2))
 elif name in ('blossom','offer'):
  p=min(1,pulse*2.7)
  if name=='blossom':
   # Bring the bloom toward the nose, pause, then tiny repeated sniffs.
   r('fr',-.39*p,.07*p,.18*p);r('fl',-.19*p,0,-.13*p)
   r('head',.14*p+.078*sin(t*4)*p,.106*s,.024*s)
   r('stem',.08*c);r('bloom',.18*sin(t*3))
  else:
   # Keep the hind paws planted; spread the left arm and offer the flower.
   r('torso',.19*p,.13*p,0)
   r('fr',-.43*p,.21*p,.29*p);r('fl',-.68*p,-.37*p,-.39*p)
   r('head',-.13*p,-.14*p,.23*p);r('stem',-.16*p,0,.1*s)
   l('root',0,0,.043*sin(3*pi*u)**2*p);r('earl',.18*s);r('earr',-.18*s)
 elif name in ('sit','sleep'):
  p=min(1,pulse*2.4)
  l('root',0,0,(-.142 if name=='sleep' else -.071)*p)
  r('torso',(.44 if name=='sleep' else -.16)*p,.17*s*p)
  r('head',(-.34 if name=='sleep' else .061)*p,.22*p,.13*s*p)
  r('hl',.31*p,.20*p);r('hr',.30*p,-.19*p)
  r('fl',-.13*p);r('fr',-.15*p)
 elif name in ('jump','attack'):
  l('root',0,0,(.23 if name=='jump' else .088)*max(0,sin(pi*(u-.15)/.85)) if u>.15 else -.055*sin(pi*u/.15))
  r('torso',.21*sin(t));r('head',-.17*sin(t));r('hl',-.49*pulse);r('hr',-.49*pulse)
  r('fl',-.83*pulse if name=='attack' else -.39*pulse,-.22*pulse,-.29*pulse)
  r('fr',-.25*pulse)
 else:
  r('head',.08+.063*s,-.07*s,.097*s);r('torso',.074+.019*c,.061*s);r('fl',-.15)
 return R,L
lengths={'idle':78,'idle_alt':72,'walk':33,'run':25,'sit':74,'blossom':77,'offer':53,'sleep':86,'jump':29,'attack':27,'assist':58}
for name,frames in lengths.items():
 action=bpy.data.actions.new(name);rig.animation_data.action=action
 for frame in sorted(set(range(1,frames,2))|{frames}):
  R,L=motion(name,(frame-1)/(frames-1))
  for b in rig.pose.bones:
   b.rotation_euler=R.get(b.name,(0,0,0));b.location=L.get(b.name,(0,0,0))
   b.keyframe_insert(data_path='rotation_euler',frame=frame,group=b.name)
   b.keyframe_insert(data_path='location',frame=frame,group=b.name)
 rig.animation_data.action=None
 track=rig.animation_data.nla_tracks.new();track.name=name
 track.strips.new(name,1,action);track.mute=True
for b in rig.pose.bones:b.rotation_euler=(0,0,0);b.location=(0,0,0)
for t in rig.animation_data.nla_tracks:t.mute=False
scene.frame_set(1)
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
for o in (rig,high,low):o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(OUT/'smile.glb'),export_format='GLB',use_selection=True,
  export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,
  export_skins=True,export_yup=True,export_apply=False)
if '--' not in sys.argv:sys.exit(0)
for t in rig.animation_data.nla_tracks:t.mute=True
rig.animation_data.action=bpy.data.actions.get('offer');scene.frame_set(13)
low.hide_render=True
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,(0,0,.85))
lamp('Apricot key',(2,-4,5),420,4,(1,.84,.70))
lamp('Mint fill',(-3,-2,2.3),230,3,(.71,.88,1))
lamp('Warm rim',(2.3,3,3.9),560,2.6,(1,.69,.51))
d=bpy.data.cameras.new('Portrait');camera=bpy.data.objects.new('Portrait',d);scene.collection.objects.link(camera)
camera.location=(1.70,-5.8,2.38);point(camera,(.01,-.22,.91));d.type='ORTHO';d.ortho_scale=2.60;scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=176;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.60
scene.render.film_transparent=True;scene.render.resolution_x=448;scene.render.resolution_y=374;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(OUT/'smile-render.png');bpy.ops.render.render(write_still=True)
