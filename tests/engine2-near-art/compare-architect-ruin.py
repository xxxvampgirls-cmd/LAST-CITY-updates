#!/usr/bin/env python3
"""Architect second-ruin pilot: archived C vs fresh candidate D native views, offline only."""
import argparse,collections,json,math,re,sys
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
    ap=argparse.ArgumentParser();ap.add_argument('--before',type=Path,default=Path('rendered-premium-precinct-c/C'));ap.add_argument('--after',type=Path,default=Path('rendered-architect-ruin/C'));ap.add_argument('--output',type=Path,default=Path('architect-ruin-independent-comparison.json'));o=ap.parse_args()
    paths={'C':o.before,'D':o.after}; missing=[str(p/f) for p in paths.values() for f in ['snapshot.json','report.json',*[l+'.png' for l in LABELS]] if not (p/f).is_file()]
    if missing:print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False}));return 2
    s={p:load(paths[p]/'snapshot.json') for p in paths};r={p:load(paths[p]/'report.json') for p in paths};c,d=s['C'],s['D']
    req(all(c.get(k)==d.get(k) and k in c and k in d for k in ('w','bank','palette','profile')),'authoritative world/bank/paint/profile changed')
    req(len(c['items'])==len(d['items'])==2235,'instance budget altered')
    for p in paths:
        req(r[p]['profile']=='C' and r[p]['errors']==[],f'{p} wrong native query profile or renderer errors')
        req(all(all(fin(x.get(k)) for k in ('x','y','r','h','angle','authoredRadius')) and min(x['r'],x['h'],x['authoredRadius'])>0 for x in s[p]['items']),f'{p} invalid dimensions')
    req(ctr(x for x in c['items'] if mark(x))==ctr(x for x in d['items'] if mark(x)) and sum(mark(x) for x in c['items'])==272,'F-marked transforms/ground contact changed')
    req(ctr(x for x in c['items'] if x['village'])==ctr(x for x in d['items'] if x['village']) and sum(x['village'] for x in c['items'])==166,'village transforms changed')
    req(all(x['clear'] and x['actualClear'] for x in d['items'] if x['village']),'village native clearance invalid')
    req(ctr(x for x in c['items'] if not target(x))==ctr(x for x in d['items'] if not target(x)),'non-target item changed, including first ruin or decoration')
    tc,td=[[x for x in s[p]['items'] if target(x)] for p in paths];req(len(tc)==len(td)==1,'second target identity ambiguous');tc,td=tc[0],td[0]
    req(tc['key']=='ruin' and td['key']=='ruin-architect' and {k:v for k,v in tc.items() if k!='key'}=={k:v for k,v in td.items() if k!='key'},'second ruin key not sole change; native dimensions differ')
    ckeys,dkeys=[collections.Counter((x['key'],x['decorative']) for x in s[p]['items']) for p in paths];ckeys['ruin',False]-=1;ckeys['ruin-architect',False]+=1;req(ckeys==dkeys,'species inventory unexpected')
    geo={p:{q['name']:q for q in r[p]['geometry']} for p in paths};req(set(geo['D'])-set(geo['C'])=={'classic / ruin-architect'} and not set(geo['C'])-set(geo['D']),'unexpected geometry key delta')
    for k in geo['C']:req({a:b for a,b in geo['C'][k].items() if a!='uid'}=={a:b for a,b in geo['D'][k].items() if a!='uid'},'old geometry/trim changed: '+k)
    req(geo['C']['classic / ruin']['tri']==1572,'original ruin geometry not observed');first=geo['D']['classic / ruin-smart'];req(first['tri']==1310 and first['texture']=='Nature fortress trim' and first['ready'] is True,'first smart ruin changed/not ready')
    new=geo['D']['classic / ruin-architect'];req(0<new['tri']<=1572 and new['texture']=='Nature fortress trim' and new['ready'] is True,'second ruin triangle cap or existing trim invalid')
    plans={p:r[p]['enabled']['info']['status']['villagePrecinct'] for p in paths};norm=lambda v:{**v,'paint':{k:w for k,w in v['paint'].items() if k!='ms'}};req(norm(plans['C'])==norm(plans['D']),'mosaic plan unexpectedly changed')
    # Verify previously selected crown geometry preserved. Material IDs in shell names may vary by boot.
    t={p:{x['name']:x for x in r[p]['towerGeometry']} for p in paths};req(t['C'].keys()==t['D'].keys(),'captured tower root inventory differs')
    normalize=lambda x:{**x,'name':re.sub(r' shell \d+-(\d+)',' shell *-\\1',x['name'])}
    for k in t['C']:
        a,b=t['C'][k],t['D'][k];req(a['position']==b['position'] and ctr(normalize(q) for q in a['parts'])==ctr(normalize(q) for q in b['parts']),f'captured tower geometry/position changed: {k}')
    fs={p:{x['label']:x for x in r[p]['frames']} for p in paths};req(LABELS<=fs['C'].keys() and LABELS<=fs['D'].keys() and all(len(fs[p])==len(r[p]['frames']) for p in paths),'missing/duplicate matched labels')
    rows=[];o.output.parent.mkdir(parents=True,exist_ok=True)
    for l in sorted(LABELS):
        x,y=fs['C'][l],fs['D'][l];req(all(x[k]==y[k] for k in ('position','time','camera','lighting')) and x['rigs']==y['rigs']==10,f'{l} native match state differs')
        req(all(len(x[k])==len(y[k])==3 and max(abs(a-b) for a,b in zip(x[k],y[k]))<.2 for k in ('eye','target')),f'{l} unmatched camera')
        for f in (x,y):req(len(f['counts'])==3 and all(fin(v) and v>0 for v in f['counts']) and len(f['countsTail'])==3 and f['countsTail'][-1]==f['counts'] and all(len(q)==3 and all(fin(v) and v>0 for v in q) for q in f['countsTail']),f'{l} invalid actual count evidence')
        req(x['counts'][2]==y['counts'][2],f'{l} native texture count changed')
        ims=[Image.open(paths[p]/(l+'.png')).convert('RGB') for p in paths];req(ims[0].size==ims[1].size,f'{l} image size mismatch');w,h=ims[0].size;sheet=Image.new('RGB',(w,2*(h+26)),'#18201a');draw=ImageDraw.Draw(sheet)
        for i,(p,f,im) in enumerate(zip(paths,(x,y),ims)):
            off=i*(h+26);draw.text((8,off+5),f'{p} ({"archive" if p=="C" else "candidate"}) | {f["counts"][0]} draws / {f["counts"][1]:,.0f} triangles',fill='white');sheet.paste(im,(0,off+26))
        sheet.save(o.output.parent/(l+'-architect-CD.jpg'),quality=94);diff=np.max(np.abs(np.asarray(ims[0],dtype=np.int16)-np.asarray(ims[1],dtype=np.int16)),axis=2)
        rows.append({'label':l,'counts':{'C':x['counts'],'D':y['counts']},'delta':[b-a for a,b in zip(x['counts'],y['counts'])],'countsTailStable':{p:all(q==f['counts'] for q in f['countsTail']) for p,f in zip(paths,(x,y))},'cameraDelta':max(abs(a-b) for k in ('eye','target') for a,b in zip(x[k],y[k])),'cpuMedianMs':[x.get('cpuMedianMs'),y.get('cpuMedianMs')],'gpuTimer':[x.get('gpuTimer'),y.get('gpuTimer')],'diffGt12Pct':float((diff>12).mean()*100)})
    result={'status':'PASS_NATIVE_ARCHITECT_RUIN_INVARIANTS_ONLY','crossRunComparison':True,'nativeQueryProfile':'C','worldExact':True,'bankExact':True,'paletteExact':True,'allOtherItemsExact':True,'FMarkedExact':272,'villageMarkedExact':166,'firstRuinExact':True,'secondRuin':{'at':list(TARGET),'authoredR':tc['authoredRadius'],'nativeR':tc['r'],'nativeH':tc['h'],'meshTriangles':[1572,new['tri']],'texture':new['texture'],'ready':True},'capturedTowerRootsExact':len(t['C']),'frames':rows,'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    o.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False}),file=sys.stderr);sys.exit(1)
