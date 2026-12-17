"""Run in Blender with the LAST CITY Quaternius UAL library open."""
import bpy, math, json, struct, pathlib
from mathutils import Matrix
o=bpy.data.objects['Armature']
o.animation_data_create()
C=Matrix.Rotation(-math.pi/2,3,'X')
names='pelvis spine_01 spine_03 neck_01 Head'.split()
for side in ['r','l']:
    names.extend(n+'_'+side for n in 'upperarm lowerarm hand thigh calf foot'.split())
parents=[-1,0,1,2,3,2,5,6,0,8,9,2,11,12,0,14,15]
out=bytearray()
clips={}
for name in 'Idle_Loop Walk_Fwd_Loop Jog_Fwd_Loop Sprint_Loop Punch_Cross Punch_Jab Kick OverhandThrow Spell_Double_Enter Spell_Double_Shoot_Loop Spell_Simple_Shoot Pistol_Idle_Loop Pistol_Shoot Bow_Shoot Sword_Attack_Standing Sword_Heavy_A Hit_Chest Hit_Stomach Hit_Knockback Death01 Death02 Crouch_Exit Turn90_L Turn90_R Roll Dodge_Left Dodge_Right Sword_Block Sword_GroundPound_RM Sword_Heavy_B Sword_Heavy_C Sword_Heavy_D Sword_Idle'.split():
    a=bpy.data.actions[name]
    o.animation_data.action=a
    # Imported FBX clips use different armature slot identifiers in Blender 4.5.
    if hasattr(a,'slots') and len(a.slots):
        o.animation_data.action_slot=a.slots[0]
        assert o.animation_data.action_slot == a.slots[0], name
    start,end=map(int,a.frame_range)
    frames=sorted(set(range(start,end,2))|{end})
    clips[name]=[len(out)//2,frames[0],frames[-1]]
    for f in frames:
        bpy.context.scene.frame_set(f)
        q=[(C@o.pose.bones[n].matrix.to_3x3()).to_quaternion() for n in names]
        height=o.pose.bones['pelvis'].head.z
        if not out:ref=q;h0=height
        world=[r@base.inverted() for r,base in zip(q,ref)]
        local=[r if p<0 else world[p].inverted()@r for r,p in zip(world,parents)]
        vals=[min(1,max(-1,(height-h0)/1.72))]+[x for r in local for x in [r.x,r.y,r.z,r.w]]
        out.extend(struct.pack('<69h',*(round(x*32767) for x in vals)))
header=json.dumps(clips).encode()
header+=b' '*(len(header)%2)
(pathlib.Path(__file__).resolve().parents[1]/'arena'/'classic-ual.bin').write_bytes(struct.pack('<I',len(header))+header+out)
print(len(out),len(clips))
