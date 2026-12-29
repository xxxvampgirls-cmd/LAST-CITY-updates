import json,pathlib,collections,math,sys
from PIL import Image,ImageChops,ImageDraw
root=pathlib.Path(__file__).resolve().parent;A=root/'rendered-terrain-integration-candidate/C';B=root/'rendered-shrine-precinct-final/C'
def load(p,f):return json.load(open(p/f))
a,b=load(A,'snapshot.json'),load(B,'snapshot.json');ra,rb=load(A,'report.json'),load(B,'report.json');aa,bb=load(A,'architecture-audit.json'),load(B,'architecture-audit.json')
errors=[];notes=[]
def ck(v,m):
 if not v:errors.append(m)
def eq(x,y,t=1e-4):
 if isinstance(x,(int,float)) and isinstance(y,(int,float)):return abs(x-y)<=t
 if isinstance(x,list) and isinstance(y,list):return len(x)==len(y) and all(eq(i,j,t) for i,j in zip(x,y))
 if isinstance(x,dict) and isinstance(y,dict):return x.keys()==y.keys() and all(eq(x[k],y[k],t) for k in x)
 return x==y
def norm(q):return {k:v for k,v in q.items() if k!='westShrinePrecinct'}
def sig(q):return json.dumps(norm(q),sort_keys=True,separators=(',',':'))
for k in ['w','bank','profile']:ck(a[k]==b[k],k+' exact')
ck(len(a['items'])==len(b['items'])==2235,'2235 native source records')
ck(collections.Counter(map(sig,a['items']))==collections.Counter(map(sig,b['items'])),'all source items exact after marker normalization')
marked=[q for q in b['items'] if q.get('westShrinePrecinct')];ck(len(marked)==1 and marked[0]['key']=='shrine' and marked[0]['x']==1090 and marked[0]['y']==743,'exact one shrine marker')
ck(ra['errors']==rb['errors']==aa['errors']==bb['errors']==[],'zero native page/shader errors')
ck(aa['sourceInventory']==bb['sourceInventory'],'architecture source inventory exact')
sa,sb=ra['enabled']['info']['status'],rb['enabled']['info']['status']
w=sb['westShrineReport'];paint=sb['villagePrecinct']['paint']
for k in ['architectureTerrain','architecturePaint','treeGround','treeRootReports']:
 # Existing G pilot identical excluding elapsed timing metrics only
 def clean(x):
  if isinstance(x,dict):return {k:clean(v) for k,v in x.items() if k not in ['ms','prepareMs','wallMs']}
  if isinstance(x,list):return [clean(y) for y in x]
  return x
 ck(clean(sa[k])==clean(sb[k]),'prior G pilot unchanged '+k)
ta={q['id']:q for q in aa['placements']};tb={q['id']:q for q in bb['placements']};target='static:shrine:1090:743'
old,new=ta[target],tb[target]
# Inspect actual static placement source geometry/transform and samples, excluding dynamic cache differences.
stat=lambda d:{k:q for k,q in d.items() if k.startswith('static:') and k!=target}
ck(stat(ta)==stat(tb),'other static native architecture records exact')
if ta.keys()!=tb.keys():notes.append('dynamic cached roots differ: '+str(sorted(ta.keys()^tb.keys())))
for k in ['visualKey','authoredRadius','renderRadius','renderHeight','angle','x','z','scope']:ck(old[k]==new[k],'target source metadata '+k)
ck(eq(w['nativeOriginalMatrix'],old['matrix']) and eq(w['originalMatrix'],old['matrix']),'original target actual matrix')
ck(eq(w['actualMatrix'],new['matrix']),'actual target matrix report')
ck(all(eq(old['matrix'][i],new['matrix'][i]) for i in range(16) if i!=13),'Y-only visual datum')
ck(eq(old['matrix'][13]-new['matrix'][13],w['datumDrop']),'reported visual datum drop')
ck(w['sourceTriangles']==old['geometry']['triangles']==6676 and w['sourceVertices']==old['geometry']['vertices']==13673,'source GLB counts')
ck(w['triangles']==new['geometry']['triangles']<=6676 and w['vertices']==new['geometry']['vertices']<=13673,'candidate source geometry budget')
ck(w['retained']==6532 and w['removedContained']==96 and w['removedOldFooting']==48,'retained source triangle declaration')
ck(w['visualOnly'] is True and w['minFloorClearance']>=.349 and w['floorSamples']>0,'actual terrain visible floor planned clearance')
ck(w['edgeSamples']>0 and w['edgeGap']<=-.68,'actual terrain full foundation edge support')
ck(w['entryTopY']>w['entryTerrainY'] and len(w['stairs'])==5,'entry visible and 5 steps')
# independent actual native low probes and ground plane; note footing contact samples reflect lowest geometry set, not source topology.
def contacts(q):
 s=[x for x in q['samples'] if x['kind'] in ['contact_vertex','contact_edge'] and x.get('supportY') is not None and x.get('terrainY') is not None]
 return {'count':len(s),'maxGap':max(x['supportY']-x['terrainY'] for x in s),'minGap':min(x['supportY']-x['terrainY'] for x in s),'kinds':collections.Counter(x['kind'] for x in q['samples'])}
before,after=contacts(old),contacts(new)
ck(after['maxGap']<=.65,'independent native contact residual')
geom=next(q for q in rb['geometry'] if q['name']=='classic / shrine:west-precinct')
ck(geom['verts']==w['vertices'] and geom['tri']==w['triangles'] and geom['ready'] is True,'actual mesh and ready texture')
ck(paint['version']=='shrine-entry-precinct-v1' and paint['moved']==paint['added']==paint['extraTextures']==paint['extraDraws']==0,'paint only')
ck(paint['oldPainterClipped'] is True and paint['mirrorPreserved'] is True,'mirror old paint preserved')
mask=[[q['x'],q['y']] if isinstance(q,dict) else q for q in paint['mask']];ck(mask==[[1051,749],[1088,747],[1120,777],[1247,783],[1249,955],[1091,955],[1050,815]],'declared exact local raster mask')
# Coarse 96x96 downsample may span up to one texel beyond exact raster mask. Keep all mismatches transparent.
def inside(x,y,p):
 c=False
 for (a,b),(d,e) in zip(p,p[1:]+p[:1]):
  if (b>y)!=(e>y) and x<(d-a)*(y-b)/(e-b)+a:c=not c
 return c
def dist(x,y,p):
 return min(math.hypot(x-(a+(d-a)*t),y-(b+(e-b)*t)) for (a,b),(d,e) in zip(p,p[1:]+p[:1]) for t in [max(0,min(1,((x-a)*(d-a)+(y-b)*(e-b))/((d-a)**2+(e-b)**2)))])
p,q=a['palette'],b['palette'];N=p['width'];ck(q['width']==N and len(p['rgba'])==len(q['rgba']),'coarse native palette dimensions')
outside=[];changes=[]
for i in range(N*N):
 delta=max(abs(x-y) for x,y in zip(p['rgba'][i*4:i*4+4],q['rgba'][i*4:i*4+4]))
 if delta:
  x=(i%N+.5)*3000/N;y=(i//N+.5)*3000/N;row=[x,y,delta];changes.append(row)
  if not inside(x,y,mask) and dist(x,y,mask)>3000/N*math.sqrt(2):outside.append(row)
ck(not any(q[2]>1 for q in outside),'no significant coarse palette modifications outside mask+1texel')
fa={q['label']:q for q in ra['frames']};fb={q['label']:q for q in rb['frames']};matched=['village-day-overhead','village-night-overhead','village-day-third','village-night-third']
ck(all(z in fb and z in fa for z in matched) and all(z in fb for z in ['shrine-close-day','shrine-close-night']),'4 native matched,2 unmatched close')
frames={}
for label in matched:
 p,q=fa[label],fb[label]
 for k in ['time','camera','position','eye','target','lighting','rigs']:ck(eq(p[k],q[k]),label+' matched '+k)
 ck(q['rigs']==10,'10 rigs')
 x=Image.open(A/(label+'.png')).convert('RGB');y=Image.open(B/(label+'.png')).convert('RGB');ck(x.size==y.size,'matched resolution')
 hist=ImageChops.difference(x,y).convert('L').histogram();pic=Image.new('RGB',(x.width,x.height*2+48),'#15211b');d=ImageDraw.Draw(pic);d.text((8,7),'G actual native archived',fill='white');pic.paste(x,(0,24));d.text((8,x.height+31),'Shrine precinct actual native',fill='white');pic.paste(y,(0,x.height+48));pic.save(root/(label+'-shrine-AB.jpg'),quality=93)
 frames[label]={'counts':[p['counts'],q['counts']],'delta':[v-u for u,v in zip(p['counts'],q['counts'])],'cpuMedianMs':[p['cpuMedianMs'],q['cpuMedianMs']],'changedPixelsGt12':sum(hist[13:])/sum(hist)*100}
r={'status':'PASS_SCOPED_NATIVE_WITH_ART_QA_OPEN' if not errors else 'CHECK_FAILED','errors':errors,'notes':notes,'shrineReport':w,'mesh':geom,'contacts':[before,after],'palette':{'changeCount':len(changes),'outside':outside},'paint':paint,'frames':frames,'unmatchedClose':['shrine-close-day','shrine-close-night'],'limitations':['native architecture low contacts are not all surfaces; floor planned over actual terrain','same state archived cross-run, dynamic cache may differ','headless timings not phone FPS','art approval separate']}
json.dump(r,open(root/'shrine-precinct-final-QA.json','w'),indent=2)
print(json.dumps({k:v for k,v in r.items() if k not in ['shrineReport','paint']},indent=2));sys.exit(bool(errors))

