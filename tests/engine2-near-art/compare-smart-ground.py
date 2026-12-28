from pathlib import Path
import json,sys
from PIL import Image,ImageDraw,ImageFont
from importlib.machinery import SourceFileLoader
metric=SourceFileLoader('detail_metrics','visual-detail-metrics.py').load_module()
a=Path('rendered-quarry-kit/C');p=Path('rendered-smart-ground')
roots={'A':a,'B':p/'B','C':p/'C'};r={k:json.loads((v/'report.json').read_text()) for k,v in roots.items()};s={k:json.loads((v/'snapshot.json').read_text()) for k,v in roots.items()}
for k in ('B','C'):
 assert s['A']['w']==s[k]['w'] and s['A']['items']==s[k]['items'] and s['A']['bank']==s[k]['bank'] and s['A']['palette']==s[k]['palette']
 assert r['A']['geometry']['meshes']==[x for x in r[k]['geometry']['meshes'] if not x['name'].startswith('garden sector ')]
 assert not r[k]['errors'] and r[k]['ground']['ready'] and r[k]['ground']['sourceContains'] and r[k]['ground']['active']
 assert r[k]['ground']['dimensions']=={'width':512,'height':256}
 assert r[k]['ground']['baseTexture']=={'width':2048,'height':2048} and not r[k]['ground']['legacyDetail']
 assert r[k]['ground']['samplers'].count('lcTerrainDetailSampler')==1
assert r['B']['geometry']['meshes']==r['C']['geometry']['meshes']
assert r['C']['full']['over'] and r['C']['full']['settled'] and r['C']['full']['rigs']==10 and r['C']['full']['passable']==3
stats=[]
for label in ('quarry-day','quarry-night','quarry-mirror','quarry-context','quarry-focal-third-day','quarry-focal-third-night'):
 vals={k:next(f for f in r[k]['frames'] if f['label']==label) for k in r};base=vals['A']
 for k,f in vals.items():
  assert f['time']==base['time'] and f['mode']==base['mode'] and f['lighting']==base['lighting']
  for n in ('eye','target'):assert max(abs(x-y) for x,y in zip(f[n],base[n]))<.04
 stats.append({'label':label,'counts':{k:f['counts'] for k,f in vals.items()},'cpuMs':{k:f['cpuRenderMs'] for k,f in vals.items()},'intervalMs':{k:f['intervalMs'] for k,f in vals.items()},'heap':{k:f['heap'] for k,f in vals.items()}})
boxes={'path':(680,350,742,440),'grass':(815,350,905,430),'front':(780,510,850,545)}
metric_rows=[]
for label in ('quarry-focal-third-day','quarry-focal-third-night'):
 for roi,box in boxes.items():
  for k in ('B','C'):
   metric_rows.append({'label':label,'roi':roi,'box':box,'candidateProfile':k,**metric.compare(roots['A']/(label+'.png'),roots[k]/(label+'.png'),box)})
summary={'source':'bd0dfb9cbad3af89c70ac1583d04e3c8275588d0','sameExistingGeometryAndPalette':True,'sameTerrainSectorsBvsC':True,'stats':stats,'regions':metric_rows,'profiles':{k:r[k].get('ground') for k in r},'fullC':r['C']['full'],'bootMs':{k:r[k]['enabled']['wallMs'] for k in r},'gpuTimerSupported':False}
Path('smart-ground-comparison.json').write_text(json.dumps(summary,indent=2))
# Actual full frames and magnified crops for art review.
out=Path('art-ground-1810-018');out.mkdir(exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22);head=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',25)
pick=sys.argv[1] if len(sys.argv)>1 else 'B'
for label,title in [('quarry-focal-third-day','Земля и тропа — третий вид, день'),('quarry-focal-third-night','Земля и тропа — третий вид, ночь'),('quarry-day','Материалы земли — вид сверху')]:
 imgs=[Image.open(roots[k]/(label+'.png')).convert('RGB') for k in ('A',pick)];w,h=imgs[0].size;gap=50
 im=Image.new('RGB',(w,80+2*(h+gap)),'#171b22');d=ImageDraw.Draw(im);d.text((22,12),'LAST CITY 181.0 LAB | '+title,font=head,fill='white');d.text((22,44),'Идентичные ракурс, освещение, геометрия; реальные кадры.',font=font,fill='#b8c5d6')
 for j,(name,img) in enumerate(zip(['ДО — общий микрорельеф','ПОСЛЕ — материалы '+pick+' (эксперимент)'],imgs)):
  y=80+j*(h+gap);d.text((22,y+9),name,font=font,fill='#e6edf5');im.paste(img,(0,y+gap))
 im.save(out/('ART-GROUND-1810-018-'+label+'.jpg'),quality=93,subsampling=0)
label='quarry-focal-third-day';crops=[Image.open(roots[k]/(label+'.png')).convert('RGB').crop((664,340,912,450)).resize((744,330),Image.Resampling.NEAREST) for k in ('A','B','C')]
w,h=crops[0].size;img=Image.new('RGB',(w,(h+42)*3),'#171b22');d=ImageDraw.Draw(img)
for j,(k,pic) in enumerate(zip(['A | generic detail','B | material-aware single sample','C | blended materials + slope'],crops)):
 y=j*(h+42);d.text((10,y+8),k,font=font,fill='white');img.paste(pic,(0,y+42))
img.save(out/'ART-GROUND-1810-018-material-crops.jpg',quality=95,subsampling=0)
print(json.dumps({'stats':stats,'regionSummary':[{'label':q['label'],'roi':q['roi'],'candidate':q['candidateProfile'],'gradientRatio':round(q['gradientRatio'],3),'lumaDelta':round(q['lumaDelta'],2)} for q in metric_rows]},indent=2))
