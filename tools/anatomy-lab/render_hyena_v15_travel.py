"""Actual Blender source and target recordings, identical normalized time,
orthographic game-like side camera and floor from numerical skin bounds."""
import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
spec=[('travel','actual-pet-studies/Hohotala-Gait-6-Lab.glb',['walk_hyena_v15','run_hyena_v15'],'hyena')]
out=Path('render-hyena-v15-travel');out.mkdir(exist_ok=True);bounds={'hyena':{'lo':[-.958,-1.65,0.],'hi':[.958,1.74,3.47]}};arc_only=False;records=[]
# 24 samples per second, later playback 18 FPS for inspection, two cycles for walk/run.
for label,file,clips,key in spec:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(Path(file).resolve()))
 group=bpy.data.objects.new('World travel',None);bpy.context.scene.collection.objects.link(group)
 for obj in list(bpy.context.scene.objects):
  if obj!=group and obj.parent is None:mat=obj.matrix_world.copy();obj.parent=group;obj.matrix_world=mat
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
 cam.location=center+Vector((6.*H,-2.4*H,1.0*H));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 bpy.ops.mesh.primitive_plane_add(size=max(20,H*40),location=(0,0,lo.z-H*.002));mat=bpy.data.materials.new('Floor');mat.diffuse_color=(.42,.47,.52,1);bpy.context.object.data.materials.append(mat)
  # Ground stripes are stationary world-space reference marks, not a fake motion overlay.
 stripeMat=bpy.data.materials.new('Ground marks');stripeMat.diffuse_color=(.30,.36,.41,1)
 for i in range(-30,31):
  bpy.ops.mesh.primitive_cube_add(size=1,location=(0,i*.36,lo.z+.001));ob=bpy.context.object;ob.scale=(12,.014,.004);ob.data.materials.append(stripeMat)
 camBase=cam.location.copy()
 scene.render.engine='BLENDER_WORKBENCH';d=scene.display.shading;d.light='STUDIO';d.studio_light='paint.sl';d.color_type='TEXTURE';d.show_shadows=True;d.show_cavity=True;d.cavity_type='WORLD';d.background_type='WORLD';d.show_specular_highlight=False;scene.world.color=(.14,.18,.23);scene.view_settings.view_transform='Standard';scene.render.resolution_x=360;scene.render.resolution_y=300;scene.render.resolution_percentage=100
 for k,clip in enumerate(clips):
  if arc_only and k!=3:continue
  for o in owners:
   if o.animation_data:
    o.animation_data.action=None
    for track in o.animation_data.nla_tracks:track.mute=track.name.lower()!=clip.lower();track.is_solo=False
  tr=next(t for t in arm.animation_data.nla_tracks if t.name.lower()==clip.lower());a,b=float(tr.strips[0].frame_start),float(tr.strips[0].frame_end);count=max(2,round(b-a));repeat=2 if k<2 else 1;paths=[]
  for frame in range(count*repeat):
   t=a+(b-a)*(frame%count)/(count-1);f=int(t);scene.frame_set(f,subframe=t-f);distance=(.38/.63 if k==0 else .36/.30)*frame/(count-1);group.location.y=-distance;cam.location=camBase+Vector((0,-distance,0));path=out/f'{label}-{k}-{frame:03}.png';scene.render.filepath=str(path);bpy.ops.render.render(write_still=True);paths.append(str(path))
  records.append(dict(model=label,clip=clip,frames=paths,count=len(paths),duration=(b-a)/24,bones=len(arm.data.bones)));print(records[-1]['model'],clip,count*repeat,flush=True)
(out/'records.json').write_text(json.dumps(records,indent=2))
