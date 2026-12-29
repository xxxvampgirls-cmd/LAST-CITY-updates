#!/usr/bin/env python3
"""Architect F pier-founded second-ruin pilot: archived D vs fresh F, offline evidence only."""
import argparse,collections,hashlib,json,math,re,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
LABELS={'village-day-overhead','village-night-overhead','village-day-third','village-night-third','village-mirror-overhead'}
TARGET=(1322.2254839696195,914.641624241664)
def req(ok,msg):
    if not ok:raise AssertionError(msg)
def load(p):return json.loads(p.read_text())
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'))
def ctr(x):return collections.Counter(map(canon,x))
def mark(a):return bool(a.get('gardenRole') or a.get('integrated') or a.get('gardenComplex') is not None or a.get('gardenSourceX') is not None)
def target(a):return a['key'] in ('ruin','ruin-architect') and (a['x'],a['y'])==TARGET
def fin(v):return type(v) in (int,float) and math.isfinite(v)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--before',type=Path,default=Path('rendered-architect-ruin/C'));ap.add_argument('--after',type=Path,default=Path('rendered-architect-ruin-terrace/C'));ap.add_argument('--output',type=Path,default=Path('architect-ruin-f-independent-comparison.json'));ap.add_argument('--contact-radius',type=float,default=72.0);ap.add_argument('--model-report',type=Path,default=Path('architect-ruin-foundation-f-report.json'));ap.add_argument('--model-glb',type=Path,default=Path('architect-ruin-foundation-f.glb'));ap.add_argument('--labels',default=','.join(sorted(LABELS)));o=ap.parse_args();labels=set(o.labels.split(','));req(labels<=LABELS and len(labels)>=2,'invalid scoped native labels');req(fin(o.contact_radius) and 0<o.contact_radius<=72,'contact radius out of QA bound')
    paths={'D':o.before,'F':o.after}; missing=[str(p/f) for p in paths.values() for f in ['snapshot.json','report.json',*[l+'.png' for l in labels]] if not (p/f).is_file()]
    if missing:print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False}));return 2
    s={p:load(paths[p]/'snapshot.json') for p in paths};r={p:load(paths[p]/'report.json') for p in paths};c,d=s['D'],s['F']
    req(all(c.get(k)==d.get(k) and k in c and k in d for k in ('w','bank','profile')),'authoritative world/bank/profile changed')
    req(len(c['items'])==len(d['items'])==2235,'instance budget altered')
    for p in paths:
        req(r[p]['profile'] in ('C','F','D') and r[p]['errors']==[],f'{p} wrong native query profile or renderer errors')
        req(all(all(fin(x.get(k)) for k in ('x','y','r','h','angle','authoredRadius')) and min(x['r'],x['h'],x['authoredRadius'])>0 for x in s[p]['items']),f'{p} invalid dimensions')
    req(ctr(x for x in c['items'] if mark(x))==ctr(x for x in d['items'] if mark(x)) and sum(mark(x) for x in c['items'])==272,'F-marked transforms/ground contact changed')
    req(ctr(x for x in c['items'] if x['village'])==ctr(x for x in d['items'] if x['village']) and sum(x['village'] for x in c['items'])==166,'village transforms changed')
    req(all(x['clear'] and x['actualClear'] for x in d['items'] if x['village']),'village native clearance invalid')
    req(ctr(x for x in c['items'] if not target(x))==ctr(x for x in d['items'] if not target(x)),'non-target item changed, including first ruin or decoration')
    tc,td=[[x for x in s[p]['items'] if target(x)] for p in paths];req(len(tc)==len(td)==1,'second target identity ambiguous');tc,td=tc[0],td[0]
    req(tc['key']==td['key']=='ruin-architect' and {k:v for k,v in tc.items() if k!='key'}=={k:v for k,v in td.items() if k!='key'},'second ruin key not sole change; native dimensions differ')
    ckeys,dkeys=[collections.Counter((x['key'],x['decorative']) for x in s[p]['items']) for p in paths];req(ckeys==dkeys,'species inventory unexpected')
    geo={p:{q['name']:q for q in r[p]['geometry']} for p in paths};req(geo['D'].keys()==geo['F'].keys(),'unexpected geometry key delta')
    for k in geo['D']:
        if k=='classic / ruin-architect':continue
        req({a:b for a,b in geo['D'][k].items() if a!='uid'}=={a:b for a,b in geo['F'][k].items() if a!='uid'},'old geometry/trim changed: '+k)
    req(geo['D']['classic / ruin']['tri']==1572 and geo['D']['classic / ruin-architect']['tri']==1479,'original D ruin geometry not observed');first=geo['F']['classic / ruin-smart'];req(first['tri']==1310 and first['texture']=='Nature fortress trim' and first['ready'] is True,'first smart ruin changed/not ready')
    new=geo['F']['classic / ruin-architect'];req(0<new['tri']<=1572 and new['texture']=='Nature fortress trim' and new['ready'] is True,'second ruin triangle cap or existing trim invalid')
    model=load(o.model_report);priorModel=load(Path('architect-ruin-collapsed-hall-report.json'))
    b0,b1=priorModel['bounds'],model['bounds'];req(all(b1[0][i]>=b0[0][i]-1e-6 and b1[1][i]<=b0[1][i]+1e-6 for i in (0,2)) and abs(b1[1][1]-b0[1][1])<=1e-6 and abs(b1[0][1]-b0[0][1])<=1e-6 and model['onePrimitive'] is True and model['triangles']==new['tri'] and model['triangles']<=1572,'candidate source envelope enlarged or top/base/budget inconsistent with native')
    req(hashlib.sha256(o.model_glb.read_bytes()).hexdigest()==model['sha256'],'candidate native source file checksum mismatch')
    contact=r['F']['foundationContact'];paint=r['F']['foundationPaint']
    req(contact['rejected']==0 and contact['changedVertices']>0 and contact['untouchedUpper']>0 and contact['uniqueXY']>0,'foundation contact incomplete/rejected or no underfill')
    req(all(fin(contact[k]) for k in ('maxDrop','maxGapBefore','maxGapAfter')) and 0<contact['maxDrop']<=32+1e-6 and contact['maxGapBefore']>0 and contact['maxGapAfter']<=1e-4,'foundation runtime contact gap/drop invalid')
    samples=contact['samples'];req(len(samples)+contact['untouchedUpper']==new['verts'] and len({q['index'] for q in samples})==len(samples),'foundation vertex audit incomplete/duplicate')
    req(all(type(q['index']) is int and 0<=q['index']<new['verts'] and all(fin(q[k]) for k in ('x','z','beforeY','terrainY','afterY','gapBefore','gapAfter')) for q in samples),'invalid foundation runtime vertex data')
    for q in samples:
        req(math.hypot(q['x']-TARGET[0],q['z']-TARGET[1])<=math.sqrt(2)*tc['r']+1e-5,'foundation correction outside original physical footprint')
        req(abs(q['beforeY']-q['terrainY']-q['gapBefore'])<1e-4 and abs(q['afterY']-q['terrainY']-q['gapAfter'])<1e-4 and q['gapAfter']<=1e-4,'runtime terrain/sample gap inconsistent')
        req(-1e-5<=q['beforeY']-q['afterY']<=32+1e-4,'foundation vertex moved upward or beyond visual cap')
    req(sum(q['beforeY']-q['afterY']>1e-5 for q in samples)==contact['changedVertices'],'changed vertex count not corroborated by native samples')
    req(abs(max(q['beforeY']-q['afterY'] for q in samples)-contact['maxDrop'])<1e-4,'native max drop not corroborated')
    req(abs(max(q['gapBefore'] for q in samples)-contact['maxGapBefore'])<1e-4,'native max before gap not corroborated')
    req(contact['edgeRejected']==0 and contact['edgeCount']>0 and contact['edgeSamples']>=contact['edgeCount'] and fin(contact['maxEdgeGapBefore']) and fin(contact['maxEdgeGapAfter']) and contact['maxEdgeGapAfter']<=1e-4,'foundation edge interpolation remains unsupported/rejected')
    runtime=r['F']['runtimeAudit']
    req(runtime['uvCount']==runtime['rawCount']==new['verts']*2 and 0<=runtime['maxRawDelta']<1e-6 and runtime['invertY'] is True,'native UV orientation, atlas invertY or stream size differs')
    upload=contact['nativeUpload'];req(upload['indicesEqual'] is True and 0<=upload['maxHorizontalDelta']<=1e-6 and 0<=upload['maxUpperYDelta']<=1e-6 and 0<=upload['maxUVDelta']<=1e-6,'runtime source X/Z, upper Y, UV or indices changed')
    nb0,nb1=upload['sourceBounds'],upload['runtimeBounds'];req(all(abs(nb0[j][i]-nb1[j][i])<=1e-6 for j in (0,1) for i in (0,2)) and abs(nb0[1][1]-nb1[1][1])<=1e-6 and nb1[0][1]<=nb0[0][1],'native runtime horizontal/top bounds changed');req(all(abs(nb0[j][i]-b1[j][i])<=1e-6 for j in (0,1) for i in (0,1,2)),'native source bounds differ from checked GLB')
    req(runtime['meshVertices']==new['verts'] and runtime['allNormalsFinite'] is True and runtime['maxMeshVertexGap']<=1e-4 and 0<=runtime['maxSampleDisagreement']<1e-3,'runtime mesh/normal upload or terrain contact mismatch')
    req(paint['paintedPixels']>0 and 0<paint['maxChangedRadius']<=paint['maxRadius']<=o.contact_radius and paint['extraTextures']==paint['extraDraws']==0 and paint['patches']==paint['supports']==4 and paint['version']=='ruin-pier-contact-v1','foundation paint outside budget/envelope')
    req(len(paint['supportProfiles'])==4 and {q['id'] for q in paint['supportProfiles']}=={0,1,2,3} and all(math.hypot(q['x']-TARGET[0],q['y']-TARGET[1])+max(q['rx'],q['rz'])<=72+1e-6 for q in paint['supportProfiles']),'pier contact support maps invalid')
    req(all(fin(paint['bounds'][k]) for k in ('minX','minY','maxX','maxY')) and paint['bounds']['minX']>=TARGET[0]-o.contact_radius-1e-6 and paint['bounds']['maxX']<=TARGET[0]+o.contact_radius+1e-6 and paint['bounds']['minY']>=TARGET[1]-o.contact_radius-1e-6 and paint['bounds']['maxY']<=TARGET[1]+o.contact_radius+1e-6,'foundation paint bounds outside target')
    # Downsampled 96×96 native palette: permit differences only inside full contact
    # envelope + half diagonal of one sample cell (22.1 units). One-sided target.
    req(c['palette']['width']==d['palette']['width']==96,'native palette size changed')
    p0=np.array(c['palette']['rgba'],dtype=np.int16).reshape(96,96,4);p1=np.array(d['palette']['rgba'],dtype=np.int16).reshape(96,96,4)
    cells=np.argwhere(np.any(p0!=p1,axis=2));extent=max((math.hypot((x+.5)*3000/96-TARGET[0],(y+.5)*3000/96-TARGET[1]) for y,x in cells),default=0)
    req(extent<=paint['maxRadius']+math.sqrt(2)*3000/192+1e-6,'native palette changed outside target contact envelope')
    paletteAudit={'changedCells':len(cells),'maxSampleCenterDistance':extent,'maxContactRadius':o.contact_radius,'sampleHalfDiagonal':math.sqrt(2)*3000/192}
    plans={p:r[p]['enabled']['info']['status']['villagePrecinct'] for p in paths};norm=lambda v:{**v,'paint':{k:w for k,w in v['paint'].items() if k!='ms'}};req(norm(plans['D'])==norm(plans['F']),'mosaic plan unexpectedly changed')
    # Verify previously selected crown geometry preserved. Material IDs in shell names may vary by boot.
    t={p:{x['name']:x for x in r[p]['towerGeometry']} for p in paths};req(t['D'].keys()==t['F'].keys(),'captured tower root inventory differs')
    normalize=lambda x:{**x,'name':re.sub(r' shell \d+-(\d+)',' shell *-\\1',x['name'])}
    for k in t['D']:
        a,b=t['D'][k],t['F'][k];req(a['position']==b['position'] and ctr(normalize(q) for q in a['parts'])==ctr(normalize(q) for q in b['parts']),f'captured tower geometry/position changed: {k}')
    fs={p:{x['label']:x for x in r[p]['frames']} for p in paths};req(labels<=fs['D'].keys() and labels<=fs['F'].keys() and all(len(fs[p])==len(r[p]['frames']) for p in paths),'missing/duplicate matched labels')
    rows=[];o.output.parent.mkdir(parents=True,exist_ok=True)
    for l in sorted(labels):
        x,y=fs['D'][l],fs['F'][l];req(all(x[k]==y[k] for k in ('position','time','camera','lighting')) and x['rigs']==y['rigs']==10,f'{l} native match state differs')
        req(all(len(x[k])==len(y[k])==3 and max(abs(a-b) for a,b in zip(x[k],y[k]))<.2 for k in ('eye','target')),f'{l} unmatched camera')
        for f in (x,y):req(len(f['counts'])==3 and all(fin(v) and v>0 for v in f['counts']) and len(f['countsTail'])==3 and f['countsTail'][-1]==f['counts'] and all(len(q)==3 and all(fin(v) and v>0 for v in q) for q in f['countsTail']),f'{l} invalid actual count evidence')
        req(x['counts'][2]==y['counts'][2],f'{l} native texture count changed')
        ims=[Image.open(paths[p]/(l+'.png')).convert('RGB') for p in paths];req(ims[0].size==ims[1].size,f'{l} image size mismatch');w,h=ims[0].size;sheet=Image.new('RGB',(w,2*(h+26)),'#18201a');draw=ImageDraw.Draw(sheet)
        for i,(p,f,im) in enumerate(zip(paths,(x,y),ims)):
            off=i*(h+26);draw.text((8,off+5),f'{p} ({"archive" if p=="D" else "candidate"}) | {f["counts"][0]} draws / {f["counts"][1]:,.0f} triangles',fill='white');sheet.paste(im,(0,off+26))
        sheet.save(o.output.parent/(l+'-architect-F-DF.jpg'),quality=94);diff=np.max(np.abs(np.asarray(ims[0],dtype=np.int16)-np.asarray(ims[1],dtype=np.int16)),axis=2)
        rows.append({'label':l,'counts':{'D':x['counts'],'F':y['counts']},'delta':[b-a for a,b in zip(x['counts'],y['counts'])],'countsTailStable':{p:all(q==f['counts'] for q in f['countsTail']) for p,f in zip(paths,(x,y))},'cameraDelta':max(abs(a-b) for k in ('eye','target') for a,b in zip(x[k],y[k])),'cpuMedianMs':[x.get('cpuMedianMs'),y.get('cpuMedianMs')],'gpuTimer':[x.get('gpuTimer'),y.get('gpuTimer')],'diffGt12Pct':float((diff>12).mean()*100)})
    result={'status':'PASS_NATIVE_ARCHITECT_RUIN_F_INVARIANTS_ONLY' if labels==LABELS else 'PASS_SCOPED_NATIVE_ARCHITECT_RUIN_F_INVARIANTS_ONLY','checkedLabels':sorted(labels),'fullFiveViewsVerified':labels==LABELS,'crossRunComparison':True,'foundationContact':{k:v for k,v in contact.items() if k!='samples'},'foundationPaint':paint,'runtimeAudit':runtime,'nativeUpload':upload,'paletteAudit':paletteAudit,'nativeQueryProfile':r['F']['profile'],'worldExact':True,'bankExact':True,'paletteExactOutsideTarget':True,'allOtherItemsExact':True,'FMarkedExact':272,'villageMarkedExact':166,'firstRuinExact':True,'secondRuin':{'at':list(TARGET),'authoredR':tc['authoredRadius'],'nativeR':tc['r'],'nativeH':tc['h'],'meshTriangles':[1479,new['tri']],'originalSourceTriangles':1572,'modelSHA256':model['sha256'],'sourceBoundsWithinOriginal':True,'sourceTopExact':True,'sourceBounds':b1,'texture':new['texture'],'ready':True},'capturedTowerRootsExact':len(t['D']),'frames':rows,'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    o.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False}),file=sys.stderr);sys.exit(1)
