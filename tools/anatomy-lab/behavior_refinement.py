from behavior_transfer import *
if __name__=='__main__':
 src=Rig('open-rig-library/fox-reference.glb');trg=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Behavior-Lab.glb');g.j['animations']=[];meta=[]
 for name,clip,amp,a,b in [('sit_cc0_safe','Sit',.51,.65,.65),('sneak_cc0_safe','Sneak',.35,0,0),('alert_cc0','Idle Alert',.68,.20,.20)]:
  meta.append(make_motion(src,trg,g,name,clip,amp,a,b))
 g.save('Volchok-Behavior-Refinement-Uncompacted.glb');Path('behavior-refinement-metrics.json').write_text(json.dumps(meta,indent=2))
