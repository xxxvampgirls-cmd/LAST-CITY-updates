"""Original LAST CITY companion. blender -b -t 3 --python tools/classic-ponchik.py [-- render]"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector, Euler
from math import sin,cos,pi,sqrt

OUT=Path(__file__).resolve().parents[1]/'arena'/'classic'/'companions'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
arm=bpy.data.armatures.new('Ponchik skeleton')
rig=bpy.data.objects.new('Ponchik rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones={
'root':((0,0,0),None),'torso':((0,.1,.65),'root'),'head':((0,-.42,1.04),'torso'),
'fl':((-.25,-.31,.51),'torso'),'fr':((.25,-.31,.51),'torso'),
'hl':((-.29,.49,.48),'torso'),'hr':((.29,.49,.48),'torso'),
'earl':((-.36,-.52,1.42),'head'),'earr':((.36,-.52,1.42),'head'),
'tail':((0,.67,.62),'torso'),'scarf':((.31,-.55,.77),'torso'),
'bamboo':((.26,-.55,.23),'fr')}
for n,(p,parent) in bones.items():
 b=arm.edit_bones.new(n);b.head=p;b.tail=(p[0],p[1],p[2]+.16)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
mat=bpy.data.materials.new('Ponchik · painted porcelain fur and bamboo')
mat.use_nodes=True
ns=mat.node_tree.nodes; bs=ns.get('Principled BSDF')
col=ns.new('ShaderNodeVertexColor');col.layer_name='Paint'
mat.node_tree.links.new(col.outputs['Color'],bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value=.59
palette={'cream':(.92,.84,.69),'black':(.064,.083,.116),'charcoal':(.096,.118,.15),'patch':(.042,.057,.085),
         'inner':(.36,.19,.25),'ivory':(1,.93,.81),'rose':(.80,.31,.34),'nose':(.027,.037,.052),
         'iris':(.40,.18,.072),'amber':(.78,.46,.13),'eye':(.012,.018,.028),'shine':(1,.97,.88),
         'jade':(.065,.36,.23),'mint':(.24,.67,.32),'leaf':(.15,.50,.08),'sprout':(.43,.68,.12),
         'bamboo':(.48,.67,.21),'knot':(.77,.57,.25),'pad':(.23,.16,.20)}
def linear(a):return a/12.92 if a<=.04045 else ((a+.055)/1.055)**2.4
def mesh_lod(lod,res):
 vs=[];fs=[];colors=[];groups=[]
 def ell(center,scale,key,bone,seg=18,rings=11,ang=(0,0,0),form=0):
  seg=max(7,int(seg*res));rings=max(5,int(rings*res));ori=Euler(ang).to_matrix()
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
 def leaf(pt,axis,r,key,bone):
  v=Vector(axis);ort=Vector((v.y,-v.x,.12)).normalized()*r
  p=Vector(pt);t=p+v
  a=len(vs);mid=p+.48*v;ridge=mid+Vector((0,0,r*.39))
  for q in (p,mid+ort,ridge,mid-ort,t):
   vs.append(tuple(q));colors.append(tuple(linear(h) for h in palette[key])+(1,));groups.append(bone)
  for f in ((0,1,2),(0,2,3),(1,4,2),(2,4,3)):
   fs.append(tuple(a+i for i in f));fs.append(tuple(a+i for i in reversed(f)))
 def eye_patch(side):
  # Paint-like eye marking follows the actual sculpted head, instead of
  # intersecting it with a floating black volume.
  start=len(vs);segments=24 if lod=='LOD0' else 16
  def vertex(t,d):
   x=side*.227+.155*d*cos(t)+side*.067*d*sin(t)
   z=1.143+.174*d*sin(t)
   nz=(z-1.115)/.455
   expand=1+.22*(.3-nz*nz-.28*nz)
   y=-.53-.437*expand*sqrt(max(.01,1-nz*nz-(x/(.537*expand))**2))-.012
   vs.append((x,y,z));shade=1+.12*(z-1.11)
   colors.append(tuple(linear(c*shade) for c in palette['patch'])+(1,));groups.append('head')
  vertex(0,0)
  for d in (.46,1):
   for j in range(segments):vertex(2*pi*j/segments,d)
  for j in range(segments):
   k=(j+1)%segments;a=start+1
   fs.append((start,a+j,a+k))
   fs.append((a+j,a+segments+j,a+segments+k,a+k))
 def ribbon(points,r,key,bone):
  for j in range(len(points)-1):
   a,b=Vector(points[j]),Vector(points[j+1]); d=b-a;ang=d.to_track_quat('Z','Y').to_euler()
   ell((a+b)/2,(r,r,d.length*.55+r*.35),key,bone,9,6,ang)
 ell((0,.17,.68),(.44,.60,.43),'cream','torso',25,15,form=.16)
 ell((0,-.207,.72),(.451,.30,.322),'black','torso',18,11,form=.12)
 ell((0,-.53,1.115),(.537,.437,.455),'cream','head',31,20,form=.22)
 ell((0,-.793,1.02),(.305,.207,.177),'ivory','head',23,12,form=.12)
 for k,s in [('l',-1),('r',1)]:
  ell((s*.383,-.485,1.441),(.199,.145,.208),'black','ear'+k,19,12,(-.17,s*.19,0))
  ell((s*.415,-.601,1.463),(.122,.038,.118),'inner','ear'+k,16,9,(-.11,s*.20,0))
  eye_patch(s)
  ell((s*.208,-.927,1.165),(.099,.042,.106),'eye','head',19,13,(0,0,s*.19))
  ell((s*.205,-.959,1.148),(.066,.022,.073),'iris','head',17,10)
  ell((s*.203,-.974,1.158),(.044,.015,.053),'eye','head',15,9)
  ell((s*.183,-.986,1.186),(.026,.009,.028),'shine','head',12,8)
  ell((s*.228,-.981,1.132),(.010,.007,.011),'shine','head',9,6)
  ell((s*.334,-.879,1.023),(.069,.020,.037),'rose','head',14,8,(0,-s*.18,s*.44))
  for limb,y,x,z in [('f',-.321,.28,.275),('h',.48,.32,.261)]:
   bone=limb+k
   ell((s*x,y,z+.097),(.159,.185,.250),'black',bone,19,11,(-.06,s*.10,0))
   ell((s*(x+.026),y-.050,.101),(.174,.206,.113),'charcoal',bone,19,10,form=.16)
   for j in (-1,0,1):
    ell((s*(x+.026)+j*.052,y-.229,.079),(.030,.014,.025),'pad',bone,10,7)
 ell((0,-.988,1.045),(.102,.047,.061),'nose','head',19,11,form=-.17)
 ell((-.023,-1.028,1.066),(.038,.008,.012),'charcoal','head',10,7)
 for s in(-1,1):ribbon([(0,-1.006,1.004),(s*.050,-.997,.969),(s*.092,-.991,.968),(s*.116,-.990,.985)],.013,'nose','head')
 ell((0,.716,.634),(.096,.153,.106),'cream','tail',17,10)
 # Curved scarf collar, knot and two edged tails. Integrated into the torso rig.
 for j in range(17):
  t=2*pi*j/17
  ell((.365*sin(t),-.430+.29*cos(t),.821+.057*cos(t)),(.087,.14,.078),'jade','torso',11,7,(0,0,-t))
 ell((.266,-.697,.785),(.134,.084,.108),'mint','scarf',18,10,(0,-.18,.42))
 ell((.382,-.615,.672),(.085,.035,.171),'jade','scarf',16,9,(.32,-.50,-.64))
 ell((.419,-.544,.705),(.062,.031,.132),'mint','scarf',15,9,(.31,-.64,-.9))
 leaf((-.029,-.741,.749),(.21,-.026,.139),.061,'mint','torso')
 leaf((-.013,-.744,.758),(-.191,-.023,.139),.057,'leaf','torso')
 ell((-.021,-.756,.750),(.024,.013,.024),'knot','torso',13,8)
 # Thin bamboo twig and leaves travel with the front paw when he nibbles.
 p=Vector((.311,-.545,.165));d=Vector((.266,-.130,.171))
 ell(p+d/2,(.026,.026,d.length/2),'bamboo','bamboo',12,9,d.to_track_quat('Z','Y').to_euler())
 leaf(p+.66*d,(.116,-.078,.083),.045,'leaf','bamboo')
 leaf(p+.82*d,(.114,.063,.091),.046,'mint','bamboo')
 leaf(p+d,(.088,-.118,.057),.036,'sprout','bamboo')
 mesh=bpy.data.meshes.new('panda_'+lod);mesh.from_pydata(vs,[],fs);mesh.update()
 obj=bpy.data.objects.new('panda_'+lod,mesh);scene.collection.objects.link(obj);obj.parent=rig
 obj.data.materials.append(mat);color=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
 mesh.color_attributes.active_color=color
 for i,c in enumerate(colors):color.data[i].color=c
 for n in bones:
  v=obj.vertex_groups.new(name=n);inds=[i for i,b in enumerate(groups) if b==n]
  if inds:v.add(inds,1,'REPLACE')
 mod=obj.modifiers.new('Skin','ARMATURE');mod.object=rig
 for f in mesh.polygons:f.use_smooth=True
 return obj
high=mesh_lod('LOD0',.90);low=mesh_lod('LOD1',.49)
rig.animation_data_create()
for bone in rig.pose.bones:bone.rotation_mode='XYZ'
def motion(name,u):
 t=u*2*pi;s=sin(t);c=cos(t);pulse=sin(pi*u)
 R={};L={}
 def r(k,x=0,y=0,z=0):R[k]=(x,y,z)
 def l(k,x=0,y=0,z=0):L[k]=(x,y,z)
 if name in ('walk','run'):
  run=name=='run'; amp=.59 if run else .37
  for k,off in [('fl',0),('hr',.50),('fr',.50),('hl',0)]:
   # Amble with longer stance than swing. Separate lift keeps toe plants low.
   d=(u+off)%1
   a=amp*(1-4*d) if d<.5 else -amp*cos((d-.5)*2*pi)
   r(k,a,0,.035*sin(t))
   if d>=.50:l(k,0,0,(.114 if run else .076)*sin(pi*(d-.50)*2))
  l('root',0,0,.043*s*s if run else .020*s*s)
  r('torso',.06*c,.071*s,.05*s);r('head',-.054*c,-.076*s,-.045*s);r('scarf',.17*s,.21*c);r('tail',.15*c,0,.18*s)
 elif name in ('idle','idle_alt'):
  r('torso',.023*s,.033*s);r('head',.033*c,.02*s,.19*s if name=='idle_alt' else .036*s)
  l('root',0,0,.010*(1+s));r('earl',.095*sin(t*2),.033*c);r('earr',.06*cos(t*2),-.035*s);r('tail',.08*c)
 elif name in ('sit','eat','wave','sleep'):
  if name=='sleep':
   l('root',0,0,-.25*pulse);r('head',.22*pulse,-.26*pulse,-.16*pulse)
   for k,e in [('fl',1),('fr',-1),('hl',1),('hr',-1)]:r(k,-.40*pulse,e*.55*pulse)
   r('torso',.10*pulse,.18*pulse)
  else:
   p=min(1.,pulse*3);l('root',0,0,-.092*p);r('torso',-.27*p,.025*s);r('head',.19*p+.039*s,.052*s,.069*s)
   r('hl',.52*p,.18*p);r('hr',.52*p,-.18*p);r('fl',-.26*p)
   r('fr',-.26*p if name=='sit' else -1.25*p+.10*sin(t*3)*p,.34*p,.33*p)
   if name=='eat':r('head',.29*p+.070*sin(t*5),.010*s,.06*p);r('bamboo',.20*sin(t*4),.05*s,0)
   if name=='wave':r('fr',-1.57*p,.39*p+.24*sin(t*4)*p,.21*p);r('head',.17*p,-.13*p,.11*s)
   r('scarf',.15*s)
 elif name in ('jump','attack'):
  l('root',0,0,(.28 if name=='jump' else .14)*max(0,sin(pi*(u-.10)/.9)) if u>.10 else -.09*sin(u*10*pi))
  r('torso',.25*sin(t));r('head',-.22*sin(t))
  for k in ('fl','fr'):r(k,-.56*pulse)
  for k in ('hl','hr'):r(k,.44*pulse)
  if name=='attack':r('fr',-.94*pulse,.23*pulse,-.31*pulse)
 else: # attentive combat idle, staggered forward paws and a raised head
  r('head',.16+.08*s,0,.16*s);r('torso',.091+.021*c,.025*s);r('fl',.14);r('fr',-.10);r('earl',-.16+.05*s);r('earr',-.16)
 return R,L
lengths={'idle':72,'idle_alt':66,'walk':29,'run':23,'sit':72,'eat':80,'wave':62,'sleep':92,'jump':29,'attack':27,'assist':56}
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'panda.glb'),export_format='GLB',use_selection=True,
  export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,
  export_skins=True,export_yup=True,export_apply=False)
if '--' not in sys.argv:sys.exit(0)
for t in rig.animation_data.nla_tracks:t.mute=True
rig.animation_data.action=bpy.data.actions.get('eat');scene.frame_set(35)
low.hide_render=True
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,(0,0,.85))
lamp('Apricot key',(2,-4,5),420,4,(1,.84,.70))
lamp('Mint fill',(-3,-2,2.3),230,3,(.71,.88,1))
lamp('Warm rim',(2.3,3,3.9),560,2.6,(1,.69,.51))
d=bpy.data.cameras.new('Portrait');camera=bpy.data.objects.new('Portrait',d);scene.collection.objects.link(camera)
camera.location=(2.13,-5.6,2.48);point(camera,(.02,-.12,.84));d.type='ORTHO';d.ortho_scale=2.47;scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=62;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.60
scene.render.film_transparent=True;scene.render.resolution_x=448;scene.render.resolution_y=374;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(OUT/'panda-render.png');bpy.ops.render.render(write_still=True)
