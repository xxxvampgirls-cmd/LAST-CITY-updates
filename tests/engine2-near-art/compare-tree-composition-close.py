import json, math, sys, pathlib, collections
from PIL import Image,ImageChops,ImageDraw
root=pathlib.Path('/workspace/scratch/c0f65c8081bc/engine2-lab-restored/near-art')
out=pathlib.Path('/tmp/lastcity-qa-terrain')
load=lambda p:json.load(open(root/p))
G=load('rendered-terrain-integration-candidate/C/snapshot.json')
g=load('rendered-terrain-close-reference/C/report.json')
H=load('rendered-tree-composition-close/C/snapshot.json')
h=load('rendered-tree-composition-close/C/report.json')
e=load('rendered-tree-composition-close/C/exterior-audit.json')
errors=[]; check=lambda ok,msg:errors.append(msg) if not ok else None
def strip(q):return {k:v for k,v in q.items() if not k.startswith('treeComposition')}
def sig(q):return json.dumps(q,sort_keys=True,separators=(',',':'))
for k in ['w','bank','profile']:check(G[k]==H[k],f'{k} exact')
check(len(G['items'])==len(H['items'])==2235,'2235 items')
check(collections.Counter(q['key'] for q in G['items'])==collections.Counter(q['key'] for q in H['items']),'key counts')
changed=[q for q in H['items'] if q['treeComposition']]
check(len(changed)==52,'52 markers')
check(collections.Counter(q['treeCompositionSpecies'] for q in changed)==dict.fromkeys(['sakura','maple','pine','bamboo'],13),'13 per species')
pairs=collections.Counter(q['treeCompositionPairId'] for q in changed);check(len(pairs)==26 and set(pairs.values())=={2},'26 pairs of 2')
srcs=collections.defaultdict(list)
for q in G['items']:srcs[q['key'],q['x'],q['y'],q['authoredRadius']].append(q)
removed=[]
allowed={'x','y','r','h','angle','authoredRadius','integratedHeightScale','clear','actualClear'}
for q in changed:
 key=(q['key'],q['treeCompositionSourceX'],q['treeCompositionSourceY'],q['treeCompositionSourceR'])
 matches=srcs[key]
 check(len(matches)==1,'one native donor '+str(key))
 if len(matches)!=1:continue
 src=matches[0];removed.append(sig(src));delta={k for k,v in strip(q).items() if src.get(k)!=v}
 check(delta<=allowed,'unexpected donor edits '+str(delta-allowed))
 check(src['decorative'] and q['decorative'] and q['clear'] is True and q['actualClear'] is True,'decorated safe actual native')
 check(q['authoredRadius']<=src['authoredRadius'] and q['r']<=src['r']+1e-6,'no radius expansion')
 check(q['gardenComplex']==src['gardenComplex'],'exact garden provenance')
 check(q['key'] in {'grass','flower','flowers','flowerpatch','grasspatch'} or ('grass' in q['key'] or 'flower' in q['key']),'plant key '+q['key'])
remaining=collections.Counter(map(sig,G['items']))-collections.Counter(removed)
check(remaining==collections.Counter(sig(strip(q)) for q in H['items'] if not q['treeComposition']),'all 2183 unchanged')
check(g['errors']==h['errors']==[],'no errors')
for k in ['architectureTerrain','architecturePaint']:check({a:b for a,b in g['status'][k].items() if a!='ms'}=={a:b for a,b in h['status'][k].items() if a!='ms'},f'exact {k} except timing')
frames={};roots={}
for a,b in zip(g['frames'],h['frames']):
 species=a['focus']['species']; check(all(a[k]==b[k] for k in ['focus','camera','position','rigs']),'same state '+species)
 check(a['rigs']==10,'10 rigs')
 x=Image.open(root/f'rendered-terrain-close-reference/C/{species}.png').convert('RGB');y=Image.open(root/f'rendered-tree-composition-close/C/{species}.png').convert('RGB')
 check(x.size==y.size,'image size')
 hist=ImageChops.difference(x,y).convert('L').histogram()
 frames[species]={'G':a['counts'],'H':b['counts'],'changedPixelsGt12':sum(hist[13:])/sum(hist)*100}
 pic=Image.new('RGB',(x.width,x.height*2+48),'#15211b');d=ImageDraw.Draw(pic);d.text((8,7),'G actual native, diagnostic close camera',fill='white');pic.paste(x,(0,24));d.text((8,x.height+31),'H actual native, diagnostic close camera',fill='white');pic.paste(y,(0,x.height+48));pic.save(out/f'{species}-tree-GH.jpg',quality=93)
for a,b in zip(g['status']['treeRootReports'],h['status']['treeRootReports']):
 species=a['species'];check(a['rootMatrix']==b['rootMatrix'] and b['matrixDelta']==0,'exact actual root matrix '+species)
 check(all(b[k] is True for k in ['unchangedXZ','unchangedIndices','unchangedUV']),'root invariants '+species)
 roots[species]={k:[a[k],b[k]] for k in ['changedVertices','rejected','maxGapBefore','maxGapAfter','maxActualDrop','upperVertices']}
 check(b['maxGapAfter']<=a['maxGapAfter']+1e-6,'no gap regression')
rows=e['rows'];check(e['sourceCount']==len(rows)==68,'exterior68')
check(all(not(0<=q['x']<=3000 and 0<=q['z']<=3000) for q in rows),'all exterior centers')
check(len(set(q['id'] for q in rows))==len(rows),'unique exterior ids')
for q in rows:
 if q['worst']:
  x=q['worst'];check(abs(x['supportY']-x['terrainY']-x['gap'])<1e-6 and q['maxGap']==x['gap'],'exterior gap math')
res={'status':'PASS_NATIVE_CLOSE_WITH_ART_QA_OPEN' if not errors else 'CHECK_FAILED','errors':errors,'moved':len(changed),'pairs':len(pairs),'changedKeys':collections.Counter(q['key'] for q in changed),'frames':frames,'roots':roots,'exterior':{'count':len(rows),'status':collections.Counter(q['status'] for q in rows),'missing':sum(q['missing'] for q in rows),'samples':sum(q['samples'] for q in rows),'worst':sorted([q for q in rows if q['maxGap'] is not None],key=lambda q:q['maxGap'],reverse=True)[:10],'limitations':e['limitations']}}
json.dump(res,open(out/'tree-composition-close-QA.json','w'),indent=2)
print(json.dumps(res,indent=2));sys.exit(bool(errors))
