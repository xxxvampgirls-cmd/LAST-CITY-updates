#!/usr/bin/env python3
"""Single offline gate for one consolidated capture; no browser or game reruns."""
import json,pathlib,collections,math,sys,hashlib
from PIL import Image,ImageDraw,ImageChops
root=pathlib.Path(__file__).resolve().parent
config=json.load(open(root/'art-arch-pr222-config.json'))
qa=config.get('qa',{})
A=root/'rendered-turbo-precinct-044/C';B=root/'rendered-art-arch-pr222/C'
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
worldfile=root/config.get('routes',{}).get('classic-world.mjs','classic-world-art-arch-pr222.mjs')
ck(rb.get('historicalGitBlob')=='fa7869b2b20bbcdebdbd43e46eb33dd5e291825d','historical 181.0 root HTML pinned')
ck(rb['sourceHash']==hashlib.sha256(worldfile.read_bytes()).hexdigest(),'captured module hash matches served source')
# Explicit per-row manifest. Never remove unfamiliar fields by prefix.
# qa.itemManifest: [{kind:"move"|"add"|"visual",source:{key,x,y,authoredRadius},after:{key,x,y,authoredRadius},marker,allowedFields:[...]}]
# For each add/visual/move, source/after identity must match one record; allowedFields lists exact permitted fields only.
# Exact new candidate visual identities and allowed fields must be explicit;
# all existing 044 westGarden records and their markers are retained unless
# individually declared otherwise. Do not strip historical markers.
manifest=qa.get('itemManifest')
markerFields=set(qa.get('markerFields',[]))
ck(isinstance(manifest,list),'explicit reviewed candidate visual source manifest')
manifest=manifest or []
for group in qa.get('changedMarkers',[]):
 rows=group.get('records',[]);ck(len(rows)==group.get('count'),'declared marker count')
 markerFields.update(group.get('fields',[]));markerFields.add(group['marker'])
 manifest.extend({**q,'marker':group['marker'],'kind':q.get('kind','visual')} for q in rows)
ck(len(a['items'])==len(b['items'])==2235,'2235 exact native source records')
ck(not qa.get('addedMarkers'),'no unapproved new positions')
norm=lambda q:{k:v for k,v in q.items() if k not in markerFields}
sig=lambda q:json.dumps(norm(q),sort_keys=True,separators=(',',':'))
def identify(items,identity):
 out=[(i,q) for i,q in enumerate(items) if all(q.get(k)==v for k,v in identity.items())]
 ck(len(out)==1,'unique exact source/after identity '+str(identity))
 return out[0] if len(out)==1 else (None,None)
usedA=set();usedB=set();changed=[]
for m in manifest:
 kind=m.get('kind');ck(kind in ['move','visual'],'no new geometry positions without owner-approved manifest')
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
  else:ck(all(x[k]==y[k] for k in ['x','y','authoredRadius','h']),'visual-only original physical metadata')
 changed.append({'kind':kind,'after':m['after']})
ck(collections.Counter(sig(q) for i,q in enumerate(a['items']) if i not in usedA)==collections.Counter(sig(q) for i,q in enumerate(b['items']) if i not in usedB),'all unselected original native records exact')
for i,y in enumerate(b['items']):
 if i not in usedB:ck(not any(y.get(k) is True for k in markerFields),'no undeclared active marker')
# static architecture rows exact except named visual targets, not dynamic cache roots
targets=set(qa.get('architectureTargets',[]));ta={q['id']:q for q in aa['placements']};tb={q['id']:q for q in bb['placements']}
mapping={k:qa.get('architectureIdMap',{}).get(k,k) for k in targets}
ck(targets and targets<=ta.keys() and set(mapping.values())<=tb.keys(),'explicit old/new target native rows present')
ck({k:v for k,v in ta.items() if k.startswith('static:') and k not in targets}=={k:v for k,v in tb.items() if k.startswith('static:') and k not in set(mapping.values())},'non-target static native architecture exact')
bounds={}
for k,n in mapping.items():
 x,y=ta[k],tb[n]
 for f in ['authoredRadius','renderRadius','renderHeight','angle','x','z','scope']:ck(x[f]==y[f],k+' original '+f)
 ck(y['visualKey']==qa.get('visualKeys',{}).get(k,x['visualKey']),k+' explicit candidate visual key')
 ck(all(eq(x['matrix'][i],y['matrix'][i]) for i in range(16) if i!=13),k+' original horizontal matrix axes')
 # New geometry must remain inside an explicitly approved max native AABB;
 # floor adaptations may extend downward only within that manifest.
 limits=qa.get('approvedBounds',{}).get(k)
 ck(limits is not None,k+' explicit approved world AABB')
 if limits:
  lo,hi=y['meshAABB'];ck(all(lo[i]>=limits[0][i]-1e-4 and hi[i]<=limits[1][i]+1e-4 for i in range(3)),k+' actual AABB within approved envelope')
 bounds[k]={'before':x['meshAABB'],'after':y['meshAABB'],'geometry':[x['geometry'],y['geometry']],'limits':limits}
# Required native source-specific support hook avoids false generic shoe top classification.
# schema {placements:[{id,roles:[{role,samples:[{x,z,surfaceY,terrainY}]}],floor:[{x,z,surfaceY,terrainY}],upperSourcePreserved,missing}]}
# floor coverage must be explicitly nonzero; bottom roles and top roles distinct.
roles={}
if support is None:pending.append('native role-specific support hook absent')
elif 'placements' not in support:pending.append('role-specific support hook present but no normalized placements/full floor arrays; raw report preserved')
else:
 rows=support.get('placements',[]);sr={q['id']:q for q in rows}
 ck(sr.keys()==set(mapping.values()),'exact declared architecture support records')
 for k,q in sr.items():
  ck(q.get('missing',0)==0,'complete role-specific terrain probes '+k)
  ck(q.get('upperSourcePreserved') is True or k in qa.get('approvedUpperRedesign',[]),'upper source identity or explicitly reviewed replacement '+k)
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
# Actual integrated adapter audit and actual native buffer checks, separate from
# full-ground positive clearance versus historic planned 0.35 margin.
adapter=support.get('arch222',{}) if support else {};full=support.get('fullGround',{}) if support else {}
expectedAdapters={'shrine','ruin-smart','ruin-architect'}
ck(set(adapter)==expectedAdapters,'exact three integrated modular adapter audits')
for name,r in adapter.items():
 q=r.get('report',{});audit=r.get('audit',{});before=r.get('srcAudit',{});after=audit.get('mesh',{})
 ck(r.get('ok') is True,name+' adapter accepted, no fallback')
 ck(q.get('unchangedMatrix') is True and q.get('unchangedFoundation') is True,name+' retained transform and foundation')
 ck(audit.get('outside')==audit.get('maskViolations')==0 and audit.get('expansion') is False,name+' no radius/mask/bounds expansion')
 ck(audit.get('collisionUnchanged') is True and audit.get('transformUnchanged') is True,name+' protected collision/transform')
 for metric in ['degenerate','inverted','normalOutliers']:
  ck(metric in before and metric in after and after[metric]<=before[metric],name+' source mesh nonregression '+metric)
 ck(q.get('triangles',math.inf)<=q.get('baseTriangles',-1) and q.get('vertices',math.inf)<=q.get('baseVertices',-1),name+' source metric no growth')
 if name!='shrine':
  ff=q.get('floorSupport',[]);ck(len(ff)>0,name+' new debris floor support samples')
  ck(all(math.isfinite(x['gap']) and abs(x['gap'])<=.65 for x in ff),name+' debris contact with retained floor')
ck(set(full)==set(mapping.values()),'full-ground actual target coverage')
for k,q in full.items():
 ck(q.get('ok') is True and q.get('supportReady') is True and q.get('supportMissing')==0 and q.get('missing')==0,k+' complete full-ground terrain/support')
 ck(q['floorClearance']>=-.001,k+' full actual floor nonpenetration')
 if q['floorClearance']<.35:notes.append(k+' measured full footprint clearance '+str(q['floorClearance'])+' < planned .35, positive only; retain warning and no lower datum')
 for note in q.get('warnings',[]):notes.append(k+' '+note)
# Native actual source mesh budget by exact name (candidate names and ceilings configured).
for g in qa.get('geometryTargets',[]):
 q=next((x for x in rb['geometry'] if x['name']==g['name']),None)
 ck(q is not None and q['ready'] is True and q['tri']<=g['maxTriangles'] and q['verts']<=g['maxVertices'],'actual declared mesh/material budget '+g['name'])
 if q and g.get('texture'):ck(q['texture']==g['texture'],'actual shared texture '+g['name'])
assets=load(B,'asset-manifest.json');assetCfg=config.get('assetManifest',[])
ck(len(assets)==len(assetCfg)>0,'exact declared candidate asset inventory')
for spec,row in zip(assetCfg,assets):
 p=(root/spec['path']).resolve()
 ck(spec['path']==row['path'] and row['bytes']==p.stat().st_size and row['bytes']<=25*1024*1024,'asset 25MiB bound '+spec['path'])
 h=hashlib.sha256(p.read_bytes()).hexdigest()
 ck(h==row['sha256'] and (not spec.get('sha256') or h==spec['sha256']),'exact asset hash '+spec['path'])
textures=load(B,'texture-ownership.json');game=load(B,'gameplay-proof.json')
ck(game['size']==3000 and len(game['probes'])>0 and len(game['obstacles'])>0 and len(game['cover'])>0,'actual candidate gameplay smoke inventory')
ck(all(isinstance(q['free'],bool) and isinstance(q['cover'],bool) for q in game['probes']),'actual probe query types')
ck(len(game['bridges'])>0,'actual bridge state inventory')
# 044 lacks comparable runtime collision/stealth/bridge and named texture inventory:
# exact canonical world/bank/source check above is the available A/B evidence.
notes.append('Candidate only actual gameplay probe grid; 044 archived lacks matched runtime nav grid. Full navigation, stealth and bridge regression remains release gate.')
notes.append('044 archived named texture ownership unavailable; strict counts retained, no per-name attribution claims.')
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
 ck(delta[2]<=0,k+' strict texture budget vs 044')
 tex=textures.get(k);ck(tex is not None and tex['count']==y['counts'][2] and len(tex['wrappers'])==tex['count'],k+' actual named texture inventory matches scene count')
 i=Image.open(A/(k+'.png')).convert('RGB');j=Image.open(B/(k+'.png')).convert('RGB');ck(i.size==j.size,k+' matched resolution')
 h=ImageChops.difference(i,j).convert('L').histogram();z=Image.new('RGB',(i.width,i.height*2+48),'#15211b');d=ImageDraw.Draw(z);d.text((8,7),'044 archived actual native',fill='white');z.paste(i,(0,24));d.text((8,i.height+31),'PR222 candidate actual native',fill='white');z.paste(j,(0,i.height+48));z.save(root/(k+'-art-arch-pr222-AB.jpg'),quality=93)
 frames[k]={'counts':[x['counts'],y['counts']],'delta':delta,'cpuMedianMs':[x['cpuMedianMs'],y['cpuMedianMs']],'candidateCpuP95Ms':y.get('cpuP95Ms'),'changedPixelsGt12':sum(h[13:])/sum(h)*100}
# Each target must have at least one actual visible native buffer+material proof.
nativeByKey={k:[] for k in expectedAdapters}
for label,frame in fb.items():
 for q in frame.get('modularNative',[]):
  k=q['key'];ck(k in nativeByKey,'no undeclared native modular target')
  if k not in nativeByKey:continue
  if q.get('valid') is None:continue # genuinely not visible in this camera; no claim
  ck(q.get('valid') is True,label+' '+k+' actual native mesh valid')
  if q.get('valid') is True:
   ck(all(q.get(j,math.inf)<1e-4 for j in ['positionDelta','normalDelta','uvDelta','colorDelta']) and q.get('indexDelta')==0 and q.get('matrixDelta',math.inf)<1e-5,label+' '+k+' exact buffer/Float32 matrix')
   ck(q.get('materialId') is not None and any(t.get('name')=='Nature fortress trim' for t in q.get('textureIds',[])),label+' '+k+' shared actual material')
   nativeByKey[k].append({'label':label,'vertices':q['vertices'],'triangles':q['triangles'],'matrixDelta':q['matrixDelta'],'materialId':q['materialId'],'textureIds':q['textureIds']})
for k,rows in nativeByKey.items():
 ck(bool(rows),k+' at least one visible actual buffer proof')
 if rows and k in adapter:
  report=adapter[k]['report'];ck(all(q['vertices']==report['vertices'] and q['triangles']==report['triangles'] for q in rows),k+' actual mesh counts match adapter')
# Close-up proof is candidate-only, with the whole footprint and nominal Ronin H48 reference.
# Art judgment (actual hero visibility / broken roof / support / door / steps) is manual.
closePlan=qa.get('closeViews',[])
if not closePlan:pending.append('declared close footprint/door/step/broken roof views absent')
closeProof=[]
for plan in closePlan:
 label=plan['label'];q=fb.get(label)
 ck(q is not None and (B/(label+'.png')).is_file(),label+' actual diagnostic close frame')
 if q:
  ck(q['rigs']==10 and q['camera']==0,label+' actual perspective and ten rigs')
  ck(set(plan.get('focusParts',[]))<=set(['footprint','door','step','roof','support','hero']),label+' known requested visual features')
  closeProof.append({'label':label,'target':plan.get('targetId'),'focusParts':plan.get('focusParts',[]),'nominalHeroHeight':48,'actualCounts':q['counts'],'visualProof':'manual art inspection required; nominal reference not measured hero mesh AABB'})
coverage=set(part for q in closeProof for part in q['focusParts'])
if closeProof:ck({'footprint','door','step','roof','support','hero'}<=coverage,'close coverage of whole footprint and requested details')
# Fade test only when actual triangle-aware hooks available. False positive prevented by exact instance geometry hit.
if fade['status']=='NOT_REPEATED_PREVIOUS_TARGETED_GATE':notes.append('prior 044 fade target proof reused; no new camera/tree changes assumed unless declared')
elif fade['status'].startswith('PENDING'):pending.append(fade['status'])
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
r={'status':'CHECK_FAILED' if errors else 'QA_PENDING' if pending else 'PASS_SCOPE_WITH_ART_QA_OPEN','errors':errors,'pending':pending,'notes':notes,'changes':changed,'roleSupport':roles,'rawSupport':support,'bounds':bounds,'adapterAudit':{k:{'ok':v.get('ok'),'mesh':v.get('audit',{}).get('mesh'),'source':v.get('srcAudit'),'report':{k:z for k,z in v.get('report',{}).items() if k!='floorSupport'}} for k,v in adapter.items()},'fullGround':full,'nativeByKey':nativeByKey,'assets':assets,'textureInventory':{k:{'count':v['count'],'distinctKnownInternal':v['distinctKnownInternal'],'unknownInternal':v['unknownInternal']} for k,v in textures.items()},'gameplayProof':{'probeCount':len(game['probes']),'obstacles':len(game['obstacles']),'cover':len(game['cover']),'bridges':game['bridges']},'frames':frames,'closeProof':closeProof,'fade':fade,'timing':timings,'limitations':['archived cross-run native baseline; software timings not handset/GPU FPS','actual art acceptance, alpha coverage, gameplay navigation runtime regression and CI separate']}
json.dump(r,open(root/'art-arch-pr222-QA.json','w'),indent=2)
print(json.dumps({k:v for k,v in r.items() if k not in ['fade','changes','rawSupport','adapterAudit','nativeByKey']},indent=2));sys.exit(1 if errors else 2 if pending else 0)

