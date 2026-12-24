"""Assemble the front-limb repair candidates and exact linked transitions."""
from donor_motion import *
from behavior_transitions import append_clip
from husky_transitions import transition
base=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Foreleg-Separation-Lab.glb')
for file in ['Volchok-Foreleg-Soft-Lab.glb','Volchok-Foreleg-Run-Soft-Lab.glb']:
 r=Rig(file)
 for a in r.j['animations']:append_clip(g,r.g,a)
g.save('Volchok-Foreleg-Combined-Uncompacted.glb');fit=Rig('Volchok-Foreleg-Combined-Uncompacted.glb')
run='run_husky_adaptive_foreleg_safe_soft';jump='jump_husky_adaptive_foreleg_clear_soft';land='land_husky_source_arc_foreleg_safe_soft'
rows=[transition(g,base,fit,s,base if e=='idle' else fit,e,d) for s,e,d in [(run,jump,.16),(jump,run,.16),(run,land,.16),(land,'idle',.30)]]
g.save('Volchok-Foreleg-Final-Uncompacted.glb');Path('foreleg-transition-metrics.json').write_text(json.dumps(rows,indent=2));g.j['animations']=[a for a in g.j['animations'] if '_to_'in a['name']];g.save('Volchok-Foreleg-Transitions-Only.glb')
