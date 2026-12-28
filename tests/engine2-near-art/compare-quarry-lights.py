from pathlib import Path
import json, numpy as np
from PIL import Image,ImageDraw,ImageFont
roots={'off':Path('rendered-smart-ground/B'),'regular':Path('rendered-quarry-lights/B'),'wide':Path('rendered-quarry-lights-wide/B')}
r={k:json.loads((p/'report.json').read_text()) for k,p in roots.items()};s={k:json.loads((p/'snapshot.json').read_text()) for k,p in roots.items()}
assert all(s['off']['w']==x['w'] and s['off']['items']==x['items'] and s['off']['bank']==x['bank'] and s['off']['palette']==x['palette'] for x in s.values())
assert r['off']['geometry']['meshes']==r['regular']['geometry']['meshes']==r['wide']['geometry']['meshes']
for k in ('regular','wide'):
 assert not r[k]['errors'];assert r[k]['ground']['active'] and r[k]['ground']['mode']=='B'
 for f in r[k]['lightAudit']:
  assert len(f['plans'])==2 and f['sceneLightCount']==3 and f['pool']['count']==74 and f['pool']['triangles']==7104 and f['sourceTriangles']==8
  if '-night' in f['label']:assert f['enabled'] and f['pool']['enabled'] and f['lightCount']>f['baseVisible']
  else:assert not f['enabled'] and not f['pool']['enabled']
  for p in f['plans']:
   sites=r[k]['kit']['sites'];lp=next(q for x in sites for q in x['landmarkPlan'] if q['kind']=='lamp' and abs(q['x']-p['x'])<.01)
   assert all(abs(lp[a]-p[a])<1e-7 for a in ('x','y','z','height','radius','angle','squash'))
stats=[]
for label in ('quarry-day','quarry-night','quarry-lamp-night'):
 vals={}
 for k in roots:
  f=next((x for x in r[k]['frames'] if x['label']==label),None)
  if f:vals[k]=f
 base=vals.get('off',vals['regular'])
 for k,f in vals.items():
  assert f['time']==base['time'] and f['lighting']==base['lighting'] and f['mode']==base['mode']
  for a in ('eye','target'):assert max(abs(x-y) for x,y in zip(f[a],base[a]))<.04
  if label=='quarry-day':assert f['counts']==base['counts']
 stats.append({'label':label,'counts':{k:f['counts'] for k,f in vals.items()},'CPUms':{k:f['cpuRenderMs'] for k,f in vals.items()}})
summary={'status':'regular local warm windows + standard pool provisional; wide ground pool rejected as terrain-clipped yellow patch','source':'82616c07903168f6b0b682a169056ce28dfd16a0','originalLayoutAndGeometryExact':True,'stats':stats,'audits':{k:r[k]['lightAudit'] for k in ('regular','wide')},'gpuTimerSupported':False,'fullMatch':'not repeated for night-only rendering, previous exact ground B full pass'}
Path('quarry-lights-comparison.json').write_text(json.dumps(summary,indent=2));print(json.dumps(stats,indent=2))
out=Path('art-quarry-lights-1810-019');font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',23);head=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',25)
for label,title,variants,names in [('quarry-night','Карьер — окно фонаря ночью',('off','regular'),('ДО — тёмное окно','ПОСЛЕ — тёплое окно, обычный световой ореол')),('quarry-lamp-night','Сравнение радиуса светового пятна',('regular','wide'),('Обычный радиус 39 — выбираю для лаборатории','Расширенный 60.8 — отклонён'))]:
 imgs=[Image.open(roots[k]/(label+'.png')).convert('RGB') for k in variants];w,h=imgs[0].size;gap=50
 im=Image.new('RGB',(w,80+2*(h+gap)),'#171b22');d=ImageDraw.Draw(im);d.text((22,10),'LAST CITY 181.0 LAB | '+title,font=head,fill='white');d.text((22,44),'Реальные кадры, одинаковая камера и освещение.',font=font,fill='#b8c5d6')
 for j,(name,img) in enumerate(zip(names,imgs)):
  y=80+j*(h+gap);d.text((22,y+8),name,font=font,fill='#e6edf5');im.paste(img,(0,y+gap))
 im.save(out/('ART-QUARRY-LIGHTS-1810-019-'+label+'.jpg'),quality=93,subsampling=0)
# native mirror night and asset crop actual screenshot, no fake model.
pic=Image.open(roots['regular']/'quarry-mirror-night.png').convert('RGB');pic.save(out/'ART-QUARRY-LIGHTS-1810-019-mirror.jpg',quality=93)
crop=Image.open(roots['regular']/'quarry-lamp-night.png').convert('RGB').crop((520,170,690,285)).resize((680,460),Image.Resampling.NEAREST)
crop.save(out/'ART-QUARRY-LIGHTS-1810-019-lamp-crop.jpg',quality=95,subsampling=0)
