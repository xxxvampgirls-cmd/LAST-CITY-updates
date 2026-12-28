from pathlib import Path
import json
from PIL import Image,ImageDraw,ImageFont
a=Path('rendered-focal-bridge/B');b=Path('rendered-river-shoals/B')
r=[json.loads((x/'report.json').read_text()) for x in (a,b)]
s=[json.loads((x/'snapshot.json').read_text()) for x in (a,b)]
assert s[0]['w']==s[1]['w'] and s[0]['bank']==s[1]['bank'] and s[0]['items']==s[1]['items']
assert r[0]['geometry']['meshes']==r[1]['geometry']['meshes']
q=r[1]['shoal'];assert q['drawMesh']==1 and q['triangles']<=3400 and not q['worldCollision'] and not q['pickable']
assert all(x['clear'] and (not x['submerged'] or x['y']+x['height']<=-.8) for x in q['plan'])
assert not r[1]['errors'] 
assert r[1]['full']['over'] and r[1]['full']['settled'] and r[1]['full']['rigs']==10 and r[1]['full']['passable']==3
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
header=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',27)
out=Path('rendered-river-shoals');metrics=[]
for x,y in zip(r[0]['frames'],r[1]['frames']):
 label=x['label'];assert label==y['label'] and x['time']==y['time'] and x['mode']==y['mode'] and x['lighting']==y['lighting']
 for k in ('eye','target'):assert max(abs(u-v) for u,v in zip(x[k],y[k]))<.04
 assert x['counts'][2]==y['counts'][2]
 metrics.append({'label':label,'before':x['counts'],'after':y['counts'],'cpuMs':[x['cpuRenderMs'],y['cpuRenderMs']],'intervalMs':[x['intervalMs'],y['intervalMs']],'heap':[x['heap'],y['heap']]})
 if label=='bridge-motion':continue
 pics=[Image.open(z/(label+'.png')).convert('RGB') for z in (a,b)];w,h=pics[0].size;gap=55
 im=Image.new('RGB',(w,90+2*(h+gap)),'#171b22');d=ImageDraw.Draw(im)
 d.text((22,13),'LAST CITY 181.0 LAB | River Shoals 1.2',font=header,fill='white')
 d.text((22,52),'Реальные кадры; одинаковая камера и освещение.',font=font,fill='#b8c5d6')
 for i,(name,pic) in enumerate(zip(['ДО — Focal Bridge 1.0 B','ПОСЛЕ — объёмные каменные мелководья (эксперимент)'],pics)):
  y=90+i*(h+gap);d.text((22,y+10),name,font=font,fill='#e6edf5');im.paste(pic,(0,y+gap))
 im.save(out/('ART-RIVER-SHOALS-1810-016-'+label+'.jpg'),quality=93,subsampling=0)
summary={'selection':'lab; actual visual assessment pending','source':'934dc9b3dd344ac9441d6b789406d5b0ea3f840f','existingPlacementStrategicPhysicalExact':True,'shoals':q,'groups':len(set(x['group'] for x in q['plan'])),'submerged':sum(x['submerged'] for x in q['plan']),'metrics':metrics,'full':r[1]['full'],'gpuTimerSupported':False}
Path('river-shoals-v1.2-comparison.json').write_text(json.dumps(summary,indent=2))
print(json.dumps({k:v for k,v in summary.items() if k!='shoals'},indent=2))
