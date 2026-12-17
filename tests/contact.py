import bpy
o=bpy.data.objects['Armature']
o.animation_data_create()
for n in 'Punch_Cross Punch_Jab Kick OverhandThrow Spell_Double_Shoot_Loop Spell_Simple_Shoot Pistol_Shoot Sword_Attack_Standing Sword_Heavy_A'.split():
 a=bpy.data.actions[n];o.animation_data.action=a;o.animation_data.action_slot=a.slots[0]
 lo,hi=map(int,a.frame_range)
 values=[]
 for f in range(lo,hi+1):
  t=(f-lo)/(hi-lo)
  if not .15<=t<=.8:continue
  bpy.context.scene.frame_set(f)
  values.append((max(-o.pose.bones[b].head.y for b in (['foot_r','foot_l'] if n=='Kick' else ['hand_r','hand_l'])),t))
 print(n,round(max(values)[1],3))
