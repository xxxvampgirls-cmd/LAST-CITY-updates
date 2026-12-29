import bpy,sys,math
from mathutils import Vector
from pathlib import Path
root=Path.cwd()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.resolution_x=800;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.82,.82,.82,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.6
scene.view_settings.view_transform='Standard';scene.view_settings.look='None'
scene.render.film_transparent=True
# Same three neutral lights for all versions and angles.
for loc,size,power in [((2,-4,7),5,700),((-4,-1,4),4,330),((1,5,5),4,500)]:
 bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.data.energy=power;l.data.shape='DISK';l.data.size=size;l.rotation_euler=(Vector((0,0,1))-l.location).to_track_quat('-Z','Y').to_euler()
scene.use_nodes=True;tree=scene.node_tree;tree.nodes.clear();render=tree.nodes.new('CompositorNodeRLayers');mix=tree.nodes.new('CompositorNodeAlphaOver');mix.inputs[1].default_value=(.89,.89,.89,1);tree.links.new(render.outputs['Image'],mix.inputs[2]);out=tree.nodes.new('CompositorNodeComposite');tree.links.new(mix.outputs[0],out.inputs[0])
atlas=bpy.data.images.load(str(root.parent/'materials/sakura-fortress-trim.jpg'))
for ver in ['collapsed-hall','premium']:
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(root/f'architect-ruin-{ver}.glb'))
 imported=set(bpy.data.objects)-before
 for o in imported:
  if o.type!='MESH':continue
  mat=o.data.materials[0];mat.use_nodes=True
  nt=mat.node_tree;bsdf=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
  color=nt.nodes.new('ShaderNodeVertexColor');color.layer_name=o.data.color_attributes[0].name
  im=nt.nodes.new('ShaderNodeTexImage');im.image=atlas
  # Project stores engine-native UVs (v=1 top). Blender glTF importer flips V;
  # undo importer convention explicitly to match runtime custom UV upload.
  tex=nt.nodes.new('ShaderNodeTexCoord');sep=nt.nodes.new('ShaderNodeSeparateXYZ');comb=nt.nodes.new('ShaderNodeCombineXYZ')
  inv=nt.nodes.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1.
  nt.links.new(tex.outputs['UV'],sep.inputs[0]);nt.links.new(sep.outputs['Y'],inv.inputs[1]);nt.links.new(sep.outputs['X'],comb.inputs[0]);nt.links.new(inv.outputs[0],comb.inputs[1]);nt.links.new(comb.outputs[0],im.inputs['Vector'])
  mixc=nt.nodes.new('ShaderNodeMixRGB');mixc.blend_type='MULTIPLY';mixc.inputs[0].default_value=1
  nt.links.new(color.outputs['Color'],mixc.inputs[1]);nt.links.new(im.outputs['Color'],mixc.inputs[2]);nt.links.new(mixc.outputs[0],bsdf.inputs['Base Color']);bsdf.inputs['Roughness'].default_value=.85
 for name,loc in [('front',(7.2,-8.5,6.0)),('reverse',(-7.2,8.5,6.0))]:
  bpy.ops.object.camera_add(location=loc);cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.05))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=6.4;scene.camera=cam
  scene.render.image_settings.file_format='PNG';scene.render.filepath=str(root/f'architect-ruin-premium-preview-{ver}-{name}.png')
  bpy.ops.render.render(write_still=True);bpy.data.objects.remove(cam,do_unlink=True)
 for obj in imported:bpy.data.objects.remove(obj,do_unlink=True)
