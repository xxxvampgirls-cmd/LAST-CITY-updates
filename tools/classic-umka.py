"""Original LAST CITY companion. blender -b -t 3 --python tools/classic-umka.py [-- render]"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector, Euler
from math import sin,cos,pi,sqrt

OUT=Path(__file__).resolve().parents[1]/'arena'/'classic'/'companions'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
arm=bpy.data.armatures.new('Umka skeleton')
rig=bpy.data.objects.new('Umka rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones={
'root':((0,0,0),None),'torso':((0,.1,.65),'root'),'head':((0,-.49,.98),'torso'),
'fl':((-.25,-.31,.51),'torso'),'fr':((.25,-.31,.51),'torso'),
'hl':((-.29,.49,.48),'torso'),'hr':((.29,.49,.48),'torso'),
'earl':((-.29,-.48,1.36),'head'),'earr':((.29,-.48,1.36),'head'),
'tail':((0,.67,.62),'torso'),'scarf':((.31,-.55,.77),'torso'),
'charm':((.04,-.73,.75),'scarf')}
for n,(p,parent) in bones.items():
 b=arm.edit_bones.new(n);b.head=p;b.tail=(p[0],p[1],p[2]+.16)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
mat=bpy.data.materials.new('Umka · snow fur and carved ice')
mat.use_nodes=True
ns=mat.node_tree.nodes; bs=ns.get('Principled BSDF')
col=ns.new('ShaderNodeVertexColor');col.layer_name='Paint'
mat.node_tree.links.new(col.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.59
palette={'snow':(.84,.89,.96),'frost':(.73,.85,.94),'ivory':(.93,.96,.99),
         'inside':(.62,.70,.81),'navy':(.037,.075,.15),'blue':(.092,.32,.65),
         'ice':(.35,.79,1),'iris':(.18,.44,.69),'nose':(.039,.064,.10),
         'shine':(.97,.99,1),'cheek':(.86,.66,.75),'paws':(.47,.58,.69)}
def linear(a):return a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4
def mesh_lod(lod,res):
 vs=[];fs=[];colors=[];groups=[]
 def ell(center,scale,key,bone,seg=18,rings=11,ang=(0,0,0),form=0):
  seg=max(6 if lod=='LOD1' else 7,int(seg*res));rings=max(4 if lod=='LOD1' else 5,int(rings*res));ori=Euler(ang).to_matrix()
  def pix(d):
   c=palette[key]
   lit=1+.12*d[2]+.04*(-d[1]); glow=.058*max(d[2],0) if key in ('black','charcoal','patch') else 0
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
 # Polar anatomy: low elongated barrel, shoulders larger than the rump,
 # a narrow tapered muzzle, broad snowshoe paws, and short cool-grey ears.
 ell((0,.13,.690),(.431,.625,.425),'snow','torso',26,15,form=-.16)
 ell((0,-.255,.720),(.435,.355,.395),'ivory','torso',23,14,form=.1)
 ell((0,-.54,1.095),(.421,.399,.395),'snow','head',30,19,form=.13)
 ell((0,-.842,.988),(.250,.303,.208),'ivory','head',24,15,ang=(.14,0,0),form=-.20)
 ell((0,-1.075,.939),(.143,.100,.082),'frost','head',15,9)
 ell((0,-1.155,1.019),(.094,.039,.056),'nose','head',18,11,form=-.21)
 ell((-.021,-1.190,1.040),(.026,.006,.010),'paws','head',11,7)
 for k,side in [('l',-1),('r',1)]:
  ell((side*.289,-.47,1.384),(.129,.107,.132),'snow','ear'+k,17,11,(0,side*.17,0))
  ell((side*.304,-.552,1.395),(.076,.030,.080),'inside','ear'+k,14,9,(0,side*.17,0))
  ell((side*.194,-.866,1.137),(.088,.033,.084),'frost','head',17,11,(0,0,side*.29))
  ell((side*.182,-.890,1.145),(.070,.029,.074),'navy','head',19,12,(0,0,side*.20))
  ell((side*.177,-.913,1.134),(.045,.013,.047),'iris','head',15,9)
  ell((side*.172,-.922,1.136),(.026,.008,.037),'navy','head',13,8)
  ell((side*.160,-.932,1.163),(.019,.005,.020),'shine','head',11,8)
  ell((side*.208,-.913,1.114),(.008,.006,.010),'shine','head',9,7)
  ell((side*.302,-.855,1.020),(.048,.011,.022),'cheek','head',14,8,(0,0,side*.45))
  # Short forearms; large, rounded feet with three ice-grey toes.
  for leg,x,y,z in [('f',.271,-.366,.275),('h',.306,.454,.235)]:
   joint=leg+k
   ell((side*x,y,z+.112),(.164,.198,.255),'snow',joint,18,11,(-.11,side*.10,0),.10)
   ell((side*(x+.023),y-.06,.116),(.185,.225,.120),'ivory',joint,19,11,form=.25)
   for j in (-1,0,1):
    ell((side*(x+.027)+j*.069,y-.255,.084),(.027,.017,.015),'paws',joint,10,7)
  ribbon([(0,-1.164,.985),(side*.035,-1.162,.957),(side*.067,-1.160,.952),(side*.101,-1.137,.966)],.009,'nose','head')
 ell((0,.702,.619),(.093,.100,.091),'snow','tail',15,8)
 # Frost-blue cowl with overlapping cloth panels; geometry detail, not a decal.
 for j in range(18):
  t=2*pi*j/18
  ell((.353*sin(t),-.430+.270*cos(t),.815+.065*cos(t)),(.086,.133,.091),'blue','torso',12,8,(0,0,-t))
 for j in range(9):
  t=-.82+j*.205
  ell((.366*sin(t),-.442-.279*cos(t),.765-.047*cos(t)),(.061,.042,.036),'ice','torso',10,7)
 ell((.309,-.670,.761),(.116,.079,.102),'ice','scarf',16,10)
 ell((.379,-.593,.633),(.095,.044,.178),'blue','scarf',18,10,(.32,-.57,-.63))
 ell((.393,-.547,.610),(.077,.040,.149),'blue','scarf',16,9,(.34,-.66,-.82))
 # Six-branched raised snowflake on the front medallion.
 ell((.041,-.768,.709),( .129,.032,.129),'navy','charm',19,12)
 cp=Vector((.041,-.803,.709))
 for j in range(6):
  t=j*pi/3; v=Vector((cos(t),0,sin(t)))
  ribbon([cp,cp+.091*v],.014,'ice','charm')
  for side in (-1,1):
   a=t+side*pi/4; w=Vector((cos(a),0,sin(a)))
   ribbon([cp+v*.058,cp+v*.058-w*.026],.007,'shine','charm')
 mesh=bpy.data.meshes.new('polar_'+lod);mesh.from_pydata(vs,[],fs);mesh.update()
 obj=bpy.data.objects.new('polar_'+lod,mesh);scene.collection.objects.link(obj);obj.parent=rig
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
  run=name=='run';amp=.53 if run else .32
  for k,phase in [('hl',0),('fl',.22),('hr',.50),('fr',.72)]:
   d=(u+phase)%1
   x=amp*(1-2*d/.58) if d<.58 else -amp*cos((d-.58)*pi/.42)
   r(k,x,.016*sin(t),.022*sin(t))
   if d>=.58:l(k,0,0,(.102 if run else .067)*sin(pi*(d-.58)/.42))
  l('root',0,0,.036*s*s if run else .015*s*s)
  r('torso',-.035*c,.049*s,.021*s);r('head',.025*c,-.040*s,.045*s)
  r('scarf',.11*s,.19*c);r('tail',.12*c,0,.07*s)
 elif name in ('idle','idle_alt'):
  r('torso',.023*s,.013*s);l('root',0,0,.007*(1+s))
  r('head',.025*c,-.039*s,.23*s if name=='idle_alt' else .023*s)
  r('earl',.097*sin(t*2)*pulse,0,0);r('earr',-.049*cos(t*2)*pulse,0,0)
 elif name in ('sniff','shy'):
  p=min(1,pulse*2)
  if name=='sniff':
   r('head',-.24*p+.062*sin(t*4)*p,.061*s,.105*s)
   l('head',0,-.08*p,-.046*p);r('torso',.076*p);r('fl',.11*p);r('fr',-.13*p)
  else:
   # A hesitant hello: ears dip, gaze peeks sideways, then a short toe lift.
   q=sin(pi*max(0,min(1,(u-.20)/.60)))
   l('root',0,.063*p,-.043*p);r('torso',-.11*p,.083*p,0)
   r('head',-.14*p+.12*q,-.17*q,.36*q);r('earl',-.28*p);r('earr',-.19*p)
   r('fr',-.26*q,0,.23*q);l('fr',0,0,.078*q)
  r('scarf',.10*s,.06*c);r('charm',.12*c,.07*s)
 elif name in ('sit','sleep'):
  p=min(1,pulse*2.4)
  l('root',0,0,(-.224 if name=='sleep' else -.105)*p)
  r('torso',(-.19 if name=='sit' else .12)*p,.12*s*p)
  r('head',(.27 if name=='sleep' else .13)*p,.16*p,.15*s*p)
  for k in ('fl','fr'):r(k,-.29*p,.28*p*(-1 if k=='fr' else 1))
  for k in ('hl','hr'):r(k,.35*p,.24*p*(-1 if k=='hr' else 1))
 elif name in ('jump','attack'):
  l('root',0,0,(.23 if name=='jump' else .082)*max(0,sin(pi*(u-.15)/.85)) if u>.15 else -.060*sin(pi*u/.15))
  r('torso',.20*sin(t));r('head',-.19*sin(t))
  for k in ('fl','fr'):r(k,-.45*pulse)
  for k in ('hl','hr'):r(k,.32*pulse)
  if name=='attack':r('fl',-.61*pulse,-.24*pulse,.29*pulse)
 else:
  r('head',.10+.050*s,-.073*s,.098*s);r('torso',.082+.019*c,.018*s);r('fl',.085);r('fr',-.10)
 return R,L
lengths={'idle':90,'idle_alt':75,'walk':34,'run':24,'sit':76,'sniff':73,'shy':45,'sleep':92,'jump':28,'attack':29,'assist':62}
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'polar.glb'),export_format='GLB',use_selection=True,
  export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,
  export_skins=True,export_yup=True,export_apply=False)
if '--' not in sys.argv:sys.exit(0)
for t in rig.animation_data.nla_tracks:t.mute=True
rig.animation_data.action=bpy.data.actions.get('shy');scene.frame_set(19)
low.hide_render=True
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,(0,0,.85))
lamp('Apricot key',(2,-4,5),420,4,(1,.84,.70))
lamp('Mint fill',(-3,-2,2.3),230,3,(.71,.88,1))
lamp('Warm rim',(2.3,3,3.9),560,2.6,(1,.69,.51))
d=bpy.data.cameras.new('Portrait');camera=bpy.data.objects.new('Portrait',d);scene.collection.objects.link(camera)
camera.location=(2.13,-5.6,2.48);point(camera,(.02,-.12,.84));d.type='ORTHO';d.ortho_scale=2.58;scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=176;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.60
scene.render.film_transparent=True;scene.render.resolution_x=448;scene.render.resolution_y=374;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(OUT/'polar-render.png');bpy.ops.render.render(write_still=True)
