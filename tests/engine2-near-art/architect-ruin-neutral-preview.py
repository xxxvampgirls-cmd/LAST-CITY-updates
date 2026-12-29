import bpy,sys,math,os
from mathutils import Vector
from pathlib import Path
root=Path.cwd()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(root/'architect-ruin-collapsed-hall.glb'))
scene=bpy.context.scene;scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=720;scene.render.resolution_y=660;scene.render.resolution_percentage=100
scene.display.shading.light='STUDIO';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
scene.display.shading.cavity_type='BOTH';scene.display.shading.color_type='VERTEX';scene.display.shading.background_type='WORLD'
scene.world.color=(.82,.82,.82);scene.view_settings.view_transform='Standard'
for name,loc in [('front',(7.2,-8.5,6.0)),('reverse',(-7.2,8.5,6.0))]:
 bpy.ops.object.camera_add(location=loc);cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.4;scene.camera=cam
 scene.render.image_settings.file_format='PNG';scene.render.filepath=str(root/('architect-ruin-neutral-'+name+'.png'))
 bpy.ops.render.render(write_still=True)
