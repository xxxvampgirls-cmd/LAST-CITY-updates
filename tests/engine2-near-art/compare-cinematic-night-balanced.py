#!/usr/bin/env python3
"""Native cinematic balanced night A/C offline QA; captures must be from real renderer."""
import argparse, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
LABELS={'day-overhead','night-third','night-overhead','night-reverse-third'}
def req(ok,msg):
    if not ok:raise AssertionError(msg)
def load(p):return json.loads(p.read_text())
def finite(a):return type(a) in (int,float) and math.isfinite(a)
def vecsame(a,b,eps=1e-5):return len(a)==len(b) and all(finite(x) and finite(y) and abs(x-y)<=eps for x,y in zip(a,b))
def subset(obj,exclude):return {k:v for k,v in obj.items() if k not in exclude}
def roi_stats(a):
    # Center field only, avoiding top HUD, side controls and bottom buttons. Includes sky in third-person.
    h,w=a.shape[:2];q=a[int(h*.25):int(h*.80),int(w*.28):int(w*.76)].astype(float)
    l=q@np.array([.2126,.7152,.0722]);return {'lumaMean':float(l.mean()),'lumaP05':float(np.percentile(l,5)),'lumaP95':float(np.percentile(l,95)),'darkLt20Pct':float((l<20).mean()*100),'brightGt235Pct':float((l>235).mean()*100)}
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path('rendered-cinematic-night-balanced'));ap.add_argument('--output',type=Path,default=Path('cinematic-night-balanced-independent-comparison.json'));a=ap.parse_args();r=a.root
    files=[r/'report.json',r/'snapshot-before.json',r/'snapshot-after.json',*[r/(v+'-'+l+'.png') for v in 'AC' for l in LABELS]]
    missing=[str(p) for p in files if not p.is_file()]
    if missing:print(json.dumps({'status':'NOT_RUN','missing':missing,'releaseApproval':False}));return 2
    rep=load(files[0]);s0=load(files[1]);s1=load(files[2]);req(rep['profile']=='F','wrong native control profile');req(rep['errors']==[],'native renderer/page errors')
    for k in ('w','bank','items','palette','profile'):req(k in s0 and k in s1 and s0[k]==s1[k],f'world snapshot changed: {k}')
    req(len(s0['items'])==len(s1['items'])==2235,'incorrect scene item count')
    f={(q['variant'],q['label']):q for q in rep['frames']};req(len(f)==len(rep['frames'])==8 and set(f)=={(v,l) for v in 'AC' for l in LABELS},'missing or duplicate actual views')
    rows=[];a.output.parent.mkdir(parents=True,exist_ok=True)
    for label in sorted(LABELS):
        b,c=f['A',label],f['C',label];req(all(b[k]==c[k] for k in ('time','camera','position')) and b['rigs']==c['rigs']==10,f'{label} state mismatch')
        req(all(vecsame(b[k],c[k],.2) and len(b[k])==3 for k in ('eye','target')),f'{label} native camera mismatch')
        lights=[{l['name']:l for l in x['lighting']} for x in (b,c)]
        req(all(len(lights[i])==len(v['lighting']) for i,v in enumerate((b,c))) and lights[0].keys()==lights[1].keys(),f'{label} light inventory differs')
        req({'sun','sky'}<=lights[0].keys(),f'{label} missing native primary lights')
        for name in lights[0]:
            if name not in ('sun','sky'):req(lights[0][name]==lights[1][name],f'{label} unrelated light changed: {name}')
            else:req(lights[0][name].keys()==lights[1][name].keys(),f'{label} light fields changed: {name}')
        req(len(b['sky'])==len(c['sky'])==4 and all(finite(y) and 0<=y<=1 for z in (b['sky'],c['sky']) for y in z),f'{label} invalid sky')
        req(subset(b['dayNight'],{'sun','hemi'})==subset(c['dayNight'],{'sun','hemi'}),f'{label} time phase/lamp/mist changed')
        req(b['heroFill']==c['heroFill'],f'{label} hero material fill changed')
        req(b['moon'] is not None and c['moon'] is not None and subset(b['moon'],{'front','visible'})==subset(c['moon'],{'front','visible'}),f'{label} moon asset/strength changed')
        h0,h1=b['horizon'],c['horizon'];req(h0 is not None and h1 is not None,'missing horizon evidence')
        req(subset(h0,{'tint','angle','vertical'})==subset(h1,{'tint','angle','vertical'}),f'{label} horizon resources/activation changed')
        req(all(finite(h0[k]) and finite(h1[k]) and abs(h0[k]-h1[k])<.001 for k in ('angle','vertical')),f'{label} horizon geometry/camera changed')
        if label=='day-overhead':
            req(b['lighting']==c['lighting'] and b['sky']==c['sky'] and b['dayNight']==c['dayNight'] and b['moon']==c['moon'] and h0['tint']==h1['tint'],'daytime rendering values changed')
        if label.startswith('night-'):
            req(b['sky']!=c['sky'] and lights[0]['sun']!=lights[1]['sun'] and lights[0]['sky']!=lights[1]['sky'],f'{label} night option not visibly active in native values')
            if h0['enabled']:req(h0['tint']!=h1['tint'],f'{label} active horizon tint unchanged')
        for fr in (b,c):
            req(len(fr['counts'])==3 and all(finite(y) and y>0 for y in fr['counts']),f'{label} actual count evidence invalid')
            req(len(fr['countsTail'])==3 and fr['countsTail'][-1]==fr['counts'] and all(len(q)==3 and all(finite(y) and y>0 for y in q) for q in fr['countsTail']),f'{label} actual count tail malformed')
        req(b['counts'][2]==c['counts'][2],f'{label} texture inventory count changed')
        ims=[Image.open(r/(v+'-'+label+'.png')).convert('RGB') for v in 'AC'];req(ims[0].size==ims[1].size,f'{label} native image size changed')
        arrays=[np.asarray(im) for im in ims];d=np.max(np.abs(arrays[0].astype(np.int16)-arrays[1].astype(np.int16)),axis=2);w,h=ims[0].size
        row={'label':label,'time':b['time'],'phase':b['dayNight']['phase'],'cameraMaxDelta':max(abs(x-y) for k in ('eye','target') for x,y in zip(b[k],c[k])),'counts':{'A':b['counts'],'C':c['counts']},'delta':[y-x for x,y in zip(b['counts'],c['counts'])],'countsTailStable':{v:all(t==fr['counts'] for t in fr['countsTail']) for v,fr in zip('AC',(b,c))},'countsTail':{v:fr['countsTail'] for v,fr in zip('AC',(b,c))},'cpuMedianMs':[b.get('cpuMedianMs'),c.get('cpuMedianMs')],'gpuTimer':[b.get('gpuTimer'),c.get('gpuTimer')],'lightChanged':[k for k in lights[0] if lights[0][k]!=lights[1][k]],'lighting':{'A':b['lighting'],'C':c['lighting']},'sky':{'A':b['sky'],'C':c['sky']},'horizon':{'A':h0,'C':h1},'moon':{'A':b['moon'],'C':c['moon']},'diffGt12Pct':float((d>12).mean()*100),'roi':{v:roi_stats(x) for v,x in zip('AC',arrays)}};rows.append(row)
        sheet=Image.new('RGB',(w,2*(h+26)),'#172028');draw=ImageDraw.Draw(sheet)
        for i,(v,fr,im) in enumerate(zip('AC',(b,c),ims)):
            off=i*(h+26);draw.text((10,off+5),f'{v} | {fr["counts"][0]} draws / {fr["counts"][1]:,.0f} triangles | t={fr["time"]}',fill='white');sheet.paste(im,(0,off+26))
        sheet.save(a.output.parent/(label+'-cinematic-night-balanced-AC.jpg'),quality=94)
    prior=load(Path('cinematic-night-independent-comparison.json'));previous={x['label']:x for x in prior['frames']}
    for row in rows:
        # Prior B is a different native run: descriptive luminance context only.
        old=previous[row['label']];row['priorRunB_RoiLuma']=old['roi']['B'];row['priorRunA_RoiLuma']=old['roi']['A'];row['crossRunCMinusPriorB_LumaMean']=row['roi']['C']['lumaMean']-old['roi']['B']['lumaMean']
    result={'status':'PASS_NATIVE_CINEMATIC_BALANCED_INVARIANTS_ONLY','worldExact':True,'bankExact':True,'layoutExact':True,'paletteExact':True,'daytimeLightSkyExact':True,'nightOnlyPrimaryAtmosphereChanged':True,'textureCountsExact':True,'frames':rows,'errors':[],'artApproval':False,'releaseApproval':False,'deviceFPSVerified':False,'fullRegressionVerified':False}
    a.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));return 0
if __name__=='__main__':
    try:sys.exit(main())
    except (AssertionError,KeyError,ValueError,OSError,TypeError) as exc:print(json.dumps({'status':'FAIL','reason':str(exc),'releaseApproval':False}),file=sys.stderr);sys.exit(1)
