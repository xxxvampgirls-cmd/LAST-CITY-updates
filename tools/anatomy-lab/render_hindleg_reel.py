"""Actual Blender source and target recordings, identical normalized time,
orthographic game-like side camera and floor from numerical skin bounds."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
spec=[('before','Volchok-Foreleg-Final-Lab.glb',['walk_husky_adaptive_foreleg_safe','run_husky_adaptive_foreleg_safe_soft','jump_husky_adaptive_foreleg_clear_soft','land_husky_source_arc_foreleg_safe_soft'],'volchok'),('after','Volchok-Hindleg-Final-Lab.glb',['walk_husky_adaptive_foreleg_safe_hind_safe','run_husky_adaptive_foreleg_safe_soft_hind_safe','jump_husky_adaptive_foreleg_clear_soft_hind_safe','land_husky_source_arc_foreleg_safe_soft_hind_safe'],'volchok')]
out=Path('render-hindleg-reel');out.mkdir(exist_ok=True);bounds=json.loads(Path('husky-render-bounds.json').read_text());arc_only='--arc-only' in sys.argv;records=json.loads((out/'records.json').read_text()) if arc_only else []
if arc_only:
 spec=[('fit','Volchok-Husky-Final-Arc-Lab.glb',['walk_husky_adaptive','run_husky_adaptive','jump_husky_adaptive','land_husky_source_arc'],'volchok')];records=[x for x in records if not (x['model']=='fit' and x['clip'].startswith('land_husky_'))]
# 24 samples per second, later playback 18 FPS for inspection, two cycles for walk/run.
for label,file,clips,key in spec:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(Path(file).resolve()))
 scene=bpy.context.scene;scene.render.fps=24;arm=next(o for o in scene.objects if o.type=='ARMATURE');owners=[o for o in scene.objects if o.animation_data]
 for o in scene.objects:
  if o.type=='MESH':
   if 'LOD1' in o.name:o.hide_render=True;o.hide_set(True);continue
   for p in o.data.polygons:p.use_smooth=True
   for m in o.data.materials:
    if m and m.use_nodes:
     tex=next((n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'),None)
     if tex:m.node_tree.nodes.active=tex
    if o.data.shape_keys and o.data.shape_keys not in owners:owners.append(o.data.shape_keys)
 lo,hi=Vector(bounds[key]['lo']),Vector(bounds[key]['hi']);H=max(.001,hi.z-lo.z);center=(lo+hi)*.5;center.z+=H*.10
 camera=bpy.data.cameras.new('Motion camera');cam=bpy.data.objects.new('Motion camera',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO';camera.ortho_scale=max(H*1.90,(hi-lo).length*1.20)
 cam.location=center+Vector((6.*H,-.50*H,.70*H));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.mesh.primitive_plane_add(size=max(20,H*40),location=(0,0,lo.z-H*.002));mat=bpy.data.materials.new('Floor');mat.diffuse_color=(.42,.47,.52,1);bpy.context.object.data.materials.append(mat)
 scene.render.engine='BLENDER_WORKBENCH';d=scene.display.shading;d.light='STUDIO';d.studio_light='paint.sl';d.color_type='TEXTURE';d.show_shadows=True;d.show_cavity=True;d.cavity_type='WORLD';d.background_type='WORLD';d.show_specular_highlight=False;scene.world.color=(.14,.18,.23);scene.view_settings.view_transform='Standard';scene.render.resolution_x=360;scene.render.resolution_y=300;scene.render.resolution_percentage=100
 for k,clip in enumerate(clips):
  if arc_only and k!=3:continue
  for o in owners:
   if o.animation_data:
    o.animation_data.action=None
    for track in o.animation_data.nla_tracks:track.mute=track.name.lower()!=clip.lower();track.is_solo=False
  tr=next(t for t in arm.animation_data.nla_tracks if t.name.lower()==clip.lower());a,b=float(tr.strips[0].frame_start),float(tr.strips[0].frame_end);count=max(2,round(b-a));repeat=2 if k<2 else 1;paths=[]
  for frame in range(count*repeat):
   t=a+(b-a)*(frame%count)/(count-1);f=int(t);scene.frame_set(f,subframe=t-f);path=out/f'{label}-{k}-{frame:03}.png';scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);paths.append(str(path))
  records.append(dict(model=label,clip=clip,frames=paths,count=len(paths),duration=(b-a)/24,bones=len(arm.data.bones)));print(records[-1]['model'],clip,count*repeat,flush=True)
(out/'records.json').write_text(json.dumps(records,indent=2))
