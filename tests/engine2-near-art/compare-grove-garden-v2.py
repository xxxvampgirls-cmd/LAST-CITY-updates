#!/usr/bin/env python3
"""Fail-closed native D/E/F audit; independent QA, not artistic/release approval."""
import argparse, collections, json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np

ROCKS={'basalt','limestone','crag'}
FOCUS=(1047.4931018714735,2279.8348831050707)
REGION=435 # small feather margin beyond 415-unit reference radius; no other areas
EXPECTED_LABELS={'grove-day-overhead','grove-night-overhead','grove-day-third','grove-night-third','grove-reverse-day','grove-mirror-overhead'}
MARKERS={'gardenRole','gardenSourceX','gardenSourceY','gardenSourceR','gardenAnchorX','gardenAnchorY','gardenAnchorR','gardenAnchor','gardenComplex'}
SHAPE_MARKERS={'gardenNarrowX','gardenNarrowZ','gardenSink'}
GROUND_MARKERS={'gardenTerrainGround','gardenVisualGround'}
EPS=1e-6
def require(ok, reason):
    if not ok: raise AssertionError(reason)
def same(a,b): return math.isclose(a,b,rel_tol=1e-9,abs_tol=EPS)
def near_focus(x,y,S):
    return min(math.hypot(x-FOCUS[0],y-FOCUS[1]),math.hypot(x-(S-FOCUS[0]),y-(S-FOCUS[1])))<=REGION
def keys(items): return collections.Counter((a['key'],a['decorative']) for a in items)
def load(p): return json.loads(p.read_text())
def ident(a): return (a['key'],a['x'],a['y'],a['authoredRadius'])
def decor_key(a): return tuple(a[k] for k in ('key','x','y','r','h','angle','authoredRadius'))
def static(a): return {k:v for k,v in a.items() if k not in MARKERS|SHAPE_MARKERS|GROUND_MARKERS|{'x','y','r','h','integrated','integratedRole','integratedHeightScale'}}
def main():
    arg=argparse.ArgumentParser()
    arg.add_argument('--root',type=Path,default=Path('rendered-integrated-nature'))
    arg.add_argument('--before',default='D');arg.add_argument('--after',default='E')
    arg.add_argument('--output',type=Path,default=Path('grove-garden-v2-comparison.json'))
    args=arg.parse_args()
    paths=[args.root/p for p in (args.before,args.after)]
    required=[p/f for p in paths for f in ('snapshot.json','report.json')]
    missing=[str(p) for p in required if not p.is_file()]
    if missing:
        print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False},indent=2));return 2
    d,e=[load(p/'snapshot.json') for p in paths]; rd,re=[load(p/'report.json') for p in paths]
    require(d['w']==e['w'],'authoritative world arrays changed')
    require(d['bank']==e['bank'],'river/bank height field changed')
    if args.after=='F':
        prior=load(args.root/'E'/'snapshot.json')
        require(prior['w']==d['w'] and prior['bank']==d['bank'],'E baseline differs from D')
        require(collections.Counter(decor_key(a) for a in prior['items'] if a['decorative'])==collections.Counter(decor_key(a) for a in e['items'] if a['decorative']),'F changed accepted E decorative transforms')
    S=d['w']['size']
    require(len(d['items'])==len(e['items'])==2235,'world item count changed')
    require(keys(d['items'])==keys(e['items']),'per-key/species/decoration budget changed')
    for it in d['items']+e['items']:
        require(all(isinstance(it.get(k),(int,float)) and math.isfinite(it[k]) for k in ('x','y','r','h','angle','authoredRadius')),'missing/nonfinite native item dimensions')
        require(it['r']>0 and it['h']>0 and it['authoredRadius']>0,'invalid dimensions')
    old=collections.defaultdict(list)
    for a in d['items']:
        if not a['decorative']: old[ident(a)].append(a)
    changed,moved,shaped=[],[],[]
    for b in e['items']:
        if b['decorative']:continue
        declared=b.get('gardenRole')=='connected-ledge'
        x,y,r=(b.get('gardenSourceX'),b.get('gardenSourceY'),b.get('gardenSourceR')) if declared else (b['x'],b['y'],b['authoredRadius'])
        if declared: require(all(isinstance(k,(int,float)) and math.isfinite(k) for k in (x,y,r)),'missing source marker')
        candidates=old[(b['key'],x,y,r)]
        require(bool(candidates),f'undeclared/unmatched nondecorative source: {b["key"]} ({x},{y},{r})')
        # Disambiguate duplicate lanterns by all unaffected native fields.
        z=next((i for i,a in enumerate(candidates) if static(a)==static(b)),None)
        require(z is not None,f'nondecorative immutable properties changed: {b["key"]} ({x},{y})')
        a=candidates.pop(z)
        moved_xy=not same(a['x'],b['x']) or not same(a['y'],b['y'])
        if declared:
            require(b['key'] in ROCKS and a.get('integratedRole')=='lower-rock-ledge','only known subordinate source ledges may move')
            require(same(a['authoredRadius'],b['authoredRadius']) and same(a['r'],b['r']),'ledge horizontal radius changed')
            require(near_focus(a['x'],a['y'],S) and near_focus(b['x'],b['y'],S),'ledge outside reference region')
            ax,ay,ar=[b.get('gardenAnchor'+k) for k in ('X','Y','R')]
            require(all(isinstance(k,(int,float)) and math.isfinite(k) for k in (ax,ay,ar)), 'missing claimed anchor')
            require(any(same(ax,p['x']) and same(ay,p['y']) and same(ar,p['r']) for p in d['w']['rocks']),'marker anchor is not an authoritative rock')
            ao=math.hypot(a['x']-ax,a['y']-ay);an=math.hypot(b['x']-ax,b['y']-ay)
            require(ao>EPS,'strategic/main rock anchor cannot move')
            require(ao<=ar*1.45+EPS,'source not a companion of declared anchor')
            require(an+b['r']<=ao+a['r']+EPS,'rendered envelope grew')
            require(not moved_xy or an+max(b['authoredRadius'],b['r'])<=ar+EPS,'moved ledge outside original obstacle envelope')
            if moved_xy: moved.append({'key':b['key'],'source':[a['x'],a['y']],'target':[b['x'],b['y']],'sourceExtent':ao+a['r'],'targetExtent':an+b['r'],'anchor':[ax,ay,ar]})
        else:
            require(not moved_xy and same(a['r'],b['r']) and same(a['authoredRadius'],b['authoredRadius']),'undeclared nondecorative horizontal change')
            if b.get('gardenRole') in {'dominant-anchor-stone','subordinate-anchor-stone','support-ledge'}:
                require(b['key'] in ROCKS,'garden rock role on non-rock')
                require(all(same(b.get('gardenSource'+k,float('nan')),val) for k,val in [('X',a['x']),('Y',a['y']),('R',a['authoredRadius'])]),'fixed rock source markers do not match actual D')
                ax,ay,ar=[b.get('gardenAnchor'+k) for k in ('X','Y','R')]
                require(all(isinstance(v,(int,float)) and math.isfinite(v) for v in (ax,ay,ar)),'missing anchor on fixed rock')
                require(any(same(ax,p['x']) and same(ay,p['y']) and same(ar,p['r']) for p in d['w']['rocks']),'new fixed rock anchor is not authoritative')
            else:
                require(not any(b.get(k) is not None for k in MARKERS-{'gardenRole'}),'orphan source/anchor marker on undeclared item')
        shape_values=[b.get(k) for k in ('gardenNarrowX','gardenNarrowZ','gardenSink')]
        if args.after=='F' and b.get('gardenRole') in {'dominant-anchor-stone','subordinate-anchor-stone','support-ledge','connected-ledge'}:
            require(all(v is not None for v in shape_values),'F garden rock lacks native narrowing/sink marker triple')
        if any(v is not None for v in shape_values):
            require(b['key'] in ROCKS and b.get('gardenRole') in {'dominant-anchor-stone','subordinate-anchor-stone','support-ledge','connected-ledge'},'shape/sink marker on unsupported item')
            require(near_focus(a['x'],a['y'],S) and near_focus(b['x'],b['y'],S),'shape/sink beyond reference region')
            require(all(type(v) in (int,float) and math.isfinite(v) for v in shape_values),'missing/invalid shape/sink marker triple')
            nx,nz,sink=shape_values
            require(0<nx<=1 and 0<nz<=1 and max(nx,nz)==1,'horizontal scaling must only narrow one axis while preserving max radius')
            require(0<=sink<=8,'excessive/negative visual ground-contact sink')
            terrain,visual=b.get('gardenTerrainGround'),b.get('gardenVisualGround')
            if sink>0:
                require(all(type(v) in (int,float) and math.isfinite(v) for v in (terrain,visual)),'missing actual terrain/visual ground positions')
                require(same(terrain-visual,sink),'rendered ground offset differs from declared sink')
            else:
                require(terrain is None and visual is None,'unexpected ground evidence without positive sink')
            require(same(a['r'],b['r']) and same(a['authoredRadius'],b['authoredRadius']),'native radius changed by shape/sink')
            shaped.append({'key':b['key'],'role':b['gardenRole'],'source':[a['x'],a['y']],'target':[b['x'],b['y']],'narrowX':nx,'narrowZ':nz,'sink':sink,'terrainGround':terrain,'visualGround':visual,'radius':b['r']})
        else:
            require(all(b.get(k) is None for k in GROUND_MARKERS),'orphan terrain/visual ground evidence')
        if not same(a['h'],b['h']):
            require(near_focus(a['x'],a['y'],S) and near_focus(b['x'],b['y'],S),'height change outside local region')
            require(a['key']!='sakura-landmark','unique landmark height changed')
            require(b.get('integratedRole') or b.get('gardenRole'),'unmarked height change')
            s0,s1=a.get('integratedHeightScale'),b.get('integratedHeightScale')
            require(isinstance(s0,(int,float)) and isinstance(s1,(int,float)) and .05<=s0<=2 and .05<=s1<=2,'invalid/missing visual scale')
            require(same(b['h'],a['h']*s1/s0),'native rendered height does not match declared scale')
            changed.append({'key':b['key'],'role':b.get('gardenRole') or b.get('integratedRole'),'scale':s1})
    require(not any(old.values()),'unmatched removed original nondecorative source')
    old_decor=collections.Counter(decor_key(a) for a in d['items'] if a['decorative'])
    new_decor=[]
    for b in e['items']:
        if not b['decorative']:continue
        require(not any(b.get(k) is not None for k in SHAPE_MARKERS|GROUND_MARKERS),'shape/sink marker on decorative plant')
        k=decor_key(b)
        if old_decor[k]>0: old_decor[k]-=1; continue
        require(b['clear'] is True and b['actualClear'] is True,'changed plant missing authored/rendered clearance')
        require(near_focus(b['x'],b['y'],S),'changed plant outside reference region')
        new_decor.append(b)
    require(len(new_decor)==sum(old_decor.values()),'decorative additions/removals do not balance')
    require(rd.get('errors')==[] and re.get('errors')==[],'missing or nonempty native page/shader error evidence')
    f0={x['label']:x for x in rd['frames']};f1={x['label']:x for x in re['frames']}
    require(len(f0)==len(rd['frames']) and len(f1)==len(re['frames']) and f0.keys()==f1.keys()==EXPECTED_LABELS,'missing/mismatched/duplicate native view labels')
    if args.after=='F': require(bool(shaped),'F evidence has no shape/sink markers')
    args.output.parent.mkdir(parents=True,exist_ok=True)
    rows=[]
    for label in sorted(f0):
        a,b=f0[label],f1[label]
        require(a['time']==b['time'] and a['camera']==b['camera'] and a['lighting']==b['lighting'],f'time/camera/light mismatch {label}')
        require(a['rigs']==b['rigs']==10,f'not ten rendered native rigs {label}')
        require(a['position']==b['position'],f'player position changed {label}')
        delta=max(abs(x-y) for k in ('eye','target') for x,y in zip(a[k],b[k]))
        require(all(len(a[k])==len(b[k])==3 for k in ('eye','target')) and delta<.2,f'camera mismatch {label}: {delta}')
        for f in (a,b):
            require(len(f['counts'])==3 and all(isinstance(n,(float,int)) and math.isfinite(n) and n>0 for n in f['counts']),'missing/invalid actual render counts')
        require(a['counts'][2]==b['counts'][2],f'texture count changed {label}')
        im0,im1=[Image.open(p/(label+'.png')).convert('RGB') for p in paths]
        require(im0.size==im1.size,f'native frame resolution mismatch {label}')
        diff=np.max(np.abs(np.asarray(im0,dtype=np.int16)-np.asarray(im1,dtype=np.int16)),axis=2)
        row={'label':label,'cameraMaxDelta':delta,args.before:a['counts'],args.after:b['counts'],'delta':[y-x for x,y in zip(a['counts'],b['counts'])],'cpuMedianMs':[a.get('cpuMedianMs'),b.get('cpuMedianMs')],'diffGt12Pct':float((diff>12).mean()*100)}
        rows.append(row)
        iw,ih=im0.size; sheet=Image.new('RGB',(iw,2*(ih+26)),'#18221c');g=ImageDraw.Draw(sheet)
        for j,(f,img,p) in enumerate(zip((a,b),(im0,im1),(args.before,args.after))):
            off=j*(ih+26);g.text((12,off+5),f'{p} | {f["counts"][1]:,.0f} triangles | {f["counts"][0]} draws',fill='white');sheet.paste(img,(0,off+26))
        sheet.save(args.output.parent/(label+'-'+args.before+args.after+'.jpg'),quality=94)
    result={'status':'PASS_NATIVE_ART_INVARIANTS_ONLY','worldExact':True,'bankExact':True,'countsExact':True,'primaryHorizontalExact':True,'uniqueLandmarkExact':True,'allChangedPlantsClear':True,'movedCompanions':len(moved),'movedCompanionsAudit':moved,'changedNondecorativeHeights':len(changed),'shapeSinkMarkedRocks':len(shaped),'shapeSinkAudit':shaped,'newDecorativeLocationsOrScales':len(new_decor),'maxDrawDelta':max(x['delta'][0] for x in rows),'maxTriangleDelta':max(x['delta'][1] for x in rows),'frames':rows,'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    args.output.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result,indent=2))
    return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:
        print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False},indent=2),file=sys.stderr);sys.exit(1)
