#!/usr/bin/env python3
"""Native premium precinct C and archive A/B audit; no game invocation."""
import argparse,collections,json,math,re,sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
LABELS={'village-day-overhead','village-night-overhead','village-day-third','village-night-third','village-mirror-overhead','blue-tower-day','red-tower-night'}
P=('A','C'); FOCUS=(1047.4931018714735,2279.8348831050707)
def req(ok,msg):
    if not ok:raise AssertionError(msg)
def load(p):return json.loads(p.read_text())
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'))
def ctr(x):return collections.Counter(map(canon,x))
def target(a):return a['key'] in ('ruin','ruin-smart') and a['x']==1230 and a['y']==816
def mark(a):return bool(a.get('gardenRole') or a.get('integrated') or a.get('gardenComplex') is not None or a.get('gardenSourceX') is not None)
def fin(v):return type(v) in (int,float) and math.isfinite(v)
def sim(a,b):return abs(a-b)<1e-6
def pointkey(a):return tuple(a[k] for k in ('key','x','y','r','h','angle','authoredRadius'))
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path('rendered-premium-precinct-c'));ap.add_argument('--output',type=Path,default=Path('premium-precinct-c-independent-comparison.json'));o=ap.parse_args();root=o.root
    archive=Path('rendered-premium-precinct'); paths={'A':archive/'A','C':root/'C'}
    missing=[str(paths[p]/f) for p in P for f in ['snapshot.json','report.json',*[l+'.png' for l in LABELS]] if not (paths[p]/f).is_file()]
    if missing:print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False}));return 2
    s={p:load(paths[p]/'snapshot.json') for p in P};r={p:load(paths[p]/'report.json') for p in P};a,b=[s[p] for p in P]
    prior=load(archive/'B'/'snapshot.json');priorReport=load(archive/'B'/'report.json')
    req(prior['w']==b['w'] and prior['bank']==b['bank'] and ctr(prior['items'])==ctr(b['items']),'C changed archived B world/layout/markers')
    req(prior['palette']!=b['palette'],'mosaic paint produced no palette change from archived B')
    req(a['w']==b['w'] and a['bank']==b['bank'],'authoritative strategy world/bank changed');req(a['profile']==b['profile'],'world profile changed');req(a['palette']!=b['palette'],'premium ground painting produced no palette change')
    req(len(a['items'])==len(b['items'])==2235,'total layout instance budget changed')
    for p in P:
        req(r[p]['profile']==p and r[p]['errors']==[],f'{p} report profile/errors invalid')
        req(all(all(fin(x.get(k)) for k in ('x','y','r','h','angle','authoredRadius')) and min(x['r'],x['h'],x['authoredRadius'])>0 for x in s[p]['items']),f'{p} missing/invalid render dimensions')
    req(ctr(x for x in a['items'] if mark(x))==ctr(x for x in b['items'] if mark(x)),'F-marked garden transforms/ground contact changed')
    non={p:[x for x in s[p]['items'] if not x['decorative']] for p in P};req(ctr(x for x in non['A'] if not target(x))==ctr(x for x in non['C'] if not target(x)),'non-target nondecorative data changed')
    ruins={p:[x for x in non[p] if target(x)] for p in P};req(all(len(x)==1 for x in ruins.values()),'target ruin identity ambiguous')
    ta,tb=ruins['A'][0],ruins['C'][0];req(ta['key']=='ruin' and tb['key']=='ruin-smart' and {k:v for k,v in ta.items() if k!='key'}=={k:v for k,v in tb.items() if k!='key'},'target ruin coordinate/radius/height/metadata changed')
    ca,cb=[collections.Counter((x['key'],x['decorative']) for x in s[p]['items']) for p in P];ca['ruin',False]-=1;ca['ruin-smart',False]+=1;req(ca==cb,'species counts changed except one target ruin')
    d={p:[x for x in s[p]['items'] if x['decorative']] for p in P};old=collections.Counter(canon(x) for x in d['A']);new=[]
    for x in d['C']:
        k=canon(x)
        if old[k]>0:old[k]-=1;continue
        req(x['village'] is True and x['clear'] is True and x['actualClear'] is True and not mark(x),'new premium decor provenance/clearance invalid')
        req(type(x['villageGroup']) is int and 0<=x['villageGroup']<6,'unexpected premium group')
        req(min(math.hypot(x['x']-1176,x['y']-864),math.hypot(x['x']-1824,x['y']-2136))<260,'village plant outside local reference area')
        req(min(math.hypot(x['x']-FOCUS[0],x['y']-FOCUS[1]),math.hypot(x['x']-(3000-FOCUS[0]),x['y']-(3000-FOCUS[1])))>415+x['authoredRadius']-1e-6,'village plant intrudes F garden zone')
        new.append(x)
    req(len(new)==sum(old.values())==166 and sum(x['village'] for x in d['C'])==166 and not any(x['village'] for x in d['A']),'expected exactly 166 additional moved decor')
    req(all(any(y is not x and y['key']==x['key'] and sim(y['x']+x['x'],3000) and sim(y['y']+x['y'],3000) and sim(x['r'],y['r']) and sim(x['h'],y['h']) and sim(abs(y['angle']-x['angle']),math.pi) for y in new) for x in new),'mirror pair not preserved')
    st={p:r[p]['enabled']['info']['status']['villagePrecinct'] for p in P};v=st['C'];req(st['A'] is None and v['moved']==166 and v['routeCount']==3,'premium plan not active or count mismatch');req(len(v['groundPatches'])==94 and len(v['stones'])==28 and v['paint']['patches']==188 and v['paint']['mosaicCells']==v['paint']['stones'] and v['paint']['mosaicCells']>0 and v['paint']['extraTextures']==0,'premium canonical/mirror mosaic count mismatch')
    priorPlan=priorReport['enabled']['info']['status']['villagePrecinct']
    req({k:v for k,v in priorPlan.items() if k!='paint'}=={k:v for k,v in st['C'].items() if k!='paint'},'C changed archived B village plan')
    for p in P:
        original=[q for q in r[p]['geometry'] if q['name']=='classic / ruin'];req(len(original)==1 and original[0]['tri']==1572,'missing actual original geometry')
    smart=[q for q in r['C']['geometry'] if q['name']=='classic / ruin-smart'];req(len(smart)==1 and smart[0]['tri']==1310 and smart[0]['texture']=='Nature fortress trim' and smart[0]['ready'] is True and not any(q['name']=='classic / ruin-smart' for q in r['A']['geometry']),'ruin geometry/trim invalid')
    # Native tower trees may merge same-material parts. Compare roots, summed triangles, stable non-shell part data;
    # cloned mesh namespace differs by source team root and material IDs, so shell IDs themselves are not identity.
    t={p:{q['name']:q for q in r[p]['towerGeometry']} for p in P};req(t['A'].keys()==t['C'].keys() and len(a['w']['towers'])==18 and len(t['A'])>=2,'tower root inventory differs')
    towers=[]
    for k in sorted(t['A']):
        x,y=t['A'][k],t['C'][k];req(x['position']==y['position'],'tower root moved: '+k)
        ta,tb=[sum(q['tri'] for q in z['parts']) for z in (x,y)];req(tb<=ta,'tower triangle budget increased: '+k)
        capA=[q for q in x['parts'] if q['name'].endswith('turretCap')];capB=[q for q in y['parts'] if q['name'].endswith('turretCap')];trimB=[q for q in y['parts'] if q['name'].endswith('turretCapEaveTrim')]
        req(len(capA)==len(capB)==len(trimB)==1 and capA[0]['tri']==capB[0]['tri']+trimB[0]['tri']==96 and capB[0]['material'].endswith('team') and trimB[0]['material'].endswith('trim'),'native turret cap geometry or material mismatch: '+k)
        # Retain all separately represented moving/upgrade/flash components by name and triangles.
        moving=lambda row:collections.Counter((q['name'],q['tri']) for q in row['parts'] if re.search(r'(?:barrel|muzzle|bore|collar|sleeve|ring|upgradeWeapon|flash|upgradePlate|upgradeRing|core|level)(?:[-\d]+)?(?:_merged)?$',q['name']))
        req(moving(x)==moving(y),f'visible moving/upgrade components differ: {k}')
        towers.append({'name':k,'position':x['position'],'triA':ta,'triC':tb,'triDelta':tb-ta,'partsA':len(x['parts']),'partsC':len(y['parts']),'matchedNamedMotionParts':sum(moving(x).values()),'turretCapTriangles':[capA[0]['tri'],capB[0]['tri'],trimB[0]['tri']], 'turretCapMaterial':capB[0]['material']})
    fs={p:{x['label']:x for x in r[p]['frames']} for p in P};req(all(set(fs[p])==LABELS and len(fs[p])==len(r[p]['frames']) for p in P),'missing/duplicate native view')
    rows=[];o.output.parent.mkdir(parents=True,exist_ok=True)
    for label in sorted(LABELS):
        x,y=[fs[p][label] for p in P];req(all(x[k]==y[k] for k in ('position','time','camera','lighting')) and x['rigs']==y['rigs']==10,f'{label} native match state changed')
        req(all(len(x[k])==len(y[k])==3 and max(abs(v-u) for u,v in zip(x[k],y[k]))<.2 for k in ('eye','target')),f'{label} native view mismatch')
        for f in (x,y):req(len(f['counts'])==3 and all(fin(v) and v>0 for v in f['counts']) and len(f['countsTail'])==3 and f['countsTail'][-1]==f['counts'] and all(len(q)==3 and all(fin(v) and v>0 for v in q) for q in f['countsTail']),f'{label} invalid actual counts')
        ims=[Image.open(paths[p]/(label+'.png')).convert('RGB') for p in P];req(ims[0].size==ims[1].size,f'{label} native image dimensions mismatch');w,h=ims[0].size;sheet=Image.new('RGB',(w,2*(h+26)),'#17251c');draw=ImageDraw.Draw(sheet)
        for i,(p,f,im) in enumerate(zip(P,(x,y),ims)):
            off=i*(h+26);draw.text((8,off+5),f'{p} | {f["counts"][0]} draws / {f["counts"][1]:,.0f} triangles',fill='white');sheet.paste(im,(0,off+26))
        sheet.save(o.output.parent/(label+'-premium-C-AC.jpg'),quality=94);diff=np.max(np.abs(np.asarray(ims[0],dtype=np.int16)-np.asarray(ims[1],dtype=np.int16)),axis=2)
        rows.append({'label':label,'counts':{'A':x['counts'],'C':y['counts']},'delta':[v-u for u,v in zip(x['counts'],y['counts'])],'countsTailStable':{p:all(q==f['counts'] for q in f['countsTail']) for p,f in zip(P,(x,y))},'cpuMedianMs':[x.get('cpuMedianMs'),y.get('cpuMedianMs')],'gpuTimer':[x.get('gpuTimer'),y.get('gpuTimer')],'diffGt12Pct':float((diff>12).mean()*100)})
    priorFrames={q['label']:q for q in priorReport['frames']}
    for row in rows:
        row['archivedBCounts']=priorFrames[row['label']]['counts'];row['deltaFromArchivedB']=[v-u for u,v in zip(row['archivedBCounts'],row['counts']['C'])]
    result={'status':'PASS_NATIVE_PREMIUM_C_INVARIANTS_ONLY','worldExact':True,'bankExact':True,'FMarkedTransformsExact':True,'CLayoutExactVsArchivedB':True,'CPlanExactVsArchivedB':True,'C_MosaicCells':v['paint']['mosaicCells'],'crossRunComparison':True,'FMarkedCount':sum(mark(x) for x in a['items']),'decorMoves':166,'allChangedClear':True,'canonicalGroundPatches':94,'canonicalStones':28,'ruin':{'position':[1230,816],'authoredR':ruins['A'][0]['authoredRadius'],'nativeR':ruins['A'][0]['r'],'nativeH':ruins['A'][0]['h'],'meshTriangles':[1572,1310]},'authoritativeTowerCount':len(a['w']['towers']),'capturedTowerRootCount':len(towers),'towers':towers,'frames':rows,'maxTextureDelta':max(q['delta'][2] for q in rows),'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    o.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False}),file=sys.stderr);sys.exit(1)
