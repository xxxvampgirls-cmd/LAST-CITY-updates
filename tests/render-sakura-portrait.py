"""Render exact native Sakura actor to transparent portrait; no extra geometry."""
import bpy
from pathlib import Path
from mathutils import Vector
d=Path(__file__).parent;rig=bpy.data.objects['SakuraRig']
for t in rig.animation_data.nla_tracks:t.mute=True
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
bpy.context.view_layer.cycles.use_denoising=False
scene.render.resolution_x=500;scene.render.resolution_y=650;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.film_transparent=True
scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.29,.34,.46,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.38
def orient(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def lamp(n,p,e,s,c):
 l=bpy.data.lights.new(n,'AREA');l.energy=e;l.shape='DISK';l.size=s;l.color=c;o=bpy.data.objects.new(n,l);scene.collection.objects.link(o);o.location=p;orient(o,(0,0,1.2))
lamp('warm key',(-2.4,-4.1,5),360,4,(1,.87,.78));lamp('pink rim',(3.2,2.9,3.7),580,3.8,(1,.59,.73));lamp('violet bounce',(3.2,-4.2,2.3),220,3,(.71,.83,1))
bpy.ops.object.camera_add(location=(2.65,-5.8,2.34));c=bpy.context.object;c.data.type='ORTHO';c.data.ortho_scale=2.90;orient(c,(.10,-.005,1.295));scene.camera=c
scene.view_settings.view_transform='AgX'
rig.animation_data.action=bpy.data.actions['Idle_Loop'];scene.frame_set(21)
scene.render.filepath=str(d/'sakura-portrait.png');bpy.ops.render.render(write_still=True)
