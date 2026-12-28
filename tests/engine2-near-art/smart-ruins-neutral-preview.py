import bpy,sys,math,os
from mathutils import Vector
from pathlib import Path
root=Path.cwd();out=root/'art-smart-ruins-1810-014';out.mkdir(exist_ok=True)
names=[('original','Temple1_Ruin-original.glb'),('light','SmartRuin-light.glb'),('medium','SmartRuin-medium.glb'),('strong','SmartRuin-strong-trim.glb')]
for key,file in names:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.import_scene.gltf(filepath=str(root/file))
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 scene=bpy.context.scene;scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=660;scene.render.resolution_y=540;scene.render.resolution_percentage=100
 scene.display.shading.light='STUDIO';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
 scene.display.shading.cavity_type='BOTH';scene.display.shading.color_type='VERTEX';scene.display.shading.background_type='WORLD'
 scene.world.color=(.82,.82,.82);scene.view_settings.view_transform='Standard'
 bpy.ops.object.camera_add(location=(7.2,-8.5,6.0));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.4;scene.camera=cam
 scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/('neutral-'+key+'.png'))
 bpy.ops.render.render(write_still=True)
