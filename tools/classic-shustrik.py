"""Original LAST CITY companion. blender -b -t 3 --python tools/classic-shustrik.py [-- render]"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector, Euler
from math import sin,cos,pi,sqrt

OUT=Path(__file__).resolve().parents[1]/'arena'/'classic'/'companions'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
arm=bpy.data.armatures.new('Shustrik skeleton')
rig=bpy.data.objects.new('Shustrik rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bones={
'root':((0,0,0),None),'torso':((0,.04,.58),'root'),'head':((0,-.12,1.23),'torso'),
'fl':((-.22,-.08,1.01),'torso'),'fr':((.22,-.08,1.01),'torso'),
'hl':((-.17,.12,.34),'torso'),'hr':((.17,.12,.34),'torso'),
'earl':((-.29,-.09,1.68),'head'),'earr':((.29,-.09,1.68),'head'),
'tail':((0,.23,.40),'torso'),'tailtip':((-.36,.64,.32),'tail'),
'visor':((0,-.47,1.76),'head')}
for n,(p,parent) in bones.items():
 b=arm.edit_bones.new(n);b.head=p;b.tail=(p[0],p[1],p[2]+.16)
 if parent:b.parent=arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
mat=bpy.data.materials.new('Shustrik · painted fur and brass goggles')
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
 palette.update({'fur':(.76,.46,.235),'back':(.59,.326,.151),'buff':(.93,.742,.47),
                 'mask':(.38,.212,.137),'dark':(.12,.069,.055),'iris':(.45,.22,.095),
                 'amber':(.69,.38,.12),'cream':(.976,.874,.717),'brass':(.86,.55,.24),
                 'glint':(.99,.82,.48),'leather':(.28,.15,.10),'lens':(.18,.30,.34),
                 'lensglint':(.62,.84,.80),'red':(.70,.26,.14)})
 def tube(points,radii,key,bone,seg=11):
  seg=max(6,int(seg*res));idx=len(vs)
  for j,(pt,rad) in enumerate(zip(points,radii)):
   v=Vector(pt); tangent=(Vector(points[min(len(points)-1,j+1)])-Vector(points[max(0,j-1)])).normalized()
   b=tangent.cross(Vector((0,0,1))).normalized()
   if b.length<.01:b=Vector((1,0,0))
   a=tangent.cross(b).normalized()
   for k in range(seg):
    t=k*2*pi/seg
    vs.append(tuple(v+rad*(a*cos(t)+b*sin(t))))
    colors.append(tuple(linear(min(1,c*(.88+.16*cos(t)))) for c in palette[key])+(1,))
    groups.append(bone if isinstance(bone,str) else bone[j])
  for j in range(len(points)-1):
   for k in range(seg):
    x=idx+j*seg+k;n=idx+j*seg+(k+1)%seg
    fs.append((x,n,n+seg,x+seg))
  fs.append(tuple(idx+k for k in reversed(range(seg))))
  fs.append(tuple(idx+(len(points)-1)*seg+k for k in range(seg)))
 def frame(x,y,z):
  base=len(vs)
  for key,rad,t,back in [('leather',.175,.036,.020),('brass',.166,.025,0),('glint',.162,.008,-.025)]:
   pts=[(x+.132*cos(i*2*pi/26),y+back,z+rad*sin(i*2*pi/26)) for i in range(27)]
   tube(pts,[t]*27,key,'visor',10)
  ell((x,y+.036,z),(.126,.042,.133),'lens','visor',24,14)
  ell((x-.042,y-.007,z+.059),(.018,.005,.060),'lensglint','visor',11,8,(0,-.57,0))
  ell((x+.018,y-.008,z+.069),(.012,.005,.028),'shine','visor',10,7,(0,-.57,0))
  ang=-.64
  for i in range(base,len(vs)):
   xx,yy,zz=vs[i];dy=yy-y;dz=zz-z
   vs[i]=(xx,y+.018+dy*cos(ang)-dz*sin(ang),z+.022+dy*sin(ang)+dz*cos(ang))
 # Narrow upright meerkat body, creamy bib, counterbalanced by a long tapered tail.
 ell((0,.050,.674),(.279,.252,.472),'fur','torso',28,17,form=.20)
 ell((0,-.136,.738),(.215,.124,.344),'buff','torso',26,17,form=-.22)
 ell((0,-.103,1.147),(.202,.192,.222),'fur','torso',26,14)
 ell((0,-.190,1.482),(.372,.322,.342),'fur','head',36,24,form=-.18)
 ell((0,-.376,1.331),(.267,.215,.172),'buff','head',32,18)
 for k,h in [('l',-1),('r',1)]:
  ell((h*.328,-.17,1.575),(.114,.081,.137),'back','ear'+k,17,11,(0,h*.27,0))
  ell((h*.350,-.232,1.591),(.071,.033,.092),'inner','ear'+k,16,9,(0,h*.27,0))
  # Giant offset eyes: layered natural cheek markings, lids, sclera, iris and wet sparkle.
  ell((h*.158,-.429,1.538),(.151,.112,.146),'mask','head',28,18,(0,-h*.30,h*.17))
  ell((h*.142,-.503,1.541),(.108,.055,.106),'cream','head',23,16,(0,-h*.30,h*.14))
  ell((h*.127,-.548,1.541),(.074,.024,.082),'iris','head',21,14,(0,-h*.16,0))
  ell((h*.121,-.567,1.551),(.050,.017,.062),'dark','head',19,12)
  ell((h*.127-.022,-.581,1.574),(.022,.006,.026),'shine','head',12,9)
  ell((h*.127+.022,-.581,1.524),(.008,.006,.010),'amber','head',11,8)
  ell((h*.192,-.455,1.359),(.112,.093,.077),'buff','head',22,14)
  ell((h*.244,-.348,1.302),(.105,.123,.068),'fur','head',17,11,(0,h*.24,h*.47))
  ell((h*.234,-.139,.934),(.080,.091,.204),'fur','f'+k,22,13,(-.47,h*.14,0))
  ell((h*.247,-.252,.744),(.087,.102,.087),'back','f'+k,19,12,form=.1)
  ell((h*.164,.117,.350),(.136,.165,.231),'fur','h'+k,23,13,(0,h*.17,0),.17)
  ell((h*.147,-.016,.099),(.132,.182,.100),'back','h'+k,22,12,form=.22)
  for i in (-1,0,1):
   ell((h*.147+i*.048,-.172,.060),(.028,.048,.038),'mask','h'+k,12,8)
  frame(h*.157,-.398,1.788+h*.018)
 ell((0,-.596,1.402),(.070,.038,.048),'dark','head',21,13,form=-.38)
 ell((-.018,-.629,1.421),(.020,.009,.009),'shine','head',12,8)
 ell((0,-.574,1.306),(.078,.047,.051),'ink','head',20,11)
 ell((.009,-.614,1.285),(.040,.013,.020),'tongue','head',15,9)
 ell((-.021,-.616,1.331),(.025,.009,.015),'cream','head',15,9)
 tube([(-.28,-.347,1.788),(-.340,-.169,1.761),(-.28,.010,1.757),(-.15,.102,1.756),(0,.132,1.756),(.15,.102,1.756),(.28,.010,1.77),(.340,-.169,1.792),(.28,-.347,1.806)],[.045]*9,'leather','head',11)
 tube([(-.048,-.413,1.774),(0,-.430,1.789),(.047,-.413,1.802)],[.026]*3,'brass','visor',11)
 ell((.330,-.193,1.786),(.023,.070,.039),'brass','head',15,9)
 tube([(0,.22,.406),(-.055,.34,.359),(-.16,.47,.304),(-.27,.58,.295),(-.36,.64,.32),(-.48,.69,.366),(-.61,.73,.436),(-.72,.78,.492),(-.79,.80,.53)], [.098,.101,.097,.091,.076,.065,.047,.029,.006], 'back', ['tail']*5+['tailtip']*4,21)
 # Bronze belt plate / tiny scarf knot silhouette, distinct from the other mammals.
 ell((0,-.274,1.051),(.218,.031,.041),'red','torso',22,10)
 ell((.151,-.290,1.014),(.077,.033,.063),'red','torso',16,9)
 ell((.214,-.251,.964),(.057,.030,.087),'red','torso',16,9,(0,.40,-.25))
 mesh=bpy.data.meshes.new('shustrik_'+lod);mesh.from_pydata(vs,[],fs);mesh.update()
 obj=bpy.data.objects.new('shustrik_'+lod,mesh);scene.collection.objects.link(obj);obj.parent=rig
 obj.data.materials.append(mat);color=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='POINT')
 mesh.color_attributes.active_color=color
 for i,c in enumerate(colors):color.data[i].color=c
 for n in bones:
  v=obj.vertex_groups.new(name=n);inds=[i for i,b in enumerate(groups) if b==n]
  if inds:v.add(inds,1,'REPLACE')
 for i,b in enumerate(groups):
  if b in ('tail','tailtip'):
   w=max(0,min(1,(-vs[i][0]-.26)/.22));w=w*w*(3-2*w)
   obj.vertex_groups['tail'].add([i],1-w,'REPLACE');obj.vertex_groups['tailtip'].add([i],w,'REPLACE')
 mod=obj.modifiers.new('Skin','ARMATURE');mod.object=rig
 for f in mesh.polygons:f.use_smooth=True
 return obj
high=mesh_lod('LOD0',.72);low=mesh_lod('LOD1',.37)
rig.animation_data_create()
for bone in rig.pose.bones:bone.rotation_mode='XYZ'
def motion(name,u):
 t=u*2*pi;s=sin(t);c=cos(t);pulse=sin(pi*u);R={};L={}
 def r(k,x=0,y=0,z=0):R[k]=(x,y,z)
 def l(k,x=0,y=0,z=0):L[k]=(x,y,z)
 if name in ('walk','run'):
  run=name=='run'
  if run:
   p=max(0,sin(2*t));l('root',0,0,.072*p)
   r('hl',-.51*s,.04*c);r('hr',.48*s,-.04*c)
   l('hl',0,0,.13*max(0,c));l('hr',0,0,.12*max(0,-c))
   r('torso',.26-.08*cos(2*t),.018*s,.075*s)
  else:
   for k,d in [('hl',u%1),('hr',(u+.5)%1)]:
    r(k,.28*cos(2*pi*d),.042*s)
    l(k,0,0,.092*max(0,sin(2*pi*d)))
   l('root',0,0,.024*s*s);r('torso',.035*c,.076*s,.068*s)
  r('fl',(.40 if run else -.16)*s);r('fr',(-.40 if run else .06)*s);r('head',-.075*c,-.12*s,.11*s)
  r('earl',.15*c);r('earr',.15*sin(t+.42));r('tail',.17*s);r('tailtip',-.24*c)
 elif name in ('idle','idle_alt'):
  l('root',0,0,.008*(1+s));r('torso',.025*s,.029*c,.03*s)
  r('head',.022*c,-.07*s,.21*s if name=='idle_alt' else .058*s)
  r('earl',.13*sin(t*2)*pulse);r('earr',-.10*cos(t*2)*pulse);r('tailtip',.19*sin(t*2))
 elif name in ('lookout','greet'):
  p=min(1,pulse*2.7)
  if name=='lookout':
   # Rises on rear paws and shades eyes with his left paw.
   r('fl',-.86*p,.11*p,-.43*p);r('fr',-.22*p)
   r('head',-.16*p,0,.40*s*p);r('torso',-.085*p,.04*s)
   r('tail',.10*s,0,-.24*p);r('tailtip',.31*s)
  else:
   r('fl',-.20*p);r('fr',-1.29*p+.17*sin(t*3)*p,-.35*p,.35*p)
   r('head',-.13*p,-.14*p,.17*p);r('tail',.16*s)
   r('tailtip',.20*cos(t));r('earl',.18*s);r('earr',-.18*s)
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
sole_group=[(low.vertex_groups[g.group].name,v.index) for v in low.data.vertices if v.co.z<.20 for g in v.groups if low.vertex_groups[g.group].name in ('hl','hr') and g.weight>.9]
lengths={'idle':78,'idle_alt':72,'walk':33,'run':25,'sit':74,'lookout':77,'greet':53,'sleep':86,'jump':29,'attack':27,'assist':58}
for name,frames in lengths.items():
 action=bpy.data.actions.new(name);rig.animation_data.action=action
 for frame in range(1,frames+1):
  R,L=motion(name,(frame-1)/(frames-1))
  for b in rig.pose.bones:
   b.rotation_euler=R.get(b.name,(0,0,0));b.location=tuple(b.bone.matrix_local.to_3x3().inverted() @ Vector(L.get(b.name,(0,0,0))))
  bpy.context.view_layer.update()
  # Match-gait contact: lift only a below-floor sole, preserving airborne frames.
  if name in ('walk','run','jump','sit','sleep','greet','lookout','attack','idle','idle_alt','assist'):
   floor=min((rig.pose.bones[n].matrix @ rig.pose.bones[n].bone.matrix_local.inverted() @ v.co).z for n,i in sole_group for v in (low.data.vertices[i],))
   if floor < .006:
    b=rig.pose.bones['root'];b.location+=b.bone.matrix_local.to_3x3().inverted() @ Vector((0,0,.006-floor))
  for b in rig.pose.bones:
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
bpy.ops.export_scene.gltf(filepath=str(OUT/'shustrik.glb'),export_format='GLB',use_selection=True,
  export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,
  export_skins=True,export_yup=True,export_apply=False)
if 'audit' in sys.argv:
 import json
 for track in rig.animation_data.nla_tracks:track.mute=True
 results={}
 for clip in ('walk','run','greet','lookout','jump'):
  rig.animation_data.action=bpy.data.actions[clip]; frames=[]
  for i in range(1,lengths[clip]+1):
   scene.frame_set(i)
   deps=bpy.context.evaluated_depsgraph_get()
   ob=low.evaluated_get(deps)
   mesh=ob.to_mesh()
   frames.append(round(min((ob.matrix_world@mesh.vertices[idx].co).z for _,idx in sole_group),5)); ob.to_mesh_clear()
  assert min(frames)>-.001, (clip,min(frames))
  results[clip]={'frames':len(frames),'min':min(frames),'max':max(frames)}
 print('SOLE_AUDIT',json.dumps(results));sys.exit(0)
if '--' not in sys.argv:sys.exit(0)
for t in rig.animation_data.nla_tracks:t.mute=True
rig.animation_data.action=bpy.data.actions.get('idle_alt');scene.frame_set(11)
low.hide_render=True
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,loc,power,size,color):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,(0,0,.85))
lamp('Apricot key',(2,-4,5),420,4,(1,.84,.70))
lamp('Mint fill',(-3,-2,2.3),230,3,(.71,.88,1))
lamp('Warm rim',(2.3,3,3.9),560,2.6,(1,.69,.51))
d=bpy.data.cameras.new('Portrait');camera=bpy.data.objects.new('Portrait',d);scene.collection.objects.link(camera)
camera.location=(1.70,-5.8,2.38);point(camera,(-.08,-.15,1.00));d.type='ORTHO';d.ortho_scale=2.40;scene.camera=camera
scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.60
scene.render.film_transparent=True;scene.render.resolution_x=448;scene.render.resolution_y=374;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.render.filepath=str(OUT/'shustrik-render.png');bpy.ops.render.render(write_still=True)

for idx, pos in enumerate([(-4,-5,2.9),(5,-1.1,2.4),(3.8,5.0,2.7),(-5.2,1.0,2.5)]):
 camera.location=pos;point(camera,(-.07,-.08,1.0));scene.cycles.samples=12
 scene.render.resolution_x=288;scene.render.resolution_y=288
 scene.render.filepath=str(OUT/f'shustrik-angle-{idx+1}.png');bpy.ops.render.render(write_still=True)
