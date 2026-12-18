"""blender -b -t 4 lord.blend --python audit_lord.py"""
import bpy, hashlib, struct, json, math
from pathlib import Path
d=Path(__file__).parent
raw=(d/'lord.glb').read_bytes()
magic,version,total,size,typ=struct.unpack_from('<4sIIII',raw)
assert (magic,version,total,typ)==(b'glTF',2,len(raw),0x4e4f534a)
gltf=json.loads(raw[20:20+size]);anims={a['name']:a for a in gltf['animations']}
assert len(anims)==27 and len(gltf['skins'][0]['joints'])==33,(len(anims),len(gltf['skins'][0]['joints']))
required='Idle Scan Walk Run Warning Windup Slam Sweep Pulse Enrage Recover Hit Death Respawn'.split()
assert set(required)<=anims.keys()
rig=bpy.data.objects['LordRig'];mesh=bpy.data.objects['Lord']
assert len(mesh.vertex_groups)==33
assert all(abs(sum(g.weight for g in v.groups)-1.)<1e-6 for v in mesh.data.vertices)
scene=bpy.context.scene
def current(clip,phase):
 a=bpy.data.actions[clip];rig.animation_data.action=a
 end=a.frame_range.y;x=end*phase;scene.frame_set(int(x),subframe=x%1)
 dg=bpy.context.evaluated_depsgraph_get();return mesh.evaluated_get(dg)
def ground(clip,phase):
 m=current(clip,phase);data=m.to_mesh()
 low=min((m.matrix_world@v.co).z for v in data.vertices)
 m.to_mesh_clear();return low
curves={}
for clip in anims:
 result=[]
 for t in (0,.23,.36,.50,.62,.78,1):
  current(clip,t)
  for n in rig.pose.bones:
   result += [round(val,4) for row in n.matrix for val in row]
 assert all(map(math.isfinite,result))
 curves[clip]=hashlib.sha256(str(result).encode()).digest()
assert len(set(curves.values()))==len(anims)
floor={}
for clip in ['Idle','Death','Respawn','Walk','Run','Slam','Stomp','Stalk']:
 floor[clip]=[round(ground(clip,t),5) for t in (.0,.23,.36,.5,.56,.62,.78,1)]
assert abs(floor['Death'][-1])<.02 and min(floor['Death'])>=-.07
assert all(abs(floor['Respawn'][i])<.02 for i in range(len(floor['Respawn'])))
m=current('Slam',.56);data=m.to_mesh()
hit={}
for side in ['L','R']:
 idx={mesh.vertex_groups[n+'.'+side].index for n in ['Gauntlet','Finger','Thumb']}
 hit[side]=round(min((m.matrix_world@v.co).z for v in data.vertices if any(g.group in idx for g in mesh.data.vertices[v.index].groups)),5)
m.to_mesh_clear()
assert max(hit.values())<.18,hit
assert max(floor['Run'])<.038 and max(floor['Walk'])<.038
m=current('Death',1);head=rig.pose.bones['Head'].head.z
m=current('Idle',0);assert head<rig.pose.bones['Head'].head.z-.75
indices=[k['indices'] for p in gltf['meshes'] for k in p['primitives']]
tri=sum(gltf['accessors'][i]['count'] for i in indices)//3
print(json.dumps({'clips':len(anims),'joints':33,'triangles':tri,'pose_samples_finite':len(anims)*7,'unique_clip_hashes':len(anims),'impact_gauntlets_z':hit,'floor_samples':floor}))
