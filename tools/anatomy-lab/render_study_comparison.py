import bpy,sys,math
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:];glb,out,mode=args
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(Path(glb).resolve()))
scene=bpy.context.scene;scene.render.fps=24
arm=next(o for o in scene.objects if o.type=='ARMATURE');arm.data.pose_position='POSE';arm.show_in_front=False
owners=[arm]
for o in scene.objects:
 if o.type=='MESH':
  if 'LOD1'in o.name:o.hide_render=True;o.hide_set(True)
  if o.data.shape_keys:owners.append(o.data.shape_keys)
  for p in o.data.polygons:p.use_smooth=True
  for m in o.data.materials:
   if m and m.use_nodes:
    tex=next((n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'),None)
    if tex:m.node_tree.nodes.active=tex
# Workbench studio lighting with a light gray floor, no post-processing.
scene.render.engine='BLENDER_WORKBENCH';d=scene.display.shading;d.light='STUDIO';d.studio_light='paint.sl';d.color_type='TEXTURE';d.show_shadows=True;d.show_cavity=False;d.background_type='WORLD';d.show_specular_highlight=False;scene.world.color=(.14,.18,.23);scene.view_settings.view_transform='Standard'
scene.render.resolution_x=320;scene.render.resolution_y=240;scene.render.resolution_percentage=100
camera=bpy.data.cameras.new('Motion audit');cam=bpy.data.objects.new('Motion audit',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO';camera.ortho_scale=4.65
# Fixed camera. All footage is actual skinned GLB animation, not generation.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.005));floor=bpy.context.object;floor.name='Audit ground';mat=bpy.data.materials.new('Ground');mat.diffuse_color=(.29,.34,.40,1);floor.data.materials.append(mat)
out=Path(out);out.mkdir(exist_ok=True);frame=0;meta=[]
clips=['run','run_phase_advance10','run_phase_advance10_clearance']
for clip in clips:
 for owner in owners:
  if owner.animation_data:
   owner.animation_data.action=None
   for track in owner.animation_data.nla_tracks:
    track.is_solo=False
    track.mute=track.name.lower()!=clip.lower()
 tracks=[t for t in arm.animation_data.nla_tracks if t.name.lower()==clip.lower()];assert tracks,clip
 strip=tracks[0].strips[0];start,end=float(strip.frame_start),float(strip.frame_end);length=max(1,end-start)
 # repeat short locomotion without altering game timings; view all gait cycles slow enough to inspect.
 repeats=(2 if mode in ('short','fore') else 3) if clip in ('walk','trot','run') else 1
 count=math.ceil(length*repeats)
 if clip=='idle':count=30 if mode in ('short','fore') else 48
 if clip=='sleep':count=30
 c=Vector((0,.08,1.44));angle=math.pi/2
 cam.location=c+Vector((7*math.sin(angle),-7*math.cos(angle),1.35));cam.rotation_euler=(c-cam.location).to_track_quat('-Z','Y').to_euler()
 count=8
 import json
 keytimes=next(c for c in json.load(open('gait-final-studies/study.json'))['clips'] if c['clip']=='run_phase_advance10_clearance')['frames']
 for k in range(count):
  t=start+keytimes[k]['time']*24;f=int(t);scene.frame_set(f,subframe=t-f)
  scene.render.filepath=str(out/f'{frame:05}.png');bpy.ops.render.render(write_still=True);frame+=1
 meta.append(dict(clip=clip,start=frame-count,count=count,duration=length/24))
import json
(out/'frames.json').write_text(json.dumps(meta,indent=2));print('RENDERED',frame,meta,flush=True)
