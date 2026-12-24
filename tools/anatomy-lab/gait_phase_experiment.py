"""Research only: shift hind chains relative to front by +/- 10% of one cycle.
No anatomy, scale, or original clips changed. Export candidates, not accepted motion."""
import json,copy,sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
# same validated GLB writer from the existing local pipeline, no side effects.
exec(Path('retarget_volchok.py').read_text().split("g=GLB('Volchok-anatomical-bind.glb')")[0])
g=GLB(sys.argv[1]);j=g.j;a=next(a for a in j['animations'] if a['name']=='run');duration=max(float(g.a(s['input'])[-1,0]) for s in a['samplers'])
times=np.linspace(0,duration,int(np.ceil(duration*120))+1)
j['animations']=[a]
for shift in [-.10,.10]:
 b=copy.deepcopy(a);b['name']='run_phase_'+('advance' if shift>0 else 'delay')+'10'
 b['extras']={'lcExperiment':{'source':'run','hindPhase':shift,'status':'unreviewed research'}}
 for ch in b['channels']:
  i=ch['target']['node'];name=j['nodes'][i]['name'];path=ch['target']['path']
  if not name.startswith(('Femur.','Tibia.','Metatarsus.','HindToe.')) or path not in ('rotation','translation','scale'):continue
  sam=b['samplers'][ch['sampler']];x=g.a(sam['input']).ravel();v=g.a(sam['output'])
  t=np.clip((times+shift*duration)%duration,x[0],x[-1])
  y=Slerp(x,Rotation.from_quat(v))(t).as_quat() if path=='rotation' else np.stack([np.interp(t,x,v[:,k]) for k in range(3)],1)
  y[-1]=y[0]
  if path=='rotation':
   for k in range(1,len(y)):
    if np.dot(y[k],y[k-1])<0:y[k]*=-1
  b['samplers'].append(dict(input=g.add(times,'SCALAR',True),output=g.add(y,'VEC4' if path=='rotation' else 'VEC3'),interpolation='LINEAR'));ch['sampler']=len(b['samplers'])-1
 j['animations'].append(b)
g.save(sys.argv[2])
