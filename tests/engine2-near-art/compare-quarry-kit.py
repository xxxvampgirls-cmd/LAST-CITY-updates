from pathlib import Path
import json,math
from PIL import Image,ImageDraw,ImageFont
p=Path('rendered-quarry-kit');r={v:json.loads((p/v/'report.json').read_text()) for v in ('off','A','B','C')}
s={v:json.loads((p/v/'snapshot.json').read_text()) for v in r}
control=Path('rendered-quarry-focal-control/off');third=json.loads((control/'report.json').read_text());thirds=json.loads((control/'snapshot.json').read_text())
assert all(s['off']['w']==x['w'] and s['off']['bank']==x['bank'] and s['off']['items']==x['items'] for x in [*s.values(),thirds])
def meshmap(v):return {(x['name'],i):x for i,x in enumerate(v['geometry']['meshes'])}
# Stable original mesh list: only both golem floors and trim change.
a=meshmap(r['off'])
for k in ('A','B','C'):
 b=meshmap(r[k]);assert a.keys()==b.keys()
 for key,g in a.items():
  if 'energygolem' not in g['name']:assert b[key]==g,(k,g['name'])
  elif k=='A':
   z=b[key];assert {f:v for f,v in g.items() if f!='uv'}=={f:v for f,v in z.items() if f!='uv'}
assert all(not q['errors'] for q in [*r.values(),third])
assert all(q['full']['over'] and q['full']['settled'] and q['full']['rigs']==10 and q['full']['passable']==3 for q in (r['B'],r['C']))
for site in r['C']['kit']['sites']:
 a0=site['anchor'];assert all(math.hypot(p['x']-a0['x'],p['z']-a0['y'])+p['radius']<=a0['r']+.05 for p in site['plan']+site['landmarkPlan'])
 assert not site['collision'] and not site['pickable'] and site['texture']=='Nature preview / rock'
 assert site['floorTriangles']==263 and site['trimTriangles']==978
metrics=[]
for label in ('quarry-day','quarry-night','quarry-mirror','quarry-context','quarry-focal-third-day','quarry-focal-third-night'):
 vals={}
 for k in r:
  if 'focal-third' in label and k in ('A','B'):continue
  q=third if 'focal-third' in label and k=='off' else r[k]
  vals[k]=next(f for f in q['frames'] if f['label']==label)
 base=vals['off']
 for k,f in vals.items():
  assert f['time']==base['time'] and f['mode']==base['mode'] and f['lighting']==base['lighting']
  for n in ('eye','target'):assert max(abs(x-y) for x,y in zip(f[n],base[n]))<.04
  assert f['counts'][0]==base['counts'][0]
  if not 'focal-third' in label:assert f['counts'][2]==base['counts'][2]
  if k=='A':assert f['counts']==base['counts']
 metrics.append({'label':label,'counts':{k:v['counts'] for k,v in vals.items()},'cpuMs':{k:v['cpuRenderMs'] for k,v in vals.items()},'intervalMs':{k:v['intervalMs'] for k,v in vals.items()},'heap':{k:v['heap'] for k,v in vals.items()}})
out=Path('art-quarry-1810-017');font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24);head=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',27)
for label,title in [('quarry-focal-third-day','Карьер — вид от третьего лица'),('quarry-focal-third-night','Карьер — ночной вид от третьего лица')]:
 imgs=[Image.open(d/(label+'.png')).convert('RGB') for d in (control,p/'C')];w,h=imgs[0].size;gap=55
 im=Image.new('RGB',(w,90+2*(h+gap)),'#171b22');d=ImageDraw.Draw(im);d.text((22,13),'LAST CITY 181.0 LAB | '+title,font=head,fill='white');d.text((22,52),'Реальные кадры, одинаковая камера и свет.',font=font,fill='#b8c5d6')
 for j,(name,img) in enumerate(zip(['ДО — исходная площадка','ПОСЛЕ — вариант C (эксперимент)'],imgs)):
  y=90+j*(h+gap);d.text((22,y+10),name,font=font,fill='#e6edf5');im.paste(img,(0,y+gap))
 im.save(out/('ART-QUARRY-1810-017-'+label+'.jpg'),quality=93,subsampling=0)
# Crop only the actual pixel region of authored camp from all four matched day frames.
crops=[Image.open(p/k/'quarry-day.png').convert('RGB').crop((445,177,800,447)) for k in r]
w,h=crops[0].size;im=Image.new('RGB',(w*2,(h+42)*2),'#171b22');d=ImageDraw.Draw(im)
for i,(k,img) in enumerate(zip(['OFF | original','A | texture only','B | shaped stone kit','C | joined landmark'],crops)):
 x=(i%2)*w;y=(i//2)*(h+42);d.text((x+8,y+8),k,font=font,fill='white');im.paste(img,(x,y+42))
im.save(out/'ART-QUARRY-1810-017-variants.jpg',quality=95,subsampling=0)
summary={'status':'C provisional lab only, not final art','source':'9f1ec06221d3fca98fbe833deb377bbb6e9ec4db','sameStrategicBankDecor':True,'objects':len(s['C']['items']),'unaffectedMeshExact':True,'overheadSameDrawTextureCounts':True,'thirdSameDrawButDifferentTextureResidency':True,'metrics':metrics,'stats':{k:{'sites':q['kit']['sites'],'bootMs':q['enabled']['wallMs'],'apron':q['enabled']['info']['status'].get('quarryApron'),'terrace':q['enabled']['info']['status'].get('quarryTerrace'),'full':q['full']} for k,q in r.items()},'gpuTimerSupported':False}
Path('quarry-kit-comparison.json').write_text(json.dumps(summary,indent=2))
print(json.dumps(metrics,indent=2))
