"""Blender -b --factory-startup --python-exit-code 1 -P inspect_cast.py -- arena report.json"""
import base64
import bpy, sys, json, zipfile, tempfile, pathlib, math
from mathutils import Vector
root,out=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:])
def inspect(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    scene=bpy.context.scene
    rigs=[m for m in scene.objects if m.type=='ARMATURE']
    helpers={b.custom_shape for a in rigs for b in a.pose.bones}
    meshes=[m for m in scene.objects if m.type=='MESH' and m not in helpers]
    print('OBJECTS',[(m.name,len(m.data.vertices)) for m in meshes][:8])
    vertices=unweighted=bad=0
    weighted=set()
    for m in meshes:
        bone_names={b.name for a in m.modifiers if a.type=='ARMATURE' and a.object for b in a.object.data.bones}
        names={g.index:g.name for g in m.vertex_groups if g.name in bone_names}
        vertices+=len(m.data.vertices)
        for v in m.data.vertices:
            links=[g for g in v.groups if g.group in names and g.weight>1e-6]
            if not links: unweighted+=1
            elif abs(sum(g.weight for g in links)-1)>.01: bad+=1
            weighted.update(names[g.group] for g in links)
    corners=[m.matrix_world@Vector(c) for m in meshes for c in m.bound_box]
    bounds=[[round(f(p[i] for p in corners),4) for i in range(3)] for f in (min,max)]
    bones=[(b.name,b.parent.name if b.parent else None,[round(x,4) for x in a.matrix_world@b.head_local]) for a in rigs for b in a.data.bones]
    return dict(bounds=bounds,vertices=vertices,unweighted=unweighted,unnormalized=bad,bones=bones,weighted=len(weighted),actions=[(a.name,round((a.frame_range[1]-a.frame_range[0])/scene.render.fps,3)) for a in bpy.data.actions])
result={}
with tempfile.TemporaryDirectory() as temp:
    paths=[root/(n+'.glb') for n in 'mayk voron iskra oni zhbec nexia magnific_image-to-3d_lJQ0Xsfgv9 krayn magnific_image-to-3d_WD4HkERcXe'.split()]+list((root/'classic').glob('Ronin*Lite.glb'))
    robot=pathlib.Path(temp)/'Classic-robot.glb'
    robot.write_bytes(base64.b64decode((root/'apk-minion.js').read_text().split('"')[1]))
    paths.append(robot)
    for filename in ['LAST_CITY_anatomy_v2.zip','LAST_CITY_rigged.zip','Cute-Pets-Wildlife-FREE-Sample-CC0.zip']:
        with zipfile.ZipFile(root/filename) as z:
            for n in z.namelist():
                if not n.lower().endswith('.glb') or ('Pets' in filename and 'fox' not in n.lower()):continue
                path=pathlib.Path(temp)/(filename[:16]+'_'+pathlib.Path(n).name)
                path.write_bytes(z.read(n));paths.append(path)
    for p in paths:
        try:result[p.name]=inspect(p)
        except Exception as ex: result[p.name]={'error':str(ex)}
        out.write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
        print('CAST',p.name,flush=True)
