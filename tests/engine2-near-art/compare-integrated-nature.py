from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,collections,math
root=Path('rendered-integrated-nature');a,b=[json.load(open(root/p/'snapshot.json')) for p in ['A','B']]
ra,rb=[json.load(open(root/p/'report.json')) for p in ['A','B']]
assert a['w']==b['w'];assert a['bank']==b['bank'];assert len(a['items'])==len(b['items'])==2235
def original(d):return sorted([i for i in d['items'] if not i['decorative']],key=lambda i:(i['key'],i['x'],i['y'],i['r']))
assert original(a)==original(b)
def counts(d):return collections.Counter(i['key'] for i in d['items'] if i['decorative'])
assert counts(a)==counts(b)
new=[i for i in b['items'] if i['integrated']];assert len(new)>=100 and all(i['clear'] and i['actualClear'] for i in new)
rec=collections.Counter(i['integrated'] for i in new);assert len(rec)==12 and all(n>=6 for n in rec.values())
p=rb['enabled']['info']['status']['integratedNature'];focus=p['focus'];S=b['w']['size']
def density(d):
 return [sum(i['decorative'] and math.hypot(i['x']-x,i['y']-y)<=415 for i in d['items']) for x,y in [(focus['x'],focus['y']),(S-focus['x'],S-focus['y'])]]
assert len(ra['frames'])==len(rb['frames'])==6
rows=[]
for x,y in zip(ra['frames'],rb['frames']):
 assert x['label']==y['label'] and x['time']==y['time'] and x['camera']==y['camera'] and x['lighting']==y['lighting']
 # Native camera settles to near-identical floats across separate page boots.
 delta=max(abs(c-d) for c,d in zip(x['eye']+x['target'],y['eye']+y['target']))
 assert delta<.2,(x['label'],delta,x['eye'],y['eye'])
 ima=Image.open(root/'A'/(x['label']+'.png')).convert('RGB');imb=Image.open(root/'B'/(y['label']+'.png')).convert('RGB')
 aa=np.asarray(ima,dtype=np.int16);bb=np.asarray(imb,dtype=np.int16);diff=np.max(np.abs(aa-bb),axis=2)
 row={'label':x['label'],'eyeTargetMaxDelta':delta,'A':x['counts'],'B':y['counts'],'cpuMs':[x['cpuMedianMs'],y['cpuMedianMs']],'diffGT12Pct':float((diff>12).mean()*100)}
 rows.append(row)
 o=Image.new('RGB',(ima.width,ima.height*2+50),'#17201b');g=ImageDraw.Draw(o)
 g.text((10,5),f'A  Existing lab | {x["counts"][1]:,.0f} triangles | {x["counts"][0]} draws',fill='white');o.paste(ima,(0,25))
 g.text((10,ima.height+30),f'B  Integrated grove | {y["counts"][1]:,.0f} triangles | {y["counts"][0]} draws',fill='white');o.paste(imb,(0,ima.height+50))
 o.save(root/(x['label']+'-AB.jpg'),quality=94)
result={'decorCounts':dict(counts(a)),'moved':len(new),'perRecipe':dict(rec),'focusDensityBefore':density(a),'focusDensityAfter':density(b),'groups':p['groups'],'totalItems':len(a['items']),'originalNonDecorSame':True,'strategySame':True,'bankSame':True,'newAllClear':True,'prepMs':[ra['enabled']['info']['status']['prepareMs'],rb['enabled']['info']['status']['prepareMs']],'frames':rows,'errors':ra['errors']+rb['errors']}
assert not result['errors'];print(json.dumps(result,indent=2));Path('integrated-nature-comparison.json').write_text(json.dumps(result,indent=2)+'\n')
