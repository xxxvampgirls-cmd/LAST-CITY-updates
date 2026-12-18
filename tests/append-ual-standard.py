"""Append selected free UAL1 Standard actions without replacing the existing animation bank.

blender -b --factory-startup --python tests/append-ual-standard.py -- UAL1_Standard.glb arena/classic-ual.bin
Source (non-root-motion): https://quaternius.itch.io/universal-animation-library • CC0 1.0.
Unzip from archive SHA-256 cc73fc4e495b82958207316596317a3f40b9fa38065bde1027937452da537724.
"""
import bpy
import json, math, pathlib, struct, sys
from mathutils import Matrix

source, bank = map(pathlib.Path, sys.argv[sys.argv.index('--')+1:])
scene=bpy.context.scene
scene.render.fps=30
bpy.ops.import_scene.gltf(filepath=str(source.resolve()))
o=next(x for x in bpy.data.objects if x.type=='ARMATURE')
ad=o.animation_data_create()
for track in ad.nla_tracks:
    track.mute=True
c=Matrix.Rotation(-math.pi/2,3,'X')
names='pelvis spine_01 spine_03 neck_01 Head'.split()
for side in 'rl':
    names.extend(n+'_'+side for n in 'upperarm lowerarm hand thigh calf foot'.split())
parents=[-1,0,1,2,3,2,5,6,0,8,9,2,11,12,0,14,15]
def select(name):
    a=bpy.data.actions[name+'_Armature']
    ad.action=a
    if hasattr(a, 'slots') and a.slots:
        ad.action_slot=a.slots[0]
    return a
def capture(frame):
    scene.frame_set(int(frame),subframe=frame-int(frame))
    return [(c@o.pose.bones[n].matrix.to_3x3()).to_quaternion() for n in names],o.pose.bones['pelvis'].head.z

ref_action=select('Idle_Loop')
ref,h0=capture(ref_action.frame_range[0])
prev=bank.read_bytes()
n,=struct.unpack_from('<I',prev)
meta=json.loads(prev[4:4+n])
out=bytearray(prev[4+n:])
for name in ['Walk_Formal_Loop','Idle_Talking_Loop','Idle_Torch_Loop','Spell_Simple_Idle_Loop','Dance_Loop','Pistol_Reload','Sword_Attack']:
    if name in meta:
        continue
    a=select(name); start=math.floor(a.frame_range[0]);end=round(a.frame_range[1])
    frames=list(range(start,end,2))+[end]
    meta[name]=[len(out)//2,start,end]
    for f in frames:
        q,y=capture(min(float(f),a.frame_range[1]))
        world=[r@base.inverted() for r,base in zip(q,ref)]
        local=[r if p<0 else world[p].inverted()@r for r,p in zip(world,parents)]
        vals=[min(1,max(-1,(y-h0)/1.72))]+[x for r in local for x in [r.x,r.y,r.z,r.w]]
        out.extend(struct.pack('<69h',*(round(x*32767) for x in vals)))
header=json.dumps(meta).encode()
header+=b' '*(len(header)%2)
bank.write_bytes(struct.pack('<I',len(header))+header+out)
print('Verified action header:',list(meta))
