import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
base=Path('open-rig-library');out=Path('render-species-gallery');out.mkdir(exist_ok=True)
spec=[('cat',base/'extended/cat-vuena.glb',['walk','run','jump']),('husky',base/'extended/husky.glb',['AnimalArmature|Walk','AnimalArmature|Gallop','AnimalArmature|Gallop_Jump']),('alpaca',base/'extended/alpaca.glb',['AnimalArmature|Walk','AnimalArmature|Gallop','AnimalArmature|Gallop_Jump']),('stag',base/'extended/stag.glb',['AnimalArmature|Walk','AnimalArmature|Gallop','AnimalArmature|Gallop_Jump']),('cat_fit',base/'templates/cat-feline-fit.glb',['feline_walk_fit','feline_run_fit','feline_jump_fit','feline_sit_fit'])]
records=[];bounds=json.loads(Path('species-render-bounds.json').read_text())
for label,file,clips in spec:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(file.resolve()))
 scene=bpy.context.scene;scene.render.fps=24;arm=next(o for o in scene.objects if o.type=='ARMATURE');owners=[o for o in scene.objects if o.animation_data];names=[t.name for t in arm.animation_data.nla_tracks];print('IMPORT',label,'joints',len(arm.data.bones),'nla',len(names),names,flush=True)
 meshes=[]
 for o in scene.objects:
  if o.type=='MESH':
   if 'LOD1' in o.name:o.hide_render=True;o.hide_set(True);continue
   meshes.append(o)
   for p in o.data.polygons:p.use_smooth=True
   for m in o.data.materials:
    if m and m.use_nodes:
     tex=next((n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'),None)
     if tex:m.node_tree.nodes.active=tex
 def activate(clip):
  for o in owners:
   if o.animation_data:
    o.animation_data.action=None
    for track in o.animation_data.nla_tracks:track.mute=track.name.lower()!=clip.lower();track.is_solo=False
  track=next(t for t in arm.animation_data.nla_tracks if t.name.lower()==clip.lower());return float(track.strips[0].frame_start),float(track.strips[0].frame_end)
 def bbox():
  dg=bpy.context.evaluated_depsgraph_get();pts=[o.evaluated_get(dg).matrix_world@Vector(q) for o in meshes for q in o.evaluated_get(dg).bound_box];return Vector(tuple(min(p[k] for p in pts) for k in range(3))),Vector(tuple(max(p[k] for p in pts) for k in range(3)))
 a,b=activate(clips[0]);scene.frame_set(int(a));lo,hi=Vector(bounds[label]['lo']),Vector(bounds[label]['hi']);H=max(.001,hi.z-lo.z);center=(lo+hi)*.5;print('BOUNDS',label,'analytic',list(lo),list(hi),'blender',*[list(v) for v in bbox()],flush=True)
 camera=bpy.data.cameras.new('Species camera');cam=bpy.data.objects.new('Species camera',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO';camera.ortho_scale=max(H*1.85,(hi-lo).length*1.22)
 cam.location=center+Vector((5.5*H,-2.3*H,1.10*H));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();camera.clip_end=max(1000,H*30)
 bpy.ops.mesh.primitive_plane_add(size=max(10,H*40),location=(0,0,lo.z-H*.003));mat=bpy.data.materials.new('Floor');mat.diffuse_color=(.48,.51,.56,1);bpy.context.object.data.materials.append(mat)
 scene.render.engine='BLENDER_WORKBENCH';d=scene.display.shading;d.light='STUDIO';d.studio_light='paint.sl';d.color_type='MATERIAL' if label in ('husky','alpaca','stag') else 'TEXTURE';d.show_shadows=True;d.show_cavity=True;d.cavity_type='WORLD';d.curvature_ridge_factor=.8;d.curvature_valley_factor=.5;d.background_type='WORLD';d.show_specular_highlight=False;scene.world.color=(.14,.18,.23);scene.view_settings.view_transform='Standard';scene.render.resolution_x=300;scene.render.resolution_y=240;scene.render.resolution_percentage=100
 for ci,clip in enumerate(clips):
  a,b=activate(clip);files=[]
  for j,phase in enumerate([.0,.33,.56,.78]):
   t=a+(b-a)*phase;f=int(t);scene.frame_set(f,subframe=t-f);path=out/f'{label}-{ci}-{j}.png';scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);files.append(str(path))
  records.append(dict(species=label,clip=clip,files=files,bones=len(arm.data.bones),sourceClipCount=len(names)))
(out/'records.json').write_text(json.dumps(records,indent=2));print('OK',len(records),'clips',sum(len(x['files']) for x in records),'frames',flush=True)
