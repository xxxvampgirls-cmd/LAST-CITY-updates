#!/usr/bin/env python3
"""Independent native A/G grove landscape audit, no game invocation."""
import argparse,collections,json,math,re,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
LABELS={'grove-day-overhead','grove-night-overhead','grove-day-third','grove-night-third','grove-reverse-day','grove-mirror-overhead'}
P=('A','G');FOCUS=(1047.4931018714735,2279.8348831050707)
LM={'landmarkPremium','landmarkRole','landmarkSourceX','landmarkSourceY'}
TARGETS=[(1070,2260),(1190,2320),(1268.73469378285,2204.903507393403),(1193.2726370121788,2097.8411716541873),(1065.3334579794546,2137.869703748671),(837.7745160303803,2352.358375758336)]
def req(ok,msg):
    if not ok:raise AssertionError(msg)
def load(p):return json.loads(p.read_text())
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'))
def ctr(x):return collections.Counter(map(canon,x))
def near(x,y,S=3000):return min(math.hypot(x-FOCUS[0],y-FOCUS[1]),math.hypot(x-(S-FOCUS[0]),y-(S-FOCUS[1])))
def fin(v):return type(v) in (int,float) and math.isfinite(v)
def eq(x,y):return math.isclose(x,y,abs_tol=1e-6,rel_tol=1e-9)
def drop(x,keys):return {k:v for k,v in x.items() if k not in keys}
def identity_ledge(x):return (x['key'],x['x'],x['y'],x['authoredRadius'])
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path('rendered-landmark-premium'));ap.add_argument('--output',type=Path,default=Path('landmark-premium-independent-comparison.json'));o=ap.parse_args();root=o.root
    missing=[str(root/p/f) for p in P for f in ['snapshot.json','report.json',*[l+'.png' for l in LABELS]] if not (root/p/f).is_file()]
    if missing:print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False}));return 2
    snaps={p:load(root/p/'snapshot.json') for p in P};r={p:load(root/p/'report.json') for p in P};a,g=[snaps[p] for p in P]
    req(all(a[k]==g[k] for k in ('w','bank','profile')),'authoritative world/bank/profile changed');req(a['w']['size']==3000,'map size changed');req(len(a['items'])==len(g['items'])==2235,'instance budget changed');req(collections.Counter((x['key'],x['decorative']) for x in a['items'])==collections.Counter((x['key'],x['decorative']) for x in g['items']),'species budget changed')
    for p in P:
        req(r[p]['profile']==p and r[p]['errors']==[],f'{p} wrong profile or page/shader errors')
        req(all(all(fin(x.get(k)) for k in ('x','y','r','h','angle','authoredRadius')) and min(x['r'],x['h'],x['authoredRadius'])>0 for x in snaps[p]['items']),f'{p} invalid mesh native dimensions')
    req(not any(x['landmarkPremium'] for x in a['items']),'A baseline contains G markers')
    selected=[x for x in g['items'] if x['landmarkPremium']];ledges=[x for x in selected if not x['decorative']];plants=[x for x in selected if x['decorative']];req(len(ledges)==36 and len(plants)==162,'G selection count mismatch')
    marked=collections.defaultdict(list)
    for x in a['items']:
        if not x['decorative']:marked[identity_ledge(x)].append(x)
    unchanged=collections.Counter(canon(x) for x in a['items']);ledgeAudit=[]
    for y in ledges:
        req(y['landmarkRole']=='directional-ledge' and y['gardenRole']=='connected-ledge' and y['key'] in ('limestone','basalt','crag'),'G moved non-ledge object')
        sx,sy=y['landmarkSourceX'],y['landmarkSourceY'];req(fin(sx) and fin(sy),'missing native F source marker')
        candidates=marked[(y['key'],sx,sy,y['authoredRadius'])];req(len(candidates)==1,'ambiguous/missing source F ledge')
        x=candidates[0];req(x['gardenRole']=='connected-ledge','source is not F companion')
        fields=LM|{'x','y','gardenTerrainGround','gardenVisualGround'}
        req(drop(x,fields)==drop(y,fields),'ledge modified native horizontal radius/height or other immutable fields')
        ax,ay,ar=[y['gardenAnchor'+k] for k in ('X','Y','R')];req(all(fin(v) for v in (ax,ay,ar)),'missing anchor markers')
        req(any(eq(ax,q['x']) and eq(ay,q['y']) and eq(ar,q['r']) for q in a['w']['rocks']),'not an authoritative rock anchor')
        req(any(math.hypot(ax-u,ay-v)<.001 or math.hypot(ax-(3000-u),ay-(3000-v))<.001 for u,v in TARGETS),'ledge changed beyond six selected anchors/mirrors')
        oldD=math.hypot(y['gardenSourceX']-ax,y['gardenSourceY']-ay);oldF=math.hypot(x['x']-ax,x['y']-ay);new=math.hypot(y['x']-ax,y['y']-ay)
        req(new+max(y['r'],y['authoredRadius']*1.04)<=ar+1e-6 and new<=min(oldD,oldF)+1e-6,'ledge moved beyond certified origin/obstacle envelope')
        req(all(fin(y[k]) for k in ('gardenTerrainGround','gardenVisualGround','gardenSink')) and eq(y['gardenTerrainGround']-y['gardenVisualGround'],y['gardenSink']),'F contact sink not retained')
        req(math.hypot(x['x']-y['x'],x['y']-y['y'])>.001,'G ledge marker did not move')
        unchanged[canon(x)]-=1;req(unchanged[canon(x)]>=0,'source F ledge reused');ledgeAudit.append({'key':y['key'],'source':[sx,sy],'target':[y['x'],y['y']],'originalD_centerDistance':oldD,'F_centerDistance':oldF,'G_centerDistance':new,'G_maxExtent':new+max(y['r'],y['authoredRadius']*1.04),'anchor':[ax,ay,ar]})
    # All nonselected records must stay exact; plants can change only x/y/angle and clear flags.
    for x in g['items']:
        if x['landmarkPremium']:continue
        unchanged[canon(x)]-=1;req(unchanged[canon(x)]>=0,'unselected item changed from F/A')
    leftovers=[json.loads(k) for k,n in unchanged.items() for _ in range(n)];req(len(leftovers)==162,'wrong unconsumed F donor count')
    req(all(x['decorative'] and x['gardenRole'] and x['integrated'] and not x['village'] and x['key'] in ('grass','flower') and near(x['x'],x['y'])<=360+1e-6 for x in leftovers),'noneligible or out-of-region F donor consumed')
    fields=LM|{'x','y','angle','clear','actualClear'}
    req(ctr(drop(x,fields) for x in leftovers)==ctr(drop(y,fields) for y in plants),'plant authored/render radius/height/species/garden metadata not preserved')
    req(all(y['clear'] is True and y['actualClear'] is True and y['landmarkRole'] in ('root-flower-pocket','layered-understory') and near(y['x'],y['y'])<=360+1e-6 and not y['village'] for y in plants),'changed G plant missing clearance/inside reference')
    req(all(any(z is not y and z['key']==y['key'] and eq(y['x']+z['x'],3000) and eq(y['y']+z['y'],3000) and eq(y['r'],z['r']) and eq(y['h'],z['h']) and eq(abs(y['angle']-z['angle']),math.pi) for z in plants) for y in plants),'G plants not mirrored with equal radius/height')
    req(ctr(x for x in a['items'] if x['village'])==ctr(x for x in g['items'] if x['village']) and sum(x['village'] for x in a['items'])==166,'village166 changed')
    req(a['palette']['width']==g['palette']['width']==96,'palette resolution changed');pa=np.array(a['palette']['rgba'],dtype=np.int16).reshape(96,96,4);pg=np.array(g['palette']['rgba'],dtype=np.int16).reshape(96,96,4);cells=np.argwhere(np.any(pa!=pg,axis=2));req(len(cells)>0,'no actual palette changed');extent=max(near((x+.5)*3000/96,(y+.5)*3000/96) for y,x in cells);req(extent<=460,'palette change outside local art region')
    st={p:r[p]['enabled']['info']['status'] for p in P};req(st['A']['landmarkPremium'] is None and st['G']['landmarkPremium']['moved']==162 and st['G']['landmarkPremium']['changes']['ledges']==36,'actual G plan marker/count mismatch');v=st['G']['landmarkPremium'];req(v['paint']['extraTextures']==0 and v['paint']['patches']>=150,'actual local raster paint budget invalid')
    normPlan=lambda x:{**x,'paint':{k:v for k,v in x['paint'].items() if k!='ms'}};req(normPlan(st['A']['villagePrecinct'])==normPlan(st['G']['villagePrecinct']),'village plan changed')
    req(ctr(r['A']['geometry'])==ctr(r['G']['geometry']),'ruin geometry/material changed')
    t={p:{q['name']:q for q in r[p]['towerGeometry']} for p in P};req(t['A'].keys()==t['G'].keys(),'tower root inventory changed');normalize=lambda q:{**q,'name':re.sub(r' shell \d+-(\d+)',' shell *-\\1',q['name'])}
    for k in t['A']:
        x,y=t['A'][k],t['G'][k];req(x['position']==y['position'] and ctr(normalize(q) for q in x['parts'])==ctr(normalize(q) for q in y['parts']),f'tower capture changed: {k}')
    fs={p:{x['label']:x for x in r[p]['frames']} for p in P};req(all(set(fs[p])==LABELS and len(fs[p])==len(r[p]['frames']) for p in P),'missing/duplicate actual labels')
    rows=[];o.output.parent.mkdir(parents=True,exist_ok=True)
    for l in sorted(LABELS):
        x,y=fs['A'][l],fs['G'][l];req(all(x[k]==y[k] for k in ('position','time','camera','lighting')) and x['rigs']==y['rigs']==10,f'{l} unmatched native state')
        req(all(len(x[k])==len(y[k])==3 and max(abs(u-v) for u,v in zip(x[k],y[k]))<.2 for k in ('eye','target')),f'{l} unmatched native camera')
        for f in (x,y):req(len(f['counts'])==3 and all(fin(v) and v>0 for v in f['counts']) and len(f['countsTail'])==3 and f['countsTail'][-1]==f['counts'] and all(len(q)==3 and all(fin(v) and v>0 for v in q) for q in f['countsTail']),f'{l} invalid native count evidence')
        req(x['counts'][2]==y['counts'][2],f'{l} texture count changed')
        if 'materials' in x or 'materials' in y:req(x.get('materials')==y.get('materials'),f'{l} material count changed')
        ims=[Image.open(root/p/(l+'.png')).convert('RGB') for p in P];req(ims[0].size==ims[1].size,f'{l} native image dimension mismatch');w,h=ims[0].size;sheet=Image.new('RGB',(w,2*(h+26)),'#16251b');dr=ImageDraw.Draw(sheet)
        for i,(p,f,im) in enumerate(zip(P,(x,y),ims)):
            off=i*(h+26);dr.text((10,off+5),f'{p} | {f["counts"][0]} draws / {f["counts"][1]:,.0f} triangles',fill='white');sheet.paste(im,(0,off+26))
        sheet.save(o.output.parent/(l+'-landmark-AG.jpg'),quality=94);diff=np.max(np.abs(np.asarray(ims[0],dtype=np.int16)-np.asarray(ims[1],dtype=np.int16)),axis=2)
        rows.append({'label':l,'counts':{'A':x['counts'],'G':y['counts']},'delta':[v-u for u,v in zip(x['counts'],y['counts'])],'countsTailStable':{p:all(q==f['counts'] for q in f['countsTail']) for p,f in zip(P,(x,y))},'cpuMedianMs':[x.get('cpuMedianMs'),y.get('cpuMedianMs')],'gpuTimer':[x.get('gpuTimer'),y.get('gpuTimer')],'diffGt12Pct':float((diff>12).mean()*100)})
    result={'status':'PASS_NATIVE_LANDMARK_INVARIANTS_ONLY','worldExact':True,'bankExact':True,'speciesExact':True,'mainAnchorsExact':True,'nonselectedExact':True,'FPlantsReseated':len(plants),'movedDecorativeSupportLedges':len(ledges),'supportEnvelopeAudit':ledgeAudit,'villageExact':166,'capturedTowerRootsExact':len(t['A']),'ruinGeometryExact':True,'visualPaletteChangedCells':len(cells),'visualPaletteMaxExtent':extent,'materialCountAvailable':all('materials' in fs[p][l] for p in P for l in LABELS),'frames':rows,'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    o.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False}),file=sys.stderr);sys.exit(1)
