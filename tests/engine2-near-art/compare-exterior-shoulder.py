import json, pathlib, collections, sys
from PIL import Image,ImageDraw,ImageChops
root=pathlib.Path('/workspace/scratch/c0f65c8081bc/engine2-lab-restored/near-art')
out=pathlib.Path('/tmp/lastcity-qa-terrain')
base='rendered-tree-composition-close/C'; detail='rendered-pine-and-exterior-detail/C'; after='rendered-exterior-shoulder-candidate/C'
def load(p,f):return json.load(open(root/p/f))
H=load(base,'snapshot.json');K=load(after,'snapshot.json');h=load(base,'report.json');k=load(after,'report.json');d=load(detail,'report.json')
A=load(base,'exterior-audit.json');B=load(after,'exterior-audit.json')
errors=[]; check=lambda ok,msg:errors.append(msg) if not ok else None
sig=lambda q:json.dumps({a:b for a,b in q.items() if not a.startswith('pineReference')},sort_keys=True,separators=(',',':'))
for z in ['w','bank','profile']:check(H[z]==K[z],z+' exact')
check(len(H['items'])==len(K['items'])==2235,'2235 items')
ah=[q for q in H['items'] if q.get('treeCompositionSpecies')=='pine'];bk=[q for q in K['items'] if q.get('treeCompositionSpecies')=='pine']
check(len(ah)==len(bk)==13,'13 pine donors')
marker=lambda q:(q['key'],q['treeCompositionSourceX'],q['treeCompositionSourceY'],q['treeCompositionSourceR'],q['treeCompositionPairId'])
am={marker(q):q for q in ah};bm={marker(q):q for q in bk}
check(am.keys()==bm.keys(),'pine donor provenance')
check(collections.Counter(sig(q) for q in H['items'] if q.get('treeCompositionSpecies')!='pine')==collections.Counter(sig(q) for q in K['items'] if q.get('treeCompositionSpecies')!='pine'),'all 2222 non-pine donors exact')
check(all(not q.get('pineReferenceAlternative') for q in K['items'] if q.get('treeCompositionSpecies')!='pine'),'no alternative markers outside selected13')
changed=0
for z,a in am.items():
 b=bm[z];diff={t for t in set(a)|set(b) if a.get(t)!=b.get(t) and not t.startswith('pineReference')}
 changed+=bool(diff)
 check(diff<={'x','y','angle','r','h','authoredRadius','integratedHeightScale','treeCompositionRole','treeCompositionLayer','clear','actualClear'},'unexpected changed field '+str(diff))
 check(b['decorative'] and b['clear'] is True and b['actualClear'] is True,'pine donor safe')
 check(b.get('pineReferenceAlternative') is True and (b.get('pineReferenceSourceX'),b.get('pineReferenceSourceY'),b.get('pineReferenceSourceR'))==(a['x'],a['y'],a['authoredRadius']),'exact alternative source marker')
 check(b['authoredRadius']<=b['treeCompositionSourceR'],'donor radius bound')
check(changed==13,'all13 reseated')
for t in ['architectureTerrain','architecturePaint']:check({a:b for a,b in h['status'][t].items() if a!='ms'}=={a:b for a,b in k['status'][t].items() if a!='ms'},'G foundation unchanged '+t)
for r in h['status']['treeRootReports']:
 if r['species']=='pine':continue
 rr=next(x for x in k['status']['treeRootReports'] if x['species']==r['species'])
 check(r==rr,'other tree root exact '+r['species'])
pine=next(x for x in k['status']['treeRootReports'] if x['species']=='pine')
check(pine['matrixDelta']==0 and all(pine[t] is True for t in ['unchangedXZ','unchangedIndices','unchangedUV']),'new pine geometry invariant')
check(k['errors']==d['errors']==[],'no reported errors')
aa={q['id']:q for q in A['rows']};bb={q['id']:q for q in B['rows']};check(len(aa)==len(bb)==68 and aa.keys()==bb.keys(),'exterior source 68 exact')
for z,b in bb.items():
 a=aa[z];check(all(a[t]==b[t] for t in ['key','x','z']),'exterior positions unchanged')
 check(b['samples']+b['missing']==a['samples']+a['missing'],'same exterior total support probes '+z)
 if b['worst']:
  w=b['worst'];check(abs(w['supportY']-w['terrainY']-w['gap'])<1e-6 and b['maxGap']==w['gap'],'actual gap valid')
def stats(rows):
 return {'n':len(rows),'status':collections.Counter(q['status'] for q in rows),'samples':sum(q['samples'] for q in rows),'missing':sum(q['missing'] for q in rows),'knownWorst':sorted(({'id':q['id'],'gap':q['maxGap'],'missing':q['missing']} for q in rows if q['maxGap'] is not None),key=lambda q:q['gap'],reverse=True)[:8],'maxPositiveGt8':sum(q['maxGap'] is not None and q['maxGap']>8 for q in rows)}
groups={}
for name,n in [('outer-district',62),('separate-duel-island',6)]:
 rows=[q for q in B['rows'] if q['scope']==name];check(len(rows)==n,'scope '+name)
 groups[name]={'H':stats([aa[q['id']] for q in rows]),'K':stats(rows)}
frames={}
for q in k['frames']:
 name=q['focus']['label'];check(q['rigs']==10,'10 rigs')
 prior=next((x for x in d['frames'] if x['focus']['label']==name),None)
 if not prior: continue
 check(all(prior[t]==q[t] for t in ['camera','focus','position','rigs']),'matched diag '+name)
 x=Image.open(root/detail/(name+'.png')).convert('RGB');y=Image.open(root/after/(name+'.png')).convert('RGB')
 hist=ImageChops.difference(x,y).convert('L').histogram()
 frames[name]={'H':prior['counts'],'K':q['counts'],'changedPixelsGt12':sum(hist[13:])/sum(hist)*100}
 p=Image.new('RGB',(x.width,x.height*2+48),'#15211b');dr=ImageDraw.Draw(p);dr.text((8,7),'H actual native diagnostic close',fill='white');p.paste(x,(0,24));dr.text((8,x.height+31),'K actual native diagnostic close',fill='white');p.paste(y,(0,x.height+48));p.save(out/f'{name}-HK.jpg',quality=93)
result={'status':'PASS_SCOPE_NATIVE_WITH_ART_QA_OPEN' if not errors else 'CHECK_FAILED','errors':errors,'changedPineDonors':changed,'pine':{a:b for a,b in pine.items() if a!='samples'},'shoulder':k['status']['outerShoulder'],'exteriorGroups':groups,'matchedFrames':frames}
json.dump(result,open(out/'exterior-shoulder-K-QA.json','w'),indent=2);print(json.dumps(result,indent=2));sys.exit(bool(errors))
