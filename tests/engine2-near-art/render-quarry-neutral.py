import bpy,json,math,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
root=os.path.dirname(os.path.abspath(__file__))
g=json.load(open(os.path.join(root,'quarry-floor-neutral.json')))
verts=[(g['positions'][i]*.04,g['positions'][i+2]*.04,g['positions'][i+1]*.04) for i in range(0,len(g['positions']),3)]
faces=[(g['indices'][i],g['indices'][i+2],g['indices'][i+1]) for i in range(0,len(g['indices']),3)]
me=bpy.data.meshes.new('Actual C quarry floor generator — flat neutral preview')
me.from_pydata(verts,[],faces);me.update()
obj=bpy.data.objects.new('Actual C floor data',me);bpy.context.collection.objects.link(obj)
uv=me.uv_layers.new(name='Stone Atlas UV');col=me.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
for p in me.polygons:
 for li in p.loop_indices:
  i=me.loops[li].vertex_index;uv.data[li].uv=(g['uvs'][i*2],g['uvs'][i*2+1])
for i in range(len(verts)):col.data[i].color=g['colors'][i*4:i*4+4]
mat=bpy.data.materials.new('Shared source stone atlas');mat.use_nodes=True;nodes=mat.node_tree.nodes;links=mat.node_tree.links
bs=nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.83
tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(root,'stone-moss-albedo-atlas.jpg'));att=nodes.new('ShaderNodeVertexColor');att.layer_name='Tint'
mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
links.new(tex.outputs['Color'],mix.inputs[1]);links.new(att.outputs['Color'],mix.inputs[2]);links.new(mix.outputs[0],bs.inputs['Base Color']);obj.data.materials.append(mat)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.01));ground=bpy.context.object;gm=bpy.data.materials.new('Neutral gray');gm.diffuse_color=(.61,.62,.63,1);ground.data.materials.append(gm)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,location,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;l=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(l);l.location=location;aim(l,(0,0,0));return l
light('large soft key',(-3,-4,6),650,5);light('fill',(4,0,4),300,4)
camdata=bpy.data.cameras.new('Neutral camera');cam=bpy.data.objects.new('Neutral camera',camdata);bpy.context.collection.objects.link(cam);cam.location=(3,-4.5,5.4);aim(cam,(0,0,0));camdata.type='ORTHO';camdata.ortho_scale=4.25
sc=bpy.context.scene;sc.camera=cam;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.render.resolution_x=900;sc.render.resolution_y=700;sc.render.resolution_percentage=100
sc.world=bpy.data.worlds.new('Neutral studio');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.6,.6,.6,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.45
sc.view_settings.view_transform='AgX';sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.join(root,'art-quarry-1810-017','quarry-floor-neutral.png');bpy.ops.render.render(write_still=True)
