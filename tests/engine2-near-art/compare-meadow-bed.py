from pathlib import Path
import json, numpy as np
from PIL import Image
root=Path('rendered-meadow-bed');profiles=['off','A','B','C']
r={p:json.loads((root/p/'report.json').read_text()) for p in profiles}
s={p:json.loads((root/p/'snapshot.json').read_text()) for p in profiles}
for p in profiles[1:]:
 for field in ['items','bank','w']:assert s[p][field]==s['off'][field],(p,field)
 assert r[p]['geometry']==r['off']['geometry']
out={'selection':'off (previous precinct C retained); A/B local subtle, C softens terrain and costs extra startup; no production change','geometryExact':True,'placementsExact':True,'frames':[],'bake':{k:{'bed':r[k]['enabled']['info']['status'].get('meadowBed'),'worker':r[k]['enabled']['info']['status']['worker']} for k in profiles}}
for i,f in enumerate(r['off']['frames']):
 row=[r[p]['frames'][i] for p in profiles]
 for a in row[1:]:
  assert a['time']==f['time'] and a['mode']==f['mode'] and a['lighting']==f['lighting'] and a['counts']==f['counts']
  assert max(abs(x-y) for x,y in zip(a['eye'],f['eye']))<.04
  assert max(abs(x-y) for x,y in zip(a['target'],f['target']))<.04
 images=[np.asarray(Image.open(root/p/(f['label']+'.png')).convert('RGB'),dtype=np.int16) for p in profiles]
 out['frames'].append({'label':f['label'],'counts':f['counts'],'cpuRenderMs':{p:a['cpuRenderMs'] for p,a in zip(profiles,row)},'intervalMs':{p:a['intervalMs'] for p,a in zip(profiles,row)},'meanAbsRgbDelta':{p:round(float(np.abs(a-images[0]).mean()),3) for p,a in zip(profiles,images)}})
Path('meadow-bed-comparison.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out,indent=2))
