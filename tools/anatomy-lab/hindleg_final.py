from donor_motion import *
from husky_transitions import transition
base=Rig('Volchok-Anatomy-v4-Review.glb');r=Rig('Volchok-Hindleg-Safe-Lab.glb');g=GLB('Volchok-Hindleg-Safe-Lab.glb')
run='run_husky_adaptive_foreleg_safe_soft_hind_safe';jump='jump_husky_adaptive_foreleg_clear_soft_hind_safe';land='land_husky_source_arc_foreleg_safe_soft_hind_safe';rows=[transition(g,base,r,s,base if e=='idle' else r,e,d) for s,e,d in [(run,jump,.16),(jump,run,.16),(run,land,.16),(land,'idle',.30)]]
g.save('Volchok-Hindleg-Final-Uncompacted.glb');Path('hindleg-transition-metrics.json').write_text(json.dumps(rows,indent=2));g.j['animations']=[a for a in g.j['animations'] if '_to_'in a['name']];g.save('Volchok-Hindleg-Transitions-Only.glb')
