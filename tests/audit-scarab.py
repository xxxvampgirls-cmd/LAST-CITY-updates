"""blender -b -t 4 scarab.blend --python audit_scarab.py"""
import bpy, hashlib, struct, json, math
from pathlib import Path
d=Path(__file__).parent
raw=(d/'scarab.glb').read_bytes()
magic,version,total,size,typ=struct.unpack_from('<4sIIII',raw)
assert (magic,version,total,typ)==(b'glTF',2,len(raw),0x4e4f534a)
gltf=json.loads(raw[20:20+size]);anims={a['name']:a for a in gltf['animations']}
assert len(anims)==29 and len(gltf['skins'][0]['joints'])==31
required='Idle Sniff Listen Scan Stretch Yawn IdleAlert IdleRelax Walk Run Stalk Circle Return Alert Shell Warning Charge Lunge Bite Recover Hit Stagger Death Respawn'.split()
assert set(required)<=anims.keys()
rig=bpy.data.objects['ScarabRig'];mesh=bpy.data.objects['Scarab']
assert len(mesh.vertex_groups)==31
assert all(abs(sum(g.weight for g in v.groups)-1.)<1e-6 for v in mesh.data.vertices)
assert len([g for g in mesh.vertex_groups if any(g.index==w.group for v in mesh.data.vertices for w in v.groups)])>=24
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
 for t in (0,.24,.35,.5,.62,.75,1):
  current(clip,t)
  for n in rig.pose.bones:
   result += [round(val,4) for row in n.matrix for val in row]
 assert all(map(math.isfinite,result))
 curves[clip]=hashlib.sha256(str(result).encode()).digest()
assert len(set(curves.values()))==29
floor={}
for clip in ['Idle','Death','Respawn','Walk','Run','Charge','Lunge','Stalk']:
 floor[clip]=[round(ground(clip,t),5) for t in (.0,.24,.35,.5,.62,.75,1)]
assert abs(floor['Death'][-1])<.02 and min(floor['Death'])>=-.035
assert all(abs(floor['Respawn'][i])<.02 for i in range(len(floor['Respawn'])))
# The torso must actually settle, not just report ground at one raised claw.
m=current('Death',1);data=m.to_mesh()
body_indices={mesh.vertex_groups[n].index for n in ('Abdomen','Thorax')}
belly=min((m.matrix_world@v.co).z for v in data.vertices if any(g.group in body_indices for g in mesh.data.vertices[v.index].groups))
assert 0<=belly<.04,belly
m.to_mesh_clear()
indices=[k['indices'] for p in gltf['meshes'] for k in p['primitives']]
tri=sum(gltf['accessors'][i]['count'] for i in indices)//3
print(json.dumps({'clips':len(anims),'joints':31,'triangles':tri,'pose_samples_finite':29*7,'unique_clip_hashes':29,'floor_samples':floor,'terminal_belly_z':round(belly,5)}))
