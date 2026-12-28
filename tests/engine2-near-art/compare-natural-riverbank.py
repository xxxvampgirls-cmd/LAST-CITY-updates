from pathlib import Path
import json,math,numpy as np
from PIL import Image,ImageDraw,ImageFont
v0=Path('rendered-natural-riverbank');v=Path('rendered-natural-riverbank-v1.1');out=Path('art-riverbank-1810-013')
r={p:json.load(open(v/p/'report.json')) for p in ['off','A','B']};base=json.load(open(v0/'off'/'report.json'))
s={p:json.load(open(v/p/'snapshot.json')) for p in ['off','A','B']}
assert s['off']['w']==s['A']['w']==s['B']['w'];assert s['off']['bank']==s['A']['bank']==s['B']['bank'];assert s['off']['items']==s['A']['items']
assert [x for x in s['off']['items'] if not x['shoreToken']]==[x for x in s['B']['items'] if not x['shoreToken']]
a={x['shoreToken']:x for x in s['off']['items'] if x['shoreToken']};b={x['shoreToken']:x for x in s['B']['items'] if x['shoreToken']};assert a.keys()==b.keys()
moved=[]
for k,p in a.items():
 q=b[k];assert p['key']==q['key'] and p['h']==q['h'] and p['r']==q['r'] and p['angle']==q['angle']
 d=math.hypot(p['x']-q['x'],p['y']-q['y'])
 if d>1e-4:assert q['shoreBlocked'] and q['shoreRing'] and q['shorePathClear'];moved.append(dict(token=k,dist=d))
assert all(x['actualClear'] for x in s['B']['items'] if x['decorative'])
assert r['off']['geometry']['meshes']==r['A']['geometry']['meshes']==r['B']['geometry']['meshes']
assert all(not x['errors'] for x in r.values())
assert r['B']['full']['over'] and r['B']['full']['settled'] and r['B']['full']['rigs']==10 and r['B']['full']['passable']==3
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
metrics=[]
for label in ['bridge-day','shore-day','bridge-night','shore-third-day','shore-third-night']:
 before=v/'off'/(label+'.png') if 'third' in label else v0/'off'/(label+'.png')
 f0=next(x for x in (r['off'] if 'third' in label else base)['frames'] if x['label']==label)
 fs=[f0]+[next(x for x in r[k]['frames'] if x['label']==label) for k in ['A','B']]
 for f in fs[1:]:
  for k in ['mode','time','lighting','counts']:assert f[k]==f0[k],(label,k,f[k],f0[k])
  for k in ['eye','target']:assert max(abs(a-b) for a,b in zip(f[k],f0[k]))<.04
 imgs=[Image.open(p).convert('RGB') for p in [before,v/'A'/(label+'.png'),v/'B'/(label+'.png')]]
 wi,he=imgs[0].size;im=Image.new('RGB',(wi,(he+34)*2),'#14212a');d=ImageDraw.Draw(im)
 for i,(txt,pic) in enumerate([('BEFORE | existing Smart River Shader 1.1 B',imgs[0]),('AFTER | stationary substrate + safe asymmetric groups B',imgs[2])]):
  y=i*(he+34);d.text((12,y+5),txt,font=font,fill='white');im.paste(pic,(0,y+34))
 im.save(out/('ART-RIVERBANK-1810-013-'+label+'.jpg'),quality=92)
 metrics.append({'label':label,'counts':f0['counts'],'cpuRenderMs':{k:f['cpuRenderMs'] for k,f in zip(['off','A','B'],fs)},'intervalMs':{k:f['intervalMs'] for k,f in zip(['off','A','B'],fs)},'deltaA':float(np.abs(np.asarray(imgs[1],dtype=int)-np.asarray(imgs[0],dtype=int)).mean()),'deltaB':float(np.abs(np.asarray(imgs[2],dtype=int)-np.asarray(imgs[0],dtype=int)).mean()),'deltaGroup':float(np.abs(np.asarray(imgs[1],dtype=int)-np.asarray(imgs[2],dtype=int)).mean())})
report={'selection':'B provisional lab; stationary substrate visibly breaks edge, modest relocation only; central water still uniform; no art score','items':len(s['B']['items']),'shoreItems':len(a),'moved':moved,'nonshoreExact':True,'geometryExact':True,'strategicExact':True,'decorClear':sum(x['decorative'] for x in s['B']['items']),'nativeBridgePhysical':[x for x in r['B']['geometry']['meshes'] if x['physical']],'frames':metrics,'bake':{k:r[k]['enabled']['info']['status'].get('naturalRiverbank') for k in r},'full':r['B']['full'],'gpuTimerSupported':False,'errors':r['B']['errors']}
Path('natural-riverbank-v1.1-comparison.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
