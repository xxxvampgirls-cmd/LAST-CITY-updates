"""Bake selected free Quaternius UAL2 Standard motions into the Classic bank.
Blender 4.3+, both non-root-motion GLBs, CC0 1.0:
blender -b --factory-startup --python-exit-code 1 --python tests/append-ual2-standard.py -- UAL1_Standard.glb UAL2_Standard.glb arena/classic-ual.bin
Use the same UAL1 first-idle rest reference as the existing Classic bank.
"""
import bpy
import json, math, pathlib, struct, sys
from mathutils import Matrix

source1, source2, bank = map(pathlib.Path, sys.argv[sys.argv.index('--')+1:])
scene=bpy.context.scene
scene.render.fps=30
def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps=30
    bpy.ops.import_scene.gltf(filepath=str(path.resolve()))
    scene=bpy.context.scene
    o=next(x for x in bpy.data.objects if x.type=='ARMATURE')
    ad=o.animation_data_create()
    for track in ad.nla_tracks:
        track.mute=True
    return scene,o,ad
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

scene,o,ad=load(source1)
ref_action=select('Idle_Loop')
ref,h0=capture(ref_action.frame_range[0])
scene,o,ad=load(source2)
prev=bank.read_bytes()
n,=struct.unpack_from('<I',prev)
meta=json.loads(prev[4:4+n])
out=bytearray(prev[4+n:])
for name in [
    'Idle_FoldArms_Loop','Idle_Lantern_Loop','Idle_Shield_Loop','Idle_Shield_Break',
    'Yes','Walk_Carry_Loop','Melee_Hook','Melee_Hook_Rec',
    'Sword_Regular_A','Sword_Regular_B','Sword_Regular_C','Sword_Regular_Combo',
    'Sword_Heavy_Combo','Sword_Dash','TreeChopping_Loop',
    'NinjaJump_Start','NinjaJump_Idle_Loop','NinjaJump_Land',
    'Shield_Dash','Shield_OneShot','Slide_Start','Slide_Loop','Slide_Exit','LayToIdle',
]:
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
