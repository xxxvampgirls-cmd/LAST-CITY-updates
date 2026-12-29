from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,collections,math
root=Path('rendered-integrated-nature')
data={p:json.load(open(root/p/'snapshot.json')) for p in 'ABD'}
reports={p:json.load(open(root/p/'report.json')) for p in 'ABD'}
a,b,c=[data[p] for p in 'ABD'];assert a['w']==b['w']==c['w'];assert a['bank']==b['bank']==c['bank'];assert len(a['items'])==len(b['items'])==len(c['items'])==2235
def key(i):return (i['key'],i['x'],i['y'],i['r'])
def nondecor(d):return sorted([i for i in d['items'] if not i['decorative']],key=key)
def withoutHeight(i):return {k:v for k,v in i.items() if k not in ['h','integratedRole','integratedHeightScale']}
assert [withoutHeight(i) for i in nondecor(a)]==[withoutHeight(i) for i in nondecor(c)]
changed=[]
for x,y in zip(nondecor(b),nondecor(c)):
 if y.get('integratedRole'):
  assert math.isclose(y['h'],x['h']*y['integratedHeightScale'],rel_tol=1e-8,abs_tol=1e-8),(x,y)
  changed.append({'key':y['key'],'role':y['integratedRole'],'x':y['x'],'y':y['y'],'oldH':x['h'],'newH':y['h'],'scale':y['integratedHeightScale']})
 else:assert x['h']==y['h']
assert len(changed)>80
assert all(x['scale']>=.43 and x['scale']<=1.21 for x in changed)
assert all(x['key']!='sakura-landmark' for x in changed);assert reports['D']['enabled']['info']['status']['integratedNature']['foundationCount']>10
def decor(d):return sorted([withoutHeight(i)|{'h':i['h']} for i in d['items'] if i['decorative']],key=key)
assert decor(b)==decor(c)
assert all(i['clear'] and i['actualClear'] for i in c['items'] if i['integrated'])
assert b['palette']!=c['palette'],'D extends the ground foundation'
rows=[]
for x,y,z in zip(*[reports[p]['frames'] for p in 'ABD']):
 assert x['label']==y['label']==z['label'] and x['time']==y['time']==z['time'];assert x['lighting']==y['lighting']==z['lighting'];assert x['camera']==y['camera']==z['camera']
 delta=max(abs(u-v) for u,v in zip(x['eye']+x['target'],z['eye']+z['target']))
 assert delta<.2,(x['label'],delta)
 ims=[Image.open(root/p/(x['label']+'.png')).convert('RGB') for p in 'ABD']
 aa=np.asarray(ims[0],dtype=np.int16);cc=np.asarray(ims[2],dtype=np.int16);dif=np.max(np.abs(aa-cc),axis=2)
 rec={'label':x['label'],'eyeTargetMaxDelta':delta,'A':x['counts'],'B':y['counts'],'D':z['counts'],'cpuMs':[q['cpuMedianMs'] for q in [x,y,z]],'diffGT12Pct':float((dif>12).mean()*100)}
 rows.append(rec)
 iw,ih=ims[0].size;out=Image.new('RGB',(iw,2*(ih+25)),'#18221c');g=ImageDraw.Draw(out)
 for j,(p,img) in enumerate(zip(['A','D'],[ims[0],ims[2]])):
  f=[x,z][j];off=j*(ih+25)
  g.text((12,off+5),f'{p}  '+('Existing composition' if p=='A' else 'Integrated planting and hierarchy')+f' | {f["counts"][1]:,.0f} triangles | {f["counts"][0]} draws',fill='white')
  out.paste(img,(0,off+25))
 out.save(root/(x['label']+'-AD.jpg'),quality=94)
out={'changedHeight':len(changed),'roles':dict(collections.Counter(x['role'] for x in changed)),'minScale':min(x['scale'] for x in changed),'maxScale':max(x['scale'] for x in changed),'xyradiusExact':True,'strategicExact':True,'bankExact':True,'bDecorEqualD':True,'bPaletteEqualD':False,'allNewClear':True,'frames':rows,'errors':sum([reports[p]['errors'] for p in 'ABD'],[])}
assert not out['errors'];print(json.dumps(out,indent=2));Path('integrated-nature-final-comparison.json').write_text(json.dumps(out,indent=2)+'\n')
