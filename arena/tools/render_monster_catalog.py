"""Run with Blender: blender -b -t 4 --python arena/tools/render_monster_catalog.py
Outputs three orthographic views per original GLB, without modifying assets.
"""
import bpy
from mathutils import Vector
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'monster-catalog-renders'
OUT.mkdir(exist_ok=True)
manifest=[]
for p in sorted(ROOT.glob('magnific_image-to-3d_*.glb')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(p))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    pts=[o.matrix_world @ Vector(v) for o in meshes for v in o.bound_box]
    if not pts:
        raise RuntimeError(f'No mesh bounds: {p.name}')
    lo=Vector(tuple(min(v[i] for v in pts) for i in range(3)))
    hi=Vector(tuple(max(v[i] for v in pts) for i in range(3)))
    center=(lo+hi)/2
    span=max(hi-lo)
    scene=bpy.context.scene
    scene.render.engine='BLENDER_WORKBENCH'
    scene.display.shading.light='STUDIO'
    scene.display.shading.color_type='TEXTURE'
    scene.display.shading.show_shadows=True
    scene.display.shading.show_cavity=True
    scene.display.shading.background_type='WORLD'
    scene.world=bpy.data.worlds.new('Catalog world')
    scene.world.color=(0.65,0.65,0.65)
    scene.render.resolution_x=640
    scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    bpy.ops.object.camera_add()
    cam=bpy.context.object
    cam.data.type='ORTHO'
    cam.data.ortho_scale=max(span*1.5,0.01)
    cam.data.clip_end=max(span*20,100)
    scene.camera=cam
    views={}
    for label,direction in [('front',(0,-1,0.1)),('side',(1,0,0.1)),('three-quarter',(1,-1,0.65))]:
        cam.location=center+Vector(direction).normalized()*max(span*3,0.1)
        cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
        name=p.stem+'_'+label+'.png'
        scene.render.filepath=str(OUT/name)
        bpy.ops.render.render(write_still=True)
        views[label]=name
    manifest.append(dict(file=p.name,views=views,identity=None,bounds=[list(lo),list(hi)]))
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
if len(manifest)!=11:
    raise RuntimeError(f'Expected 11 originals, found {len(manifest)}')
