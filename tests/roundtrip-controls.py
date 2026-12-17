import bpy,sys
from pathlib import Path
folder=Path(sys.argv[-1]).resolve()
for src in sorted(folder.glob('*.blend')):
    bpy.ops.wm.open_mainfile(filepath=str(src))
    dest=src.with_suffix('.glb')
    def inspect():
        rig,=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
        helpers={b.custom_shape for b in rig.pose.bones}
        meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in helpers]
        assert meshes
        for m in meshes:
            assert any(a.type=='ARMATURE' and a.object==rig for a in m.modifiers)
            assert all(abs(sum(g.weight for g in v.groups)-1)<.001 for v in m.data.vertices)
        return set(rig.data.bones.keys()),sum(len(m.data.polygons) for m in meshes),sum(len(m.data.materials) for m in meshes)
    before=inspect()
    bpy.ops.export_scene.gltf(filepath=str(dest),export_animations=False,export_def_bones=False,export_format='GLB')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(dest))
    after=inspect()
    assert before==after,(before,after)
    print('ROUNDTRIP',src.stem,len(after[0]),after[1:],flush=True)
