from pathlib import Path
import json,numpy as np
from PIL import Image,ImageDraw,ImageFont
a=Path('rendered-river-shoals/B');b=Path('rendered-river-shoals-depth/B')
r=[json.loads((x/'report.json').read_text()) for x in (a,b)]
s=[json.loads((x/'snapshot.json').read_text()) for x in (a,b)]
assert s[0]['w']==s[1]['w'] and s[0]['bank']==s[1]['bank'] and s[0]['items']==s[1]['items']
assert r[0]['geometry']['meshes']==r[1]['geometry']['meshes']
assert r[0]['shoal']['plan']==r[1]['shoal']['plan'] and r[0]['shoal']['triangles']==r[1]['shoal']['triangles']
assert not r[1]['errors']
metrics=[]
for f in r[1]['frames']:
 g=next(x for x in r[0]['frames'] if x['label']==f['label'])
 assert f['time']==g['time'] and f['lighting']==g['lighting'] and f['mode']==g['mode']
 if f['label'].startswith('bridge'):assert f['counts']==g['counts']
 for k in ('eye','target'):assert max(abs(u-v) for u,v in zip(f[k],g[k]))<.04
 p1,p2=[Image.open(x/(f['label']+'.png')).convert('RGB') for x in (a,b)]
 d=np.abs(np.asarray(p1,dtype=np.int16)-np.asarray(p2,dtype=np.int16))
 metrics.append(dict(label=f['label'],countsBefore=g['counts'],countsAfter=f['counts'],meanPixelDelta=float(d.mean()),pixelsChangedOver10=int(np.sum(np.max(d,axis=2)>10)),cpuMs=[g['cpuRenderMs'],f['cpuRenderMs']]))
 if f['label']=='bridge-day':
  w,h=p1.size;img=Image.new('RGB',(w,(h+58)*2+60),'#171b22');draw=ImageDraw.Draw(img);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',25);draw.text((20,12),'LAST CITY 181.0 LAB | River Shoals — rejected variants',font=font,fill='white')
  for j,(p,label) in enumerate(zip([p1,p2],['1.2 — terrain depth + rock mesh','1.3 — shoal-aware depth, same geometry'])):
   y=60+j*(h+58);draw.text((20,y+12),label,font=font,fill='white');img.paste(p,(0,y+58))
  img.save('rendered-river-shoals/ART-RIVER-SHOALS-1810-016-depth-comparison.jpg',quality=93)
report={'status':'REJECT both as artistic improvements; switch to independent architecture/camps while review pending','source':'6b1b87f6c4bfe66c0897cc472f4ed0a14c1d4807','sameExistingPlacementAndGeometry':True,'sameShoalPlan':True,'sameMatchedOverheadCounters':True,'thirdPersonLODVaries':True,'metrics':metrics,'errors':r[1]['errors'],'fullMatch':'not rerun for attribute-only change; prior 1.2 full pass'}
Path('river-shoals-depth-result.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
