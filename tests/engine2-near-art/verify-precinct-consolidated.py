#!/usr/bin/env python3
"""Single offline gate for one consolidated capture; no browser or game reruns."""
import json,pathlib,collections,math,sys,hashlib
from PIL import Image,ImageDraw,ImageChops
root=pathlib.Path(__file__).resolve().parent
config=json.load(open(root/'turbo-precinct-044-config.json'))
qa=config.get('qa',{})
A=root/'rendered-shrine-precinct-final/C';B=root/'rendered-turbo-precinct-044/C'
load=lambda p,f:json.load(open(p/f))
a,b=load(A,'snapshot.json'),load(B,'snapshot.json')
ra,rb=load(A,'report.json'),load(B,'report.json')
aa,bb=load(A,'architecture-audit.json'),load(B,'architecture-audit.json')
support=load(B,'role-support.json');fade=load(B,'fade-report.json');timings=load(B,'timing.json')
errors=[];pending=[];notes=[]
def ck(ok,msg):
 if not ok:errors.append(msg)
def eq(x,y,t=1e-4):
 if isinstance(x,(int,float)) and isinstance(y,(int,float)):return abs(x-y)<=t
 if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(eq(i,j,t) for i,j in zip(x,y))
 if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(eq(x[k],y[k],t) for k in x)
 return x==y
for k in ['w','bank','profile']:ck(a[k]==b[k],k+' exact')
ck(aa['sourceInventory']==bb['sourceInventory'],'source architecture inventory exact')
ck(ra['errors']==rb['errors']==aa['errors']==bb['errors']==timings['errors']==[],'zero native errors')
worldfile=root/config.get('routes',{}).get('classic-world.mjs','classic-world-turbo-precinct-044.mjs')
ck(rb.get('historicalGitBlob')=='fa7869b2b20bbcdebdbd43e46eb33dd5e291825d','historical 181.0 root HTML pinned')
ck(rb['sourceHash']==hashlib.sha256(worldfile.read_bytes()).hexdigest(),'captured module hash matches served source')
# Explicit per-row manifest. Never remove unfamiliar fields by prefix.
# qa.itemManifest: [{kind:"move"|"add"|"visual",source:{key,x,y,authoredRadius},after:{key,x,y,authoredRadius},marker,allowedFields:[...]}]
# For each add/visual/move, source/after identity must match one record; allowedFields lists exact permitted fields only.
# WORLD preauthorized exact ART042 donor inventory; destinations come from actual
# native plan, never selected arbitrarily by reported destination alone.
worldFixture=load(root,'western-precinct-garden-fixture-manifest.json')
wf=worldFixture['allowedBaselineDonors'];sourceid=lambda k,x,y,r:(k,x,y,r)
pre={sourceid(q['key'],q['x'],q['y'],q['authoredRadius']):q for q in wf}
ck(len(pre)==len(wf)==83,'preauthorized exact 83 source donor inventory')
ck(collections.Counter(q['key'] for q in wf)=={'grass':78,'flower':5},'predeclared species 78 grass /5 flowers')
actualPlan=rb['enabled']['info']['status']['westGarden'];dest=actualPlan['changes']
ck(len(dest)==83 and actualPlan['moved']==83 and actualPlan['added']==0,'actual WEST moved exactly 83, zero additions')
ck(actualPlan['bounds']==worldFixture['bounds'] and actualPlan['counts']==worldFixture['counts'],'actual WEST precinct bounds/species count')
ck(len(a['items'])==len(b['items'])==2235,'exact 2235 original items, no extras')
seen=set();manifest=[]
markerFields={'westGarden','westGardenRecipe','westGardenRole','westGardenSourceX','westGardenSourceY','westGardenSourceR','westGardenSourceKey','westGardenSourceHeightScale'}
for c in dest:
 f,t=c['from'],c['to'];k=sourceid(c['key'],f['x'],f['y'],f['r'])
 ck(k in pre and k not in seen,'preapproved unique donor '+str(k))
 if k not in pre:continue
 seen.add(k);q=pre[k]
 baseline=a['items'][q['sourceSnapshotIndex']]
 ck(all(baseline[key]==q[key] for key in ['key','x','y','authoredRadius','integratedHeightScale','villageGroup']),'baseline donor index exact')
 ck(f['heightScale']==q['integratedHeightScale'],'reported original donor height scale')
 candidate=[y for y in b['items'] if y.get('westGarden') is True and (y.get('westGardenSourceKey'),y.get('westGardenSourceX'),y.get('westGardenSourceY'),y.get('westGardenSourceR'))==k]
 ck(len(candidate)==1,'native exact donor marker '+str(k))
 if len(candidate)!=1:continue
 y=candidate[0]
 ck(y['westGardenSourceHeightScale']==f['heightScale'] and y['integratedHeightScale']==t['heightScale'] and y['westGardenRecipe']==c['recipe'],'native donor height/recipe matches plan')
 ck((y['key'],y['x'],y['y'],y['authoredRadius'])==(c['key'],t['x'],t['y'],t['r']),'actual destination matches report')
 ck(y['r']<=q['renderRadius']+1e-6,'actual radius never enlarged')
 bounds=worldFixture['bounds'];rr=max(y['r'],y['authoredRadius'])
 ck(bounds['minX']<=y['x']-rr<=y['x']+rr<=bounds['maxX'] and bounds['minY']<=y['y']-rr<=y['y']+rr<=bounds['maxY'],'full destination radius inside approved precinct')
 manifest.append({'kind':'move','marker':'westGarden','source':{'key':c['key'],'x':f['x'],'y':f['y'],'authoredRadius':f['r']},'after':{'key':c['key'],'x':t['x'],'y':t['y'],'authoredRadius':t['r']},'allowedFields':['x','y','h','angle','integratedHeightScale','clear','actualClear']})
ck(seen==pre.keys(),'all preauthorized donors accounted, no extra')
ck(sum(q.get('westGarden') is True for q in b['items'])==83,'exact83 live westGarden markers')
# Optional explicit additional architecture/decoration markers only if declared by root.
if isinstance(qa.get('itemManifest'),list):manifest.extend(qa['itemManifest']);markerFields.update(qa.get('markerFields',[]))
for operation,groups in [('visual',qa.get('changedMarkers',[])),('add',qa.get('addedMarkers',[]))]:
 for group in groups:
  rows=group.get('records',[]);ck(len(rows)==group.get('count'),'declared marker count '+str(group.get('marker')))
  markerFields.update(group.get('fields',[]));markerFields.add(group['marker'])
  manifest.extend({**q,'marker':group['marker'],'kind':q.get('kind',operation)} for q in rows)
norm=lambda q:{k:v for k,v in q.items() if k not in markerFields}
sig=lambda q:json.dumps(norm(q),sort_keys=True,separators=(',',':'))
def identify(items,identity):
 out=[(i,q) for i,q in enumerate(items) if all(q.get(k)==v for k,v in identity.items())]
 ck(len(out)==1,'unique exact source/after identity '+str(identity))
 return out[0] if len(out)==1 else (None,None)
usedA=set();usedB=set();changed=[]
for m in manifest:
 kind=m.get('kind');ck(kind in ['move','add','visual'],'declared item operation')
 ib,y=identify(b['items'],m['after']); 
 if y is None:continue
 ck(ib not in usedB,'candidate item unique');usedB.add(ib)
 ck(m.get('marker') and y.get(m['marker']) is True,'active explicit marker')
 if kind=='add':
  ck(y['decorative'] and y['clear'] is True and y['actualClear'] is True,'new decoration clearance')
 else:
  ia,x=identify(a['items'],m['source'])
  if x is None:continue
  ck(ia not in usedA,'source item unique');usedA.add(ia)
  delta={k for k in set(norm(x))|set(norm(y)) if norm(x).get(k)!=norm(y).get(k)}
  ck(delta<=set(m.get('allowedFields',[])),'explicit changed fields '+str(delta))
  if kind=='move':
   ck(x['decorative'] and y['decorative'] and y['clear'] is True and y['actualClear'] is True,'moved decorative clearance')
   ck(y['key']==x['key'] and y['authoredRadius']<=x['authoredRadius'],'moved source species and radius bound')
  else:ck(all(x[k]==y[k] for k in ['x','y','key','authoredRadius','h']),'visual-only original physical metadata')
 changed.append({'kind':kind,'after':m['after']})
ck(collections.Counter(sig(q) for i,q in enumerate(a['items']) if i not in usedA)==collections.Counter(sig(q) for i,q in enumerate(b['items']) if i not in usedB),'all unselected original native records exact')
for i,y in enumerate(b['items']):
 if i not in usedB:ck(not any(y.get(k) is True for k in markerFields),'no undeclared active marker')
# static architecture rows exact except named visual targets, not dynamic cache roots
targets=set(qa.get('architectureTargets',[]));ta={q['id']:q for q in aa['placements']};tb={q['id']:q for q in bb['placements']}
ck(targets<=ta.keys()&tb.keys(),'declared target actual native rows present')
ck({k:v for k,v in ta.items() if k.startswith('static:') and k not in targets}=={k:v for k,v in tb.items() if k.startswith('static:') and k not in targets},'non-target static native architecture exact')
for k in targets:
 x,y=ta[k],tb[k]
 for f in ['authoredRadius','renderRadius','renderHeight','angle','x','z','scope','visualKey']:ck(x[f]==y[f],k+' original '+f)
 ck(all(eq(x['matrix'][i],y['matrix'][i]) for i in range(16) if i!=13),k+' original horizontal axes')
# Required native source-specific support hook avoids false generic shoe top classification.
# schema {placements:[{id,roles:[{role,samples:[{x,z,surfaceY,terrainY}]}],floor:[{x,z,surfaceY,terrainY}],upperSourcePreserved,missing}]}
# floor coverage must be explicitly nonzero; bottom roles and top roles distinct.
roles={}
if support is None:pending.append('native role-specific support hook absent')
elif 'placements' not in support:pending.append('role-specific support hook present but no normalized placements/full floor arrays; raw report preserved')
else:
 rows=support.get('placements',[]);sr={q['id']:q for q in rows}
 ck(sr.keys()==targets,'exact declared architecture support records')
 for k,q in sr.items():
  ck(q.get('missing',0)==0,'complete role-specific terrain probes '+k)
  ck(q.get('upperSourcePreserved') is True,'upper source identity proof '+k)
  rr={}
  for p in q.get('roles',[]):
   name=p['role'];samples=p['samples'];ck(len(samples)>0,'nonempty '+k+' '+name)
   gaps=[r['surfaceY']-r['terrainY'] for r in samples];rr[name]={'count':len(gaps),'max':max(gaps),'min':min(gaps)}
   if name in ['foundation-bottom','shoe-bottom','step-bottom','pier-bottom']:ck(max(gaps)<=.65,'actual bottom contact '+k+' '+name)
  expected=set(qa.get('supportRoles',{}).get(k,[]));ck(expected and expected<=rr.keys(),'required explicit support roles '+k)
  floors=q.get('floor',[]);ck(len(floors)>0,'full floor samples '+k)
  if floors:
   fg=[r['surfaceY']-r['terrainY'] for r in floors];ck(min(fg)>=.349,'full floor clearance '+k);rr['floor']={'count':len(fg),'minimum':min(fg)}
  roles[k]=rr
# Native actual source mesh budget by exact name (candidate names and ceilings configured).
for g in qa.get('geometryTargets',[]):
 q=next((x for x in rb['geometry'] if x['name']==g['name']),None)
 ck(q is not None and q['ready'] is True and q['tri']<=g['maxTriangles'] and q['verts']<=g['maxVertices'],'actual declared mesh/material budget '+g['name'])
 if q and g.get('texture'):ck(q['texture']==g['texture'],'actual shared texture '+g['name'])
fa={x['label']:x for x in ra['frames']};fb={x['label']:x for x in rb['frames']}
labels=['village-day-overhead','village-night-overhead','village-day-third','village-night-third'];frames={}
ck(all(k in fa and k in fb for k in labels),'all 4 paired frames')
for k in labels:
 if k not in fa or k not in fb:continue
 x,y=fa[k],fb[k]
 for j in ['position','time','camera','eye','target','lighting','rigs']:ck(eq(x[j],y[j]),k+' matched '+j)
 ck(y['rigs']==10,'10 rigs')
 delta=[v-u for u,v in zip(x['counts'],y['counts'])]
 cap=qa.get('budget',{});ck(delta[0]<=cap.get('maxExtraDraws',2),k+' draw budget')
 ck(delta[1]<=x['counts'][1]*cap.get('maxExtraTriangleFraction',.01),k+' triangle budget')
 ck(delta[2]<=cap.get('maxExtraTextures',0),k+' texture budget')
 i=Image.open(A/(k+'.png')).convert('RGB');j=Image.open(B/(k+'.png')).convert('RGB');ck(i.size==j.size,k+' matched resolution')
 h=ImageChops.difference(i,j).convert('L').histogram();z=Image.new('RGB',(i.width,i.height*2+48),'#15211b');d=ImageDraw.Draw(z);d.text((8,7),'042 archived actual native',fill='white');z.paste(i,(0,24));d.text((8,i.height+31),'044 candidate actual native',fill='white');z.paste(j,(0,i.height+48));z.save(root/(k+'-turbo-044-AB.jpg'),quality=93)
 frames[k]={'counts':[x['counts'],y['counts']],'delta':delta,'cpuMedianMs':[x['cpuMedianMs'],y['cpuMedianMs']],'candidateCpuP95Ms':y.get('cpuP95Ms'),'changedPixelsGt12':sum(h[13:])/sum(h)*100}
# Fade test only when actual triangle-aware hooks available. False positive prevented by exact instance geometry hit.
if fade['status'].startswith('PENDING'):pending.append(fade['status'])
elif fade['status']!='CAPTURED_PENDING_VERIFY':errors.append(fade['status'])
else:
 fixture=fade['fixture'];tree=fixture['tree'];rows=fade['rows'];ck([q['label'] for q in rows]==['fade-positive','fade-negative','fade-return'],'three actual fade states')
 def selectedpredict(r):return [t for t in r['prediction'] if t['key']==tree['key'] and math.hypot(t['x']-tree['x'],t['y']-tree['y'])<.001 and any(h['trianglesHit']>0 for h in t.get('hits',[]))]
 def selectedghost(r):
  return [(q,i) for q in r['inspection']['batches'] if q['key']==tree['key'] and q['ghostEnabled'] and q['alpha']<.5 for i in range(0,len(q['instances']),2) if math.hypot(q['instances'][i]-tree['matrix'][12],q['instances'][i+1]-tree['matrix'][14])<.025]
 for n,r in enumerate(rows):
  ck(eq(r['player'],fixture['p']) and r['rigs']==10 and r['time']==150,'same hero/time/10 actual rigs '+r['label'])
  ck(eq(r['inspection']['eye'],r['eye']) and eq(r['inspection']['player'],r['player']),'actual camera/player used by fade')
  positive=n!=1;ck(bool(selectedpredict(r))==positive,'actual selected triangle intersection '+r['label']);ck(len(selectedghost(r))==(1 if positive else 0),'exact selected ghost identity '+r['label'])
 notes.append('triangle ray proof excludes alpha holes unless ENGINE supplies opacity coverage; screenshots separately review hero and same target opaque return.')
r={'status':'CHECK_FAILED' if errors else 'QA_PENDING' if pending else 'PASS_SCOPE_WITH_ART_QA_OPEN','errors':errors,'pending':pending,'notes':notes,'changes':changed,'roleSupport':roles,'rawSupport':support,'frames':frames,'fade':fade,'timing':timings,'limitations':['archived cross-run native baseline; software timings not handset/GPU FPS','actual art acceptance, alpha coverage, gameplay navigation runtime regression and CI separate']}
json.dump(r,open(root/'turbo-precinct-044-QA.json','w'),indent=2)
print(json.dumps({k:v for k,v in r.items() if k not in ['fade','changes','rawSupport']},indent=2));sys.exit(1 if errors else 2 if pending else 0)

