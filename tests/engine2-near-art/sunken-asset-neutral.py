import bpy, json, math
from mathutils import Vector
from pathlib import Path
root=Path.cwd(); out=root/'art-sunken-sun-1810-020'
objects=json.load(open(root/'rendered-sunken-asset/exact-shrine-meshes.json'))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=1150;scene.render.resolution_y=780;scene.render.resolution_percentage=100
scene.world.use_nodes=True;scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.75,.75,.75,1);scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.65
scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
tex=bpy.data.images.load(str(root.parent/'materials/sakura-fortress-trim.jpg'))
mat=bpy.data.materials.new('Actual sanctuary shared atlas');mat.use_nodes=True
n=mat.node_tree.nodes;l=mat.node_tree.links;bs=n.get('Principled BSDF');bs.inputs['Roughness'].default_value=.82
uv=n.new('ShaderNodeTexImage');uv.image=tex;uv.extension='EXTEND'
vc=n.new('ShaderNodeVertexColor');vc.layer_name='AuthoredColor'
mult=n.new('ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1
l.new(uv.outputs['Color'],mult.inputs[1]);l.new(vc.outputs['Color'],mult.inputs[2]);l.new(mult.outputs['Color'],bs.inputs['Base Color'])
allp=[]
for m in objects:
 p=m['positions'];coords=[(p[i]-880,p[i+2]-1323,p[i+1]) for i in range(0,len(p),3)];allp.extend(coords)
 idx=m['indices'];faces=[];nn=m['normals']
 for i in range(0,len(idx),3):
  a,b,c=idx[i:i+3];norm=Vector((nn[a*3],nn[a*3+2],nn[a*3+1]));cross=(Vector(coords[b])-Vector(coords[a])).cross(Vector(coords[c])-Vector(coords[a]))
  faces.append((a,c,b) if cross.dot(norm)<0 else (a,b,c))
 me=bpy.data.meshes.new(m['name']);me.from_pydata(coords,[],faces);me.update()
 ob=bpy.data.objects.new(m['name'],me);scene.collection.objects.link(ob);ob.data.materials.append(mat)
 layer=me.uv_layers.new(name='UVMap');colors=me.color_attributes.new(name='AuthoredColor',type='FLOAT_COLOR',domain='POINT')
 for vi in range(len(coords)):colors.data[vi].color=m['colors'][4*vi:4*vi+4]
 for poly in me.polygons:
  poly.use_smooth=True
  for li in poly.loop_indices:
   vi=me.loops[li].vertex_index;layer.data[li].uv=m['uvs'][2*vi:2*vi+2]
 try: me.normals_split_custom_set_from_vertices([(m['normals'][i],m['normals'][i+2],m['normals'][i+1]) for i in range(0,len(p),3)])
 except: pass
lo=[min(p[k] for p in allp) for k in range(3)];hi=[max(p[k] for p in allp) for k in range(3)]
center=Vector(tuple((x+y)/2 for x,y in zip(lo,hi)))
# Studio-only lighting, no generated or substituted geometry.
for label,pos,power,size in [('key',(120,-180,230),700000,160),('fill',(-160,-60,160),250000,220)]:
 bpy.ops.object.light_add(type='AREA',location=center+Vector(pos));ob=bpy.context.object;ob.name=label;ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler();ob.data.energy=power;ob.data.shape='DISK';ob.data.size=size
bpy.ops.object.camera_add(location=center+Vector((145,-205,205)));cam=bpy.context.object;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=max(hi[0]-lo[0],hi[1]-lo[1])*1.44;scene.camera=cam
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.filepath=str(out/'neutral-extracted.png')
bpy.ops.render.render(write_still=True)
