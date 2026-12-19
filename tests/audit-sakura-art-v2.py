"""Verify Sakura's stylized readable face geometry and preserve its gameplay rig."""
import bpy,sys
body=bpy.data.objects['SakuraBody']; rig=bpy.data.objects['SakuraRig']; head=body.vertex_groups['Head'].index
face=[v.co for v in body.data.vertices if v.co.y<-.135 and 1.91<v.co.z<2.055 and any(g.group==head and g.weight>.99 for g in v.groups)]
assert len(face)>50,'Both eyes, brows and cheek surfaces must be modeled in front of the original face plane'
assert max(v.x for v in face)-min(v.x for v in face)>.245,'Face details are too narrow to read in the game camera'
assert len(rig.data.bones)==32 and rig.data.bones['Glaive'].parent.name=='Hand.R'
assert len(bpy.data.actions)==22
print(f'Face depth points={len(face)}; front feature span={max(v.x for v in face)-min(v.x for v in face):.3f}; 32 bones and 22 clips preserved')
