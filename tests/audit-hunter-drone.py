"""blender -b -t 4 hunterdrone.blend --python-exit-code 1 --python audit_hunterdrone.py"""
import bpy,hashlib,struct,json,math
from pathlib import Path
d=Path(__file__).parent;raw=(d/'hunterdrone.glb').read_bytes()
magic,version,total,size,typ=struct.unpack_from('<4sIIII',raw)
assert (magic,version,total,typ)==(b'glTF',2,len(raw),0x4e4f534a)
g=json.loads(raw[20:20+size]);a={q['name']:q for q in g['animations']}
assert len(a)==28 and len(g['skins'][0]['joints'])==25,(len(a),len(g['skins'][0]['joints']))
need='Idle Hover Scan Walk Run Warning Discharge Lunge Recover Hit Stagger Death Respawn Fly_Orbit'.split();assert set(need)<=a.keys()
rig=bpy.data.objects['HunterDroneRig'];mesh=bpy.data.objects['HunterDrone'];scene=bpy.context.scene
assert len(mesh.vertex_groups)==25 and all(abs(sum(w.weight for w in v.groups)-1)<1e-6 for v in mesh.data.vertices)
def seek(clip,t):
 ac=bpy.data.actions[clip];rig.animation_data.action=ac
 x=ac.frame_range.y*t;scene.frame_set(int(x),subframe=x%1)
 return mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
def floor(clip,t):
 o=seek(clip,t);m=o.to_mesh();z=min((o.matrix_world@v.co).z for v in m.vertices);o.to_mesh_clear();return round(z,5)
data={};floorV={}
for clip in a:
 q=[]
 for t in [0,.18,.32,.43,.55,.64,.79,1]:
  seek(clip,t)
  for b in rig.pose.bones:q.extend(round(v,4) for r in b.matrix for v in r)
 assert all(map(math.isfinite,q))
 data[clip]=hashlib.sha256(str(q).encode()).digest()
 floorV[clip]=[floor(clip,t) for t in [0,.23,.4,.55,.64,.8,1]]
assert len(set(data.values()))==len(a)
assert min(min(f) for f in floorV.values())>-.02,floorV
assert floorV['Death'][-1]<.02 and max(floorV['Idle'])<.043
assert min(floorV['Hover'])>.20,floorV['Hover']
seek('Discharge',.55);assert rig.pose.bones['Lens'].scale.x>1.22
o=seek('Death',1);m=o.to_mesh();core=[(o.matrix_world@v.co).z for v in m.vertices if any(mesh.vertex_groups[w.group].name=='Core' for w in mesh.data.vertices[v.index].groups)]
belly=round(min(core),5);o.to_mesh_clear()
tri=sum(g['accessors'][p['indices']]['count'] for x in g['meshes'] for p in x['primitives'])//3
print(json.dumps({'clips':len(a),'joints':25,'triangles':tri,'finite_poses':len(a)*8,'distinct_pose_signatures':len(set(data.values())),'floor_samples':{k:floorV[k] for k in need},'terminal_chassis_z':belly}))
