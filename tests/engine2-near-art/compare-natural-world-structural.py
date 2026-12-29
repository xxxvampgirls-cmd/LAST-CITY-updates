import json,math,pathlib,collections,sys
from PIL import Image,ImageChops,ImageDraw
root=pathlib.Path(__file__).resolve().parent
A=root/'rendered-natural-world-final/baseline';B=root/'rendered-natural-world-structural/candidate'
load=lambda p,f:json.load(open(p/f))
a,b=load(A,'snapshot.json'),load(B,'snapshot.json')
ra,rb=load(A,'report.json'),load(B,'report.json')
pa,pb=load(A,'native-probes.json'),load(B,'native-probes.json')
errors=[];notes=[]
def ck(ok,m):
 if not ok:errors.append(m)
def near(x,y,t=1e-5):return abs(x-y)<=t
def equal(x,y):
 if isinstance(x,(float,int)) and isinstance(y,(float,int)):return near(x,y,1e-4)
 if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(equal(i,j) for i,j in zip(x,y))
 if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(equal(x[k],y[k]) for k in x)
 return x==y
def norm(q):return {k:v for k,v in q.items() if not (k.startswith('natural') and (k.startswith('naturalFinal') or k.startswith('naturalGrove') or k in ['naturalWorldFinal','naturalRockFooting']))}
def sig(q):return json.dumps(norm(q),sort_keys=True,separators=(',',':'))
for k in ['w','bank','profile']:ck(a[k]==b[k],k+' exact')
new=[q for q in b['items'] if q.get('naturalGroveComposition')]
ck(len(new)==42 and len(b['items'])==len(a['items'])+42==2277,'exact declared new42')
ck(collections.Counter(q['key'] for q in new)=={'grass':33,'flower':9},'new species exact')
ck(len({q['naturalGroveOrdinal'] for q in new})==42,'unique 42 ordinals')
for q in new:
 ck(q['decorative'] and q['clear'] is True and q['actualClear'] is True,'new decor native clear')
 ck(not q.get('naturalWorldFinal'),'new distinct from donor/footing')
 ck(math.hypot(q['x']-2465,q['y']-725)<=176,'new plant scoped')
old=[q for q in b['items'] if not q.get('naturalGroveComposition')]
ck(collections.Counter(q['key'] for q in a['items'])==collections.Counter(q['key'] for q in old),'existing species exact')
marks=[q for q in old if q.get('naturalWorldFinal')]
roles=collections.Counter(q['naturalFinalRole'] for q in marks)
ck(roles=={'structural-rock-footing':8,'root-datum':13,'root-linked-understory':7},'28 scope markers')
sources=collections.defaultdict(list)
for q in a['items']:sources[q['key'],q['x'],q['y'],q['authoredRadius']].append(q)
removed=[]
for q in marks:
 k=(q['key'],q['naturalFinalSourceX'],q['naturalFinalSourceY'],q['naturalFinalSourceR']);ss=sources[k];ck(len(ss)==1,'unique source '+str(k))
 if len(ss)!=1:continue
 s=ss[0];removed.append(sig(s));diff={k for k,v in norm(q).items() if s.get(k)!=v}
 if q['naturalFinalRole']=='root-linked-understory':
  ck(diff<={'x','y','r','h','angle','authoredRadius','integratedHeightScale','clear','actualClear'},'donor changes scoped')
  ck(s['decorative'] and q['decorative'] and q['clear'] is True and q['actualClear'] is True and q['authoredRadius']<=s['authoredRadius'] and q['r']<=s['r']+1e-6,'donor clearance/radius')
 else:ck(not diff,'nondecor source all exact '+str(k))
ck(collections.Counter(map(sig,a['items']))-collections.Counter(removed)==collections.Counter(sig(q) for q in old if not q.get('naturalWorldFinal')),'2207 other records exact')
sa,sb=ra['enabled']['info']['status'],rb['enabled']['info']['status']
base=sa['naturalWorldFinal']['contact']; nw=sb['naturalWorldFinal'];st=nw['structural'];tr=nw['contact']
ck(st['ok'] is True and st['selected']==8 and len(st['records'])==8,'structural merged batch accepted all 8')
ck(st['extraDrawsMax']<=1 and st['extraMesh']==1 and st['extraTextures']==0,'structural budget')
ck(st['unchangedSourceMatrices'] is True,'source matrices unchanged')
rk=lambda q:(q['key'].split(':')[0],q['x'],q['y'],q['sourceR'])
source={rk(q):q for q in base['records']};rocks={rk(q):q for q in st['records']};trees={rk(q):q for q in tr['records']}
ck(source.keys()==(rocks.keys()|trees.keys()),'21 exact prior source IDs')
for k,q in rocks.items():
 p=source[k];ck(q['matrix']==p['actualMatrix'],'source rock transform exact '+str(k))
 ck(q['ok'] is True and q['missing']==0 and len(q['samples'])>0 and q['maxGapAfter']<=.65,'all rock full rim samples '+str(k))
 ck(q['vertexSamples']>0 and q['edgeCount']>0,'actual rim edge coverage')
 ck(all(q[x] is True for x in ['upperUnchanged','unchangedXZ','unchangedUV','unchangedIndices','unchangedMatrix']),'source geometry unchanged '+str(k))
 ck(q['maxDrop']<=q['cap']+1e-6,'bounded local drop '+str(k))
for k,q in trees.items():
 p=source[k];ck(q['originalMatrix']==p['actualMatrix'],'tree root source exact')
 n=q['originalMatrix'];m=q['actualMatrix'];ck(all(near(n[i],m[i]) for i in range(16) if i!=13),'tree root axes exact')
 ck(all(q[x] is True for x in ['unchangedXZ','unchangedUV','unchangedIndices']),'tree geometry source exact')
 ck(q['missing']==0 and not q['rejected'] and q['actualMaxGap']<=.65,'tree root support '+str(k))
ck(tr['treeCount']==13 and tr['missing']==0 and tr['rejected']==0,'all 13 tree contact resolved')
pk=lambda q:(q['key'],q['x'],q['z'],q['authoredRadius'])
paa,pbb={pk(q):q for q in pa['rows']},{pk(q):q for q in pb['rows']}
ck(paa.keys()==pbb.keys()==source.keys(),'same 21 independent visible terrain probe records')
native=[]
for k,q in pbb.items():
 p=paa[k]
 ck(q['sourceVertices']==p['sourceVertices'],'source vertices exact '+str(k))
 ck(q['samples']>0 and q['missing']==0,'native terrain samples '+str(k))
 if k in rocks:
  ck(q['adaptedFooting'] is True and equal(q['matrix'],p['matrix']),'actual adapted rock transform exact')
  ck(q['maxGap']<=.65,'actual low vertex rock gap '+str(k))
 else:
  ck(equal(q['matrix'],trees[k]['actualMatrix']),'actual applied tree matrix matches')
  if q['maxGap']>.65:notes.append('tree terrain-only gap; separate stone support '+str(k)+' '+str(q['maxGap']))
 native.append({'id':k,'nativeMax':[p['maxGap'],q['maxGap']],'nativeMin':[p['minGap'],q['minGap']],'triangles':[p['triangles'],q['triangles']],'samples':q['samples']})
ck(ra['errors']==rb['errors']==[],'zero page shader errors')
fa,fb={q['label']:q for q in ra['frames']},{q['label']:q for q in rb['frames']}
ck(fa.keys()==fb.keys()=={q['label'] for q in load(root,'natural-world-structural-config.json')['views']},'all 5 exact matched views')
frames={}
for label,q in fb.items():
 p=fa[label]
 for f in ['time','camera','position','eye','target','fov','ortho','lighting','resolution','rigs']:ck(equal(p[f],q[f]),label+' matched '+f)
 ck(q['rigs']==10,'10 rigs')
 delta=[v-u for u,v in zip(p['counts'],q['counts'])]
 ck(delta[0]<=1,label+' max +1 draw budget')
 ck(delta[1]<=p['counts'][1]*.01,label+' max +1% active triangles')
 ck(delta[2]<=0,label+' texture count regression')
 x=Image.open(A/(label+'.png')).convert('RGB');y=Image.open(B/(label+'.png')).convert('RGB');ck(x.size==y.size,'frame dimensions')
 h=ImageChops.difference(x,y).convert('L').histogram()
 z=Image.new('RGB',(x.width,x.height*2+48),'#15211b');d=ImageDraw.Draw(z);d.text((8,7),'Archived H baseline actual native',fill='white');z.paste(x,(0,24));d.text((8,x.height+31),'Structural candidate actual native',fill='white');z.paste(y,(0,x.height+48));z.save(root/(label+'-structural-AB.jpg'),quality=93)
 frames[label]={'counts':[p['counts'],q['counts']],'delta':delta,'triPct':100*delta[1]/p['counts'][1],'cpuMedianMs':[p['cpuMedianMs'],q['cpuMedianMs']],'cpuP95Ms':[p['cpuP95Ms'],q['cpuP95Ms']],'changedPixelsGt12':sum(h[13:])/sum(h)*100}
shader=load(B,'shader-inspect.json');occ=load(B,'occlusion-inspect.json')
ck(shader['naturalWorldRelief'] is True and shader['ready'] is True,'actual relief active')
ghost=[{'delta':q['delta'],'active':[(z['key'],z['ghostCount'],z['alpha']) for z in q['inspection']['batches'] if z['ghostCount']>0]} for q in occ['rows']]
ck(any(q['active'] for q in ghost) and any(not q['active'] for q in ghost),'positive and negative actual fading activation')
res={'status':'PASS_SCOPED_WITH_ART_QA_OPEN' if not errors else 'CHECK_FAILED','errors':errors,'notes':notes,'additions':len(new),'roles':roles,'rockContact':[{k:v for k,v in q.items() if k!='samples'} for q in rocks.values()],'treeContact':[{k:v for k,v in q.items() if k!='samples'} for q in trees.values()],'nativeProbes':native,'frames':frames,'shader':shader,'ghost':ghost,'limitations':['actual low vertex native probe plus full rim fixture, not arbitrary silhouette','headless software timings not device/GPU FPS','art and release gate separate']}
json.dump(res,open(root/'natural-world-structural-QA.json','w'),indent=2)
print(json.dumps({k:v for k,v in res.items() if k not in ['rockContact','treeContact','nativeProbes','shader']},indent=2));sys.exit(bool(errors))

