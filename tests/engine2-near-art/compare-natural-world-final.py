import json,math,pathlib,collections,sys,statistics
from PIL import Image,ImageChops,ImageDraw
root=pathlib.Path(__file__).resolve().parent
A=root/'rendered-natural-world-final/baseline';B=root/'rendered-natural-world-final/candidate'
load=lambda p,f:json.load(open(p/f))
a,b=load(A,'snapshot.json'),load(B,'snapshot.json')
ra,rb=load(A,'report.json'),load(B,'report.json')
pa,pb=load(A,'native-probes.json'),load(B,'native-probes.json')
errors=[]; notes=[]
def ck(ok,m):
 if not ok:errors.append(m)
def close(x,y,t=1e-6):return abs(x-y)<=t
def norm(x):return {k:v for k,v in x.items() if not (k=='naturalWorldFinal' or k.startswith('naturalFinal'))}
def sig(x):return json.dumps(norm(x),sort_keys=True,separators=(',',':'))
for k in ['w','bank','profile']:ck(a[k]==b[k],k+' exact')
ck(len(a['items'])==len(b['items'])==2235,'2235 native records')
ck(collections.Counter(q['key'] for q in a['items'])==collections.Counter(q['key'] for q in b['items']),'same species counts')
markers=[q for q in b['items'] if q.get('naturalWorldFinal')]
roles=collections.Counter(q['naturalFinalRole'] for q in markers)
ck(roles=={'bedrock-datum':8,'root-datum':13,'root-linked-understory':7},'expected marker counts')
srcs=collections.defaultdict(list)
for q in a['items']:srcs[q['key'],q['x'],q['y'],q['authoredRadius']].append(q)
removed=[]
for q in markers:
 key=(q['key'],q['naturalFinalSourceX'],q['naturalFinalSourceY'],q['naturalFinalSourceR']); ss=srcs[key]
 ck(len(ss)==1,'exact source identity '+str(key))
 if len(ss)!=1:continue
 s=ss[0];removed.append(sig(s));diff={k for k,v in norm(q).items() if s.get(k)!=v}
 if q['naturalFinalRole']=='root-linked-understory':
  ck(diff<={'x','y','angle','r','h','authoredRadius','integratedHeightScale','clear','actualClear'},'plant allowed fields '+str(diff))
  ck(s['decorative'] and q['decorative'] and q['clear'] is True and q['actualClear'] is True,'native decor clear')
  ck(q['authoredRadius']<=s['authoredRadius'] and q['r']<=s['r']+1e-6,'donor radius bounded')
 else:
  ck(not diff,'all nondecor snapshot fields exact '+str(diff))
ck(collections.Counter(map(sig,a['items']))-collections.Counter(removed)==collections.Counter(sig(q) for q in b['items'] if not q.get('naturalWorldFinal')),'all unselected items exact')
sa,sb=ra['enabled']['info']['status'],rb['enabled']['info']['status']
ca,cb=sa['naturalWorldFinal']['contact'],sb['naturalWorldFinal']['contact']
ck(ca['applied'] is False and cb['applied'] is True,'contact baseline read-only, candidate applied')
ck(cb['rockCount']==8 and cb['treeCount']==13,'21 contact records')
ck(cb['missing']==cb['rejected']==0,'all applied contact samples complete/resolved')
key=lambda q:(q['key'].split(':')[0],q['x'],q['y'],q['sourceR'])
caa,cbb={key(q):q for q in ca['records']},{key(q):q for q in cb['records']}
ck(caa.keys()==cbb.keys() and len(cbb)==21,'same contact sources')
for k,q in cbb.items():
 p=caa[k];m=q['actualMatrix'];n=p['actualMatrix']
 ck(q['originalMatrix']==n and p['actualMatrix']==p['originalMatrix'],'contact actual baseline original')
 ck(all(close(m[i],n[i]) for i in range(16) if i!=13) and close(n[13]-m[13],q['sink']),'only Y matrix changed')
 ck(all(q[x] is True for x in ['unchangedXZ','unchangedIndices','unchangedUV']),'model invariants')
 ck(q['missing']==0 and not q['rejected'] and len(q['samples'])>0 and q['actualMaxGap']<=.65,'actual support bound '+str(k))
 ck(0<=q['sink']<=q['cap']+1e-6,'bounded visual sink')
# Independent rendered terrain probes: actual mesh geometry, low vertices only. Terrain vs stone-support distinction.
pk=lambda q:(q['key'],q['x'],q['z'],q['authoredRadius'])
paa,pbb={pk(q):q for q in pa['rows']},{pk(q):q for q in pb['rows']}
ck(paa.keys()==pbb.keys() and len(paa)>0,'same native probe coverage')
native=[]
for k,p in pbb.items():
 q=paa[k];ck(p['sourceVertices']==q['sourceVertices'] and p['triangles']==q['triangles'],'geometry counts exact '+str(k))
 ck(p['samples']>0 and p['missing']==0,'native terrain samples valid '+str(k))
 ck(all(close(p['matrix'][i],q['matrix'][i]) for i in range(16) if i!=13),'native XZ axes unchanged')
 support=cbb.get(k)
 if not support:
  ck(equivalent_matrix:=all(close(p['matrix'][i],q['matrix'][i]) for i in range(16)),'unselected probe matrix exact '+str(k))
 if support:
  ck(all(close(p['matrix'][i],support['actualMatrix'][i]) for i in range(16)),'native matrix equals applied actual report')
 # Terrain-only roots may be stone-supported; don't falsely treat positive gap as terrain contact when material supports under root.
 if support and p['key'] in ['crag','basalt','limestone','peak']:ck(p['maxGap']<=.65,'native low stone gap '+str(k))
 elif support and p['maxGap']>.65:notes.append('tree terrain-only gap >.65, verify stone support: '+str(k)+' '+str(p['maxGap']))
 native.append({'id':k,'maxGap':[q['maxGap'],p['maxGap']],'minGap':[q['minGap'],p['minGap']],'samples':p['samples'],'missing':p['missing']})
ck(set(cbb).issubset(pbb),'all 21 selected records included in independent native probe')
# Frame comparison requires identical semantic camera state; tiny float tolerance for native matrices.
def equivalent(x,y):
 if isinstance(x,(int,float)) and isinstance(y,(int,float)):return close(x,y,1e-4)
 if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(equivalent(i,j) for i,j in zip(x,y))
 if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(equivalent(x[k],y[k]) for k in x)
 return x==y
ck(ra['errors']==rb['errors']==[],'zero page/shader errors')
fa,fb={q['label']:q for q in ra['frames']},{q['label']:q for q in rb['frames']}
cfg=load(root,'natural-world-final-config.json');expected={q['label'] for q in cfg['views']}
ck(fa.keys()==fb.keys()==expected,'all native configured views')
frames={}
for label,q in fb.items():
 p=fa[label]
 for field in ['time','camera','position','eye','target','fov','ortho','lighting','resolution','rigs']:
  ck(equivalent(p[field],q[field]),label+' matched '+field)
 ck(q['rigs']==10,'10 rigs')
 ck(len(p['cpuSceneSamplesMs'])==len(q['cpuSceneSamplesMs'])==7,'7 warmed software render samples')
 # Dynamic culling counts may change; explicitly gate against an increased actual budget.
 ck(q['counts'][0]<=p['counts'][0] and q['counts'][1]<=p['counts'][1],label+' draw/triangle budget regression')
 x=Image.open(A/(label+'.png')).convert('RGB');y=Image.open(B/(label+'.png')).convert('RGB');ck(x.size==y.size,label+' resolution')
 hist=ImageChops.difference(x,y).convert('L').histogram()
 pic=Image.new('RGB',(x.width,x.height*2+48),'#15211b');d=ImageDraw.Draw(pic);d.text((8,7),'Baseline actual native',fill='white');pic.paste(x,(0,24));d.text((8,x.height+31),'Candidate actual native',fill='white');pic.paste(y,(0,x.height+48));pic.save(root/(label+'-natural-final-AB.jpg'),quality=93)
 frames[label]={'counts':[p['counts'],q['counts']],'cpuMedianMs':[p['cpuMedianMs'],q['cpuMedianMs']],'cpuP95Ms':[p['cpuP95Ms'],q['cpuP95Ms']],'intervalSamplesMs':[p['intervalSamplesMs'],q['intervalSamplesMs']],'changedPixelsGt12':sum(hist[13:])/sum(hist)*100}
material=sb.get('naturalWorldRockMaterial')
shader=load(B,'shader-inspect.json')
occ=load(B,'occlusion-inspect.json')
ck(material is not None,'actual material status')
ck(shader.get('naturalWorldRelief') is True,'actual local relief enabled')
ck(len(occ['rows'])==4 and all(q['inspection'] is not None for q in occ['rows']),'actual four-angle occlusion status')
r={'status':'PASS_SCOPED_NATIVE_WITH_ART_QA_OPEN' if not errors else 'CHECK_FAILED','errors':errors,'notes':notes,'roles':roles,'contact':{'baselineMax':max(q.get('actualMaxGap',q['maxGapBefore']) for q in ca['records']),'candidateMax':max(q['actualMaxGap'] for q in cb['records']),'changedMatrices':cb['changedMatrices'],'missing':cb['missing'],'rejected':cb['rejected']},'nativeProbes':native,'frames':frames,'material':material,'shader':shader,'occlusion':occ,'limitations':['SwiftShader wall-time only; not physical device GPU FPS','native probes lowest2.5% world vertices, not all silhouette or root-lateral contacts','actual art, hero visibility, phone performance and CI separate gates']}
json.dump(r,open(root/'natural-world-final-QA.json','w'),indent=2)
print(json.dumps({k:v for k,v in r.items() if k not in ['occlusion','nativeProbes','shader']},indent=2));sys.exit(bool(errors))

