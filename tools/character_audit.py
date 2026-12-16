"""Run: python tools/character_audit.py arena
Optional visual audit: blender -b -t 4 -P tools/character_audit.py -- arena --render
"""
import sys, json, struct, pathlib, math
args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
root=pathlib.Path(args[0] if args else "arena")
out=root/"character-audit"
out.mkdir(exist_ok=True)
def read_glb(path):
    with path.open("rb") as f:
        magic,version,total=struct.unpack("<4sII",f.read(12))
        if magic!=b"glTF" or version!=2 or total!=path.stat().st_size:
            raise ValueError("Invalid GLB header")
        size,kind=struct.unpack("<I4s",f.read(8))
        if kind!=b"JSON": raise ValueError("Missing JSON chunk")
        return json.loads(f.read(size))
def render(path):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    points=[o.matrix_world @ Vector(p) for o in meshes for p in o.bound_box]
    if not points: raise ValueError("No mesh")
    lo=Vector(tuple(min(p[i] for p in points) for i in range(3)))
    hi=Vector(tuple(max(p[i] for p in points) for i in range(3)))
    center=(lo+hi)/2
    span=max(hi-lo)
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE_NEXT"
    scene.world=bpy.data.worlds.new("Studio")
    scene.world.color=(.35,.35,.35)
    for direction,power in [((3,-4,5),1500),((-4,-1,3),900),((1,4,5),1200)]:
        bpy.ops.object.light_add(type="AREA",location=center+Vector(direction)*span)
        lamp=bpy.context.object
        lamp.data.energy=power*span**2
        lamp.data.shape="DISK"
        lamp.data.size=span*3
        lamp.rotation_euler=(center-lamp.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add()
    cam=bpy.context.object
    scene.camera=cam
    cam.data.type="ORTHO"
    cam.data.ortho_scale=span*1.45
    scene.render.resolution_x=640
    scene.render.resolution_y=640
    scene.render.resolution_percentage=100
    for label,direction in [("front",(0,-1,.12)),("side",(1,0,.12)),("back",(0,1,.12)),("threequarter",(1,-1,.35))]:
        cam.location=center+Vector(direction).normalized()*span*4
        cam.rotation_euler=(center-cam.location).to_track_quat("-Z","Y").to_euler()
        scene.render.filepath=str((out/(path.stem+"_"+label+".png")).resolve())
        bpy.ops.render.render(write_still=True)
rows=[]
for path in sorted(root.glob("magnific_image-to-3d_*.glb")):
    row={"file":path.name,"identity":None}
    try:
        d=read_glb(path)
        skins=d.get("skins",[])
        row.update(skins=len(skins),joints=[len(s.get("joints",[])) for s in skins],
            animations=[a.get("name",str(i)) for i,a in enumerate(d.get("animations",[]))],
            meshes=len(d.get("meshes",[])),
            weighted_primitives=sum("JOINTS_0" in p.get("attributes",{}) and "WEIGHTS_0" in p.get("attributes",{}) for m in d.get("meshes",[]) for p in m.get("primitives",[])))
        if "--render" in args: render(path)
    except Exception as exc: row["error"]=str(exc)
    rows.append(row)
(out/"manifest.json").write_text(json.dumps(rows,indent=2),encoding="utf8")
print(json.dumps(rows,indent=2))
if len(rows)!=11 or any("error" in r for r in rows): sys.exit(1)
