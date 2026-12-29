#!/usr/bin/env python3
"""Independent native A/B/C evidence verifier; does not execute game or CI."""
import argparse, collections, json, math, sys
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
LABELS={'village-day-overhead','village-night-overhead','village-day-third','village-night-third','village-mirror-overhead'}
PROFILES=('A','B','C')
def req(ok,msg):
    if not ok:raise AssertionError(msg)
def load(p):return json.loads(p.read_text())
def canon(o):return json.dumps(o,sort_keys=True,separators=(',',':'))
def ctr(seq):return collections.Counter(map(canon,seq))
def is_target(a):return abs(a['x']-1230)<1e-6 and abs(a['y']-816)<1e-6 and a['key'] in {'ruin','ruin-smart'}
def valid_dimension(it):return all(type(it.get(k)) in (float,int) and math.isfinite(it[k]) for k in ('x','y','r','h','angle','authoredRadius')) and all(it[k]>0 for k in ('r','h','authoredRadius'))
def decor_key(a):return tuple(a[k] for k in ('key','x','y','r','h','angle','authoredRadius'))
def native_props(a):return {k:v for k,v in a.items() if k!='key'}
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path('rendered-village-precinct'));ap.add_argument('--output',type=Path,default=Path('village-precinct-independent-comparison.json'));args=ap.parse_args()
    root=args.root; required=[root/p/f for p in PROFILES for f in ['snapshot.json','report.json',*[l+'.png' for l in LABELS]]];missing=[str(p) for p in required if not p.is_file()]
    if missing:print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False}));return 2
    s={p:load(root/p/'snapshot.json') for p in PROFILES};r={p:load(root/p/'report.json') for p in PROFILES}
    for p in PROFILES:
        req(s[p]['w']==s['A']['w'] and s[p]['bank']==s['A']['bank'],f'{p} authoritative world/bank changed')
        req(len(s[p]['items'])==2235,f'{p} scene item count changed')
        req(all(valid_dimension(it) for it in s[p]['items']),f'{p} missing/nonfinite native dimensions')
        req(r[p]['profile']==p and r[p]['errors']==[],f'{p} profile or renderer errors invalid')
    req(s['B']['palette']==s['C']['palette'],'B/C palette differs');req(s['A']['palette']!=s['B']['palette'],'A/B painted palette unchanged')
    # Lock the whole original nondecorative snapshot, including all radius/height/angle and metadata.
    non={p:[a for a in s[p]['items'] if not a['decorative']] for p in PROFILES}
    req(ctr(non['A'])==ctr(non['B']),'B nondecorative transforms/data changed')
    target={p:[a for a in non[p] if is_target(a)] for p in PROFILES}
    req(all(len(t)==1 for t in target.values()),'target ruin identity ambiguous')
    req(target['A'][0]['key']==target['B'][0]['key']=='ruin' and target['C'][0]['key']=='ruin-smart','wrong target original/replacement')
    req(native_props(target['A'][0])==native_props(target['C'][0]),'target ruin changed source dimensions or metadata')
    req(ctr(x for x in non['A'] if not is_target(x))==ctr(x for x in non['C'] if not is_target(x)),'C altered non-target nondecorative data')
    count={p:collections.Counter((a['key'],a['decorative']) for a in s[p]['items']) for p in PROFILES};expected=count['A'].copy();expected[('ruin',False)]-=1;expected[('ruin-smart',False)]+=1
    req(count['A']==count['B'] and expected==count['C'],'species counts not preserved except one expected ruin')
    decor={p:[a for a in s[p]['items'] if a['decorative']] for p in PROFILES};req(ctr(decor['B'])==ctr(decor['C']),'B/C planting differs')
    old=collections.Counter(decor_key(a) for a in decor['A']);moved=[]
    for a in decor['B']:
        k=decor_key(a)
        if old[k]>0:old[k]-=1;req(not a.get('village'),'village marker on unchanged decor');continue
        req(a.get('village') is True and a['clear'] is True and a['actualClear'] is True,'moved decor lacks native clearance or provenance')
        req(type(a.get('villageGroup')) is int and 0<=a['villageGroup']<4,'invalid village group')
        req(min(math.hypot(a['x']-1176,a['y']-864),math.hypot(a['x']-(3000-1176),a['y']-(3000-864)))<260,'decor beyond local village')
        moved.append(a)
    req(len(moved)==sum(old.values())==92,'expected 92 paired moved decorations')
    req(all(not a.get('village') for a in decor['A']),'baseline contains village markers')
    st={p:r[p]['enabled']['info']['status']['villagePrecinct'] for p in PROFILES};plan=lambda p:{**st[p],'paint':{k:v for k,v in st[p]['paint'].items() if k!='ms'}}
    req(st['A'] is None and plan('B')==plan('C'),'baseline/palette plan mismatch')
    req(st['B']['moved']==92 and st['B']['routeCount']==3 and st['B']['paint']['stones']>=60,'expected plan and both-half stone painting absent')
    geo={p:r[p]['geometry'] for p in PROFILES}
    for p in ('A','B'):
        req(any(g['name']=='classic / ruin' and g['tri']==1572 for g in geo[p]),f'{p} missing actual original 1572-triangle ruin')
        req(not any(g['name']=='classic / ruin-smart' for g in geo[p]),f'{p} unexpected replacement')
    req(any(g['name']=='classic / ruin' and g['tri']==1572 for g in geo['C']),'C missing preserved original ruin pool')
    smart=[g for g in geo['C'] if g['name']=='classic / ruin-smart'];req(len(smart)==1 and smart[0]['tri']==1310 and smart[0]['texture']=='Nature fortress trim' and smart[0]['ready'] is True,'C actual replacement geometry/trim not ready')
    g_old=lambda p:ctr({k:v for k,v in g.items() if k!='uid'} for g in geo[p] if g['name']=='classic / ruin')
    req(g_old('A')==g_old('B')==g_old('C'),'native old ruin geometry or texture not preserved')
    fs={p:{x['label']:x for x in r[p]['frames']} for p in PROFILES}
    req(all(set(fs[p])==LABELS and len(fs[p])==len(r[p]['frames']) for p in PROFILES),'missing or duplicate matched labels')
    args.output.parent.mkdir(parents=True,exist_ok=True);rows=[]
    for label in sorted(LABELS):
        base=fs['A'][label];frames=[fs[p][label] for p in PROFILES]
        for p,f in zip(PROFILES,frames):
            req(all(f[k]==base[k] for k in ('position','time','camera','lighting')),f'{p} {label} unmatched position/time/camera/light')
            req(f['rigs']==10,f'{p} {label} missing ten rigs')
            req(all(len(f[k])==len(base[k])==3 and max(abs(x-y) for x,y in zip(f[k],base[k]))<.2 for k in ('eye','target')),f'{p} {label} unmatched native camera')
            req(len(f['counts'])==3 and all(type(v) in (float,int) and math.isfinite(v) and v>0 for v in f['counts']),f'{p} {label} invalid actual counts')
            req(len(f['countsTail'])==3 and f['countsTail'][-1]==f['counts'] and all(len(x)==3 and all(type(v) in (float,int) and math.isfinite(v) and v>0 for v in x) for x in f['countsTail']),f'{p} {label} actual counts tail malformed')
        ims=[Image.open(root/p/(label+'.png')).convert('RGB') for p in PROFILES];req(all(im.size==ims[0].size for im in ims),'native image sizes differ')
        w,h=ims[0].size;sheet=Image.new('RGB',(w,(h+24)*3),'#18221c');draw=ImageDraw.Draw(sheet);row={'label':label,'counts':{p:f['counts'] for p,f in zip(PROFILES,frames)},'deltaFromA':{p:[v-u for u,v in zip(base['counts'],f['counts'])] for p,f in zip(PROFILES,frames)},'cpuMedianMs':{p:f.get('cpuMedianMs') for p,f in zip(PROFILES,frames)},'gpuTimer':{p:f.get('gpuTimer') for p,f in zip(PROFILES,frames)},'countsTailStable':{p:all(x==f['counts'] for x in f['countsTail']) for p,f in zip(PROFILES,frames)},'countsTail':{p:f['countsTail'] for p,f in zip(PROFILES,frames)},'diffGt12Pct':{}}
        for i,(p,f,im) in enumerate(zip(PROFILES,frames,ims)):
            off=i*(h+24);draw.text((8,off+5),f'{p} | {f["counts"][0]} draws / {f["counts"][1]:,.0f} triangles',fill='white');sheet.paste(im,(0,off+24));diff=np.max(np.abs(np.asarray(ims[0],dtype=np.int16)-np.asarray(im,dtype=np.int16)),axis=2);row['diffGt12Pct'][p]=float((diff>12).mean()*100)
        sheet.save(args.output.parent/(label+'-ABC.jpg'),quality=94);rows.append(row)
    result={'status':'PASS_NATIVE_VILLAGE_INVARIANTS_ONLY','worldExact':True,'bankExact':True,'B_C_PaletteExact':True,'A_B_PaintedPaletteChanged':True,'speciesExactExceptTargetRuin':True,'nondecorativeExactExceptRuinKey':True,'decorativeMoves':len(moved),'allChangedVillagePlantsClear':True,'B_C_DecorExact':True,'ruinReplacement':{'at':[1230,816],'oldTriangles':1572,'newTriangles':1310,'texture':smart[0]['texture'],'ready':True},'frames':rows,'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    args.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False}),file=sys.stderr);sys.exit(1)
