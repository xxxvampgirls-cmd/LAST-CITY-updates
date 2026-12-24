import bpy,sys,math,json
from pathlib import Path
from mathutils import Vector
rows=json.loads(Path('foreleg-anatomy-comparison.json').read_text())['comparisons'];out=Path('render-foreleg-compare');out.mkdir(exist_ok=True)
spec=[('before','Volchok-Husky-Final-Arc-Lab.glb'),('after','Volchok-Foreleg-Final-Lab.glb')];records=[]
for label,file in spec:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(Path(file).resolve()));scene=bpy.context.scene;scene.render.fps=24;arm=next(o for o in scene.objects if o.type=='ARMATURE');owners=[o for o in scene.objects if o.animation_data]
 for o in scene.objects:
  if o.type=='MESH':
   if 'LOD1' in o.name:o.hide_render=True;o.hide_set(True);continue
   for p in o.data.polygons:p.use_smooth=True
   for m in o.data.materials:
    if m and m.use_nodes:
     tex=next((n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'),None)
     if tex:m.node_tree.nodes.active=tex
   if o.data.shape_keys and o.data.shape_keys not in owners:owners.append(o.data.shape_keys)
 camera=bpy.data.cameras.new('Leg inspection');cam=bpy.data.objects.new('Leg inspection',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO';camera.ortho_scale=2.4
 bpy.ops.mesh.primitive_plane_add(size=180,location=(0,0,-.005));mat=bpy.data.materials.new('Floor');mat.diffuse_color=(.40,.46,.52,1);bpy.context.object.data.materials.append(mat)
 scene.render.engine='BLENDER_WORKBENCH';d=scene.display.shading;d.light='STUDIO';d.studio_light='paint.sl';d.color_type='TEXTURE';d.show_shadows=True;d.show_cavity=True;d.cavity_type='WORLD';d.background_type='WORLD';d.show_specular_highlight=False;scene.world.color=(.15,.18,.23);scene.view_settings.view_transform='Standard';scene.render.resolution_x=500;scene.render.resolution_y=450;scene.render.resolution_percentage=100
 for k,row in enumerate(rows):
  clip=row['source'] if label=='before' else row['corrected'];side=max(('L','R'),key=lambda s:abs(row['before'][s]['signedMin'][1]));sec=row['before'][side]['worstReverseElbowTime']
  for owner in owners:
   if owner.animation_data:
    owner.animation_data.action=None
    for track in owner.animation_data.nla_tracks:track.mute=track.name.lower()!=clip.lower();track.is_solo=False
  tr=next(t for t in arm.animation_data.nla_tracks if t.name.lower()==clip.lower());a,b=float(tr.strips[0].frame_start),float(tr.strips[0].frame_end);t=min(b,a+sec*24);scene.frame_set(int(t),subframe=t-int(t))
  c=Vector((0,-.42,.88));cam.location=c+Vector((6 if side=='L' else -6,-.5,.25));cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler()
  p=out/f'{label}-{k}.png';scene.render.filepath=str(p);bpy.ops.render.render(write_still=True);records.append(dict(model=label,clip=clip,side=side,time=sec,path=str(p)))
(out/'records.json').write_text(json.dumps(records,indent=2))
