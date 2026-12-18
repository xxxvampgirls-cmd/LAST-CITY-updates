"""blender -b -t 4 sakura.blend --python-exit-code 1 --python audit_sakura.py"""
import bpy, hashlib, struct, json, math
from pathlib import Path
from mathutils import Vector
d=Path(__file__).parent;raw=(d/'sakura.glb').read_bytes()
magic,version,total,size,typ=struct.unpack_from('<4sIIII',raw)
assert (magic,version,total,typ)==(b'glTF',2,len(raw),0x4e4f534a)
g=json.loads(raw[20:20+size]);anims={a['name']:a for a in g['animations']}
assert len(anims)==22,(len(anims),list(anims))
assert len(g['skins'][0]['joints'])==32
assert {'SakuraBody','SakuraGlaive','Glaive','GlaiveTip','GlaiveHeel','Foot.L','Foot.R'}<= {n.get('name','') for n in g['nodes']}
need='Idle_Loop Walk_Fwd_Loop Jog_Fwd_Loop Sprint_Loop Attack01 Attack02 Attack03 PetalSweep PetalWard Hit_Chest Death01 Crouch_Exit Victory'.split()
assert set(need)<=anims.keys()
rig=bpy.data.objects['SakuraRig'];meshes=[bpy.data.objects[n] for n in ['SakuraBody','SakuraGlaive']]
assert all(len(m.vertex_groups)==32 for m in meshes)
assert all(abs(sum(w.weight for w in v.groups)-1.)<1e-6 for m in meshes for v in m.data.vertices)
scene=bpy.context.scene
def pose(clip,t):
 a=bpy.data.actions[clip];rig.animation_data.action=a
 x=a.frame_range.y*t;scene.frame_set(int(x),subframe=x%1)
 return bpy.context.evaluated_depsgraph_get()
def minimum(obj,dg):
 o=obj.evaluated_get(dg);m=o.to_mesh()
 low=min((o.matrix_world@v.co).z for v in m.vertices)
 o.to_mesh_clear();return low
curves={};floors={};tip={}
for clip in anims:
 result=[];f=[]
 for t in (0,.18,.32,.48,.56,.68,.82,1):
  dg=pose(clip,t)
  for b in rig.pose.bones:result += [round(v,4) for r in b.matrix for v in r]
  f.append(round(min(minimum(o,dg) for o in meshes),5))
 assert all(map(math.isfinite,result));curves[clip]=hashlib.sha256(str(result).encode()).digest();floors[clip]=f
assert len(set(curves.values()))==len(anims)
for clip,t in [('Attack01',.48),('Attack02',.52),('Attack03',.58),('PetalSweep',.56),('PetalWard',.44)]:
 pose(clip,t);pb=rig.pose.bones['Glaive'];end=rig.pose.bones['GlaiveTip'];hand=rig.pose.bones['Hand.R']
 assert (pb.head-hand.head).length<.14
 tip[clip]=[round(v,4) for v in end.head]
pose('Idle_Loop',0);stan=rig.pose.bones['Head'].head.z
pose('Death01',1);assert rig.pose.bones['Head'].head.z<stan-.27
tri=sum(g['accessors'][p['indices']]['count'] for a in g['meshes'] for p in a['primitives'])//3
print(json.dumps({'clips':len(anims),'joints':32,'triangles':tri,'pose_samples':len(anims)*8,'unique':len(set(curves.values())),'floor_samples':{k:floors[k] for k in need},'attack_tip':tip}))
