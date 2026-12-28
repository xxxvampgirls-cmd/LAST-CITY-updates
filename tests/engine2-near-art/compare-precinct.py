from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageChops
import json,numpy as np
root=Path('rendered-precinct-abc')
out=Path('precinct-comparison');out.mkdir(exist_ok=True)
profiles=['off','A','B']
r={k:json.loads((root/k/'report.json').read_text()) for k in profiles}
snap={k:json.loads((root/k/'snapshot.json').read_text()) for k in profiles}
for k in ['A','B']:
 for field in ['w','items','bank']:
  assert snap[k][field]==snap['off'][field],(k,field)
 for f,g in zip(r['off']['geometry'],r[k]['geometry']):
  assert {s:v for s,v in f.items() if s!='c'}=={s:v for s,v in g.items() if s!='c'},(k,f,g)
  if f['c']!=g['c']:assert k=='B' and f['name'].startswith('camp trim scarab'),(k,f['name'])
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
summary={'layoutExact':True,'geometryExact':True,'changedColors':{k:[v['name'] for v,b in zip(r[k]['geometry'],r['off']['geometry']) if v['c']!=b['c']] for k in profiles},'profiles':{},'frames':[]}
for k in profiles:summary['profiles'][k]=r[k]['enabled']['info']['status'].get('precinct')
for i,f in enumerate(r['off']['frames']):
 label=f['label'];frames=[r[k]['frames'][i] for k in profiles]
 ims=[Image.open(root/k/(label+'.png')).convert('RGB') for k in profiles]
 w,h=ims[0].size
 outimg=Image.new('RGB',(w,(h+34)*3),'#131a21');d=ImageDraw.Draw(outimg)
 for ix,(k,im) in enumerate(zip(profiles,ims)):
  y=ix*(h+34);d.text((12,y+4),{'off':'C | control','A':'A | soil and moss contact','B':'B | richer contact + stone tint'}[k],font=font,fill='white');outimg.paste(im,(0,y+34))
 outimg.save(out/(label+'.jpg'),quality=91)
 # Cameras and lighting exact within floating interpolation tolerance.
 for c in frames[1:]:
  assert c['time']==f['time'] and c['mode']==f['mode'] and c['lighting']==f['lighting']
  assert max(abs(a-b) for a,b in zip(c['eye'],f['eye']))<.04,(label,'eye')
  assert max(abs(a-b) for a,b in zip(c['target'],f['target']))<.04,(label,'target')
 changed={k:float(np.mean(np.abs(np.asarray(im,dtype=float)-np.asarray(ims[0],dtype=float)))) for k,im in zip(profiles,ims)}
 summary['frames'].append({'label':label,'counts':{k:fr['counts'] for k,fr in zip(profiles,frames)},'cpuRenderMs':{k:fr['cpuRenderMs'] for k,fr in zip(profiles,frames)},'intervalMs':{k:fr['intervalMs'] for k,fr in zip(profiles,frames)},'meanPixelAbs':changed,'stable':{k:all(c==fr['counts'] for c in fr['countsTail']) for k,fr in zip(profiles,frames)}})
summary['full']=r['B']['full']
(out/'report.json').write_text(json.dumps(summary,indent=2))
print(json.dumps(summary,indent=2))
