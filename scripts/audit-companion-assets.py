"""Read-only companion asset batch audit using Blender, no exports or asset edits.
Usage: blender -b --factory-startup -t 2 --python scripts/audit-companion-assets.py -- arena/classic/companions /tmp/pet-assets.json
Reports LOD1 mesh/skin stats and 13 sampled bounds for each authored action.
This is an asset-level screening step, not proof of in-game animation quality.
"""
import bpy, json, math, sys, time
from pathlib import Path
root=Path(sys.argv[sys.argv.index('--')+1])
out=Path(sys.argv[sys.argv.index('--')+2])
out.parent.mkdir(parents=True,exist_ok=True)
results=[]
for path in sorted(root.glob('*.glb')):
 start=time.monotonic()
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
 scene=bpy.context.scene
 arm=[o for o in scene.objects if o.type=='ARMATURE']
 meshes=[o for o in scene.objects if o.type=='MESH']
 lod=[o for o in meshes if 'LOD1' in o.name] or [o for o in meshes if 'LOD0' in o.name] or meshes
 result={'asset':path.name,'bytes':path.stat().st_size,'armatures':len(arm),'bones':sum(len(o.data.bones) for o in arm),'meshes':len(lod),'triangles':0,'weights':{'unbound':0,'badSum':0,'vertices':0},'actions':[]}
 for o in lod:
  o.data.calc_loop_triangles();result['triangles']+=len(o.data.loop_triangles)
  if any(m.type=='ARMATURE' for m in o.modifiers):
   for v in o.data.vertices:
    w=sum(g.weight for g in v.groups);result['weights']['vertices']+=1
    if not v.groups: result['weights']['unbound']+=1
    elif abs(w-1)>.02:result['weights']['badSum']+=1
 def bounds():
  dg=bpy.context.evaluated_depsgraph_get()
  lo,hi=math.inf,-math.inf
  for o in lod:
   ev=o.evaluated_get(dg);m=ev.to_mesh()
   for v in m.vertices:
    z=(ev.matrix_world@v.co).z;lo=min(lo,z);hi=max(hi,z)
   ev.to_mesh_clear()
  return lo,hi
 # Keep authored actions untouched; temporarily select each action in memory.
 for a in arm:
  a.animation_data_create()
  for tr in a.animation_data.nla_tracks:tr.mute=True
  a.animation_data.action=None
 scene.frame_set(0);rest=bounds();result['rest']=rest
 for action in list(bpy.data.actions):
  name=action.name
  target=next((a for a in arm if a.name in name),arm[0] if len(arm)==1 else None)
  item={'name':name,'frameRange':list(action.frame_range),'channels':len(action.fcurves)}
  if target and any('pose.bones' in f.data_path for f in action.fcurves):
   try:
    target.animation_data.action=action
    begin,end=action.frame_range
    floors=[];tops=[]
    for k in range(13):
     frame=begin+(end-begin)*k/12
     scene.frame_set(math.floor(frame),subframe=frame-math.floor(frame));lo,hi=bounds();floors.append(lo);tops.append(hi)
    item.update(minFloor=min(floors),maxFloor=max(floors),maxTop=max(tops),floorRange=max(floors)-min(floors),samples=len(floors))
   except Exception as e:item['error']=str(e)
   finally:target.animation_data.action=None
  result['actions'].append(item)
 result['seconds']=round(time.monotonic()-start,3)
 results.append(result)
 print('AUDIT',json.dumps({k:v for k,v in result.items() if k!='actions'}), 'actions',len(result['actions']),flush=True)
 out.write_text(json.dumps(results,indent=2))
