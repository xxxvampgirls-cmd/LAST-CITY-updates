from pathlib import Path
import json,numpy as np
from PIL import Image,ImageDraw,ImageFont
v=Path('rendered-smart-ruins-pilot');t=Path('rendered-smart-ruins-trim-pilot/strong');out=Path('art-smart-ruins-1810-014')
profiles=['off','light','medium','strong','strong-trim']
roots={p:v/p for p in profiles[:-1]};roots['strong-trim']=t
r={p:json.load(open(root/'report.json')) for p,root in roots.items()}
s={p:json.load(open(root/'snapshot.json')) for p,root in roots.items()}
a=s['off'];normalize=lambda z:{**z,'key':z['key'].replace('ruin-smart','ruin')}
key=lambda q:(round(q['x'],6),round(q['y'],6),q['key'])
for p in profiles[1:]:
 b=s[p];assert a['w']==b['w'] and a['bank']==b['bank'];assert sorted(a['items'],key=key)==sorted([normalize(q) for q in b['items']],key=key);assert len([q for q in b['items'] if q['key']=='ruin-smart'])==1;assert not r[p]['errors']
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20);g=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
for label in ['ruin-overhead','ruin-night','ruin-third']:
 fs=[next(z for z in r[p]['frames'] if z['label']==label) for p in profiles];base=fs[0]
 for z in fs[1:]:
  for k in ['time','mode','lighting']:assert z[k]==base[k]
  for k in ['eye','target']:assert max(abs(x-y) for x,y in zip(z[k],base[k]))<.04
 aa=Image.open(roots['off']/(label+'.png')).convert('RGB');bb=Image.open(t/(label+'.png')).convert('RGB');w,h=aa.size;res=Image.new('RGB',(w,2*(h+34)),'#15232b');d=ImageDraw.Draw(res)
 for j,(txt,img) in enumerate([('BEFORE | existing placeholder ruin',aa),('LAB | House1 strong damage + existing trim atlas',bb)]):
  y=j*(h+34);d.text((10,y+5),txt,font=f,fill='white');res.paste(img,(0,y+34))
 res.save(out/('ART-SMART-RUINS-1810-014-'+label+'.jpg'),quality=92)
# Neutral *asset* preview, not game proof: rendered actual exported geometry with Blender Workbench.
w,h=660,540;res=Image.new('RGB',(w*2,(h+35)*2),'#15232b');d=ImageDraw.Draw(res)
for j,(p,txt) in enumerate([('original','SOURCE RUIN'),('light','LIGHT DAMAGE'),('medium','MEDIUM DAMAGE'),('strong','STRONG DAMAGE')]):
 x=(j%2)*w;y=(j//2)*(h+35);d.text((x+12,y+5),txt,font=g,fill='white');res.paste(Image.open(out/('neutral-'+p+'.png')).convert('RGB'),(x,y+35))
res.save(out/'ART-SMART-RUINS-1810-014-neutral-models.jpg',quality=92)
# Actual pixel crops at identical coordinates, magnified, not generated.
res=Image.new('RGB',(4*330,280),'#15232b');d=ImageDraw.Draw(res)
for j,(p,txt) in enumerate([('off','BEFORE'),('light','LIGHT'),('medium','MEDIUM'),('strong-trim','STRONG + TRIM')]):
 a0=Image.open(roots[p]/'ruin-overhead.png').convert('RGB').crop((500,116,696,296)).resize((310,230),Image.Resampling.LANCZOS);d.text((j*330+10,8),txt,font=f,fill='white');res.paste(a0,(j*330+10,38))
res.save(out/'ART-SMART-RUINS-1810-014-shape-levels.jpg',quality=93)
assert r['strong-trim']['full']['over'] and r['strong-trim']['full']['settled'] and r['strong-trim']['full']['rigs']==10 and r['strong-trim']['full']['passable']==3
report={'selection':'strong + neutral trim provisional lab; real coherent reconstruction, roof still too clean and protruding rafters; moss/base story and art signoff pending','layoutExactExceptOneAssetKey':True,'worldAndBankExact':True,'geometryByProfile':{p:r[p]['geometry'] for p in profiles},'frames':{p:[{k:z[k] for k in ['label','counts','countsTail','cpuRenderMs','intervalMs','gpuTimerSupported','heap']} for z in r[p]['frames']] for p in profiles},'full':r['strong-trim']['full'],'trim':r['strong-trim']['trim'],'errors':r['strong-trim']['errors'],'startWallMs':{p:r[p]['enabled']['wallMs'] for p in profiles}}
Path('smart-ruins-native-comparison.json').write_text(json.dumps(report,indent=2));print(json.dumps({'geometry':report['geometryByProfile'],'full':report['full'],'trim':report['trim']},indent=2))
