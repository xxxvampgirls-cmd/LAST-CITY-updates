from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json,numpy as np
root=Path('rendered-precinct-abc');out=Path('precinct-comparison')
p=['off','A','B','C']
r={k:json.loads((root/k/'report.json').read_text()) for k in p}
snap={k:json.loads((root/k/'snapshot.json').read_text()) for k in p}
for k in p[1:]:
 for field in ['w','items','bank']:assert snap[k][field]==snap['off'][field],(k,field)
 for f,g in zip(r['off']['geometry'],r[k]['geometry']):
  assert {s:v for s,v in f.items() if s not in ['c','n']}=={s:v for s,v in g.items() if s not in ['c','n']},(k,f,g)
  if f['c']!=g['c']:assert k in ['B','C'] and f['name'].startswith('camp trim scarab')
  if f['n']!=g['n']:assert k=='C' and f['name'].startswith('camp trim scarab')
assert [x['c'] for x in r['B']['geometry']]==[x['c'] for x in r['C']['geometry']]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22)
summary={'layoutExact':True,'geometryExact':True,'changedNormals':[v['name'] for v,b in zip(r['C']['geometry'],r['off']['geometry']) if v['n']!=b['n']],'normalAudit':json.loads((root/'C'/'normal-audit.json').read_text()),'frames':[],'profileC':r['C']['enabled']['info']['status']['precinct'],'full':r['C']['full']}
for i,f in enumerate(r['off']['frames']):
 label=f['label'];frames=[r[k]['frames'][i] for k in p]
 ims=[Image.open(root/k/(label+'.png')).convert('RGB') for k in p]
 w,h=ims[0].size
 comp=Image.new('RGB',(w,(h+34)*2),'#131a21');d=ImageDraw.Draw(comp)
 for n,(k,im) in enumerate([(0,ims[0]),(3,ims[3])]):
  y=n*(h+34);d.text((10,y+4),['BEFORE | selected river C, original monument','AFTER | precinct C, corrected stone normals'] [n],font=font,fill='white');comp.paste(im,(0,y+34))
 comp.save(out/(label+'-before-after.jpg'),quality=92)
 for c in frames[1:]:
  assert c['time']==f['time'] and c['mode']==f['mode'] and c['lighting']==f['lighting']
  assert max(abs(a-b) for a,b in zip(c['eye'],f['eye']))<.04
  assert max(abs(a-b) for a,b in zip(c['target'],f['target']))<.04
  assert c['counts']==f['counts'],(label,c['counts'],f['counts'])
 summary['frames'].append({'label':label,'counts':f['counts'],'cpuRenderMs':{k:fr['cpuRenderMs'] for k,fr in zip(p,frames)},'intervalMs':{k:fr['intervalMs'] for k,fr in zip(p,frames)},'stable':{k:all(c==fr['counts'] for c in fr['countsTail']) for k,fr in zip(p,frames)}})
(out/'report-C.json').write_text(json.dumps(summary,indent=2))
print(json.dumps(summary,indent=2))
