"""Match native canine flight clearance in the verified main flight interval;
the root translation only is altered, with zero change on takeoff/landing."""
from husky_transfer import pads_setup
from donor_motion import *
from scipy.ndimage import gaussian_filter1d
src=Rig('open-rig-library/extended/husky.glb');r=Rig('Volchok-Husky-Motion-Lab.glb');g=GLB('Volchok-Husky-Motion-Lab.glb')
name='land_husky_adaptive';a0=next(z for z in r.j['animations'] if z['name']==name);d=dur(r.g,a0);n=max(3,int(np.ceil(d*120))+1);a,t,T,R,S,M=r.sample(name,n);_,st,_,_,_,SM=src.sample('AnimalArmature|Jump_ToIdle',n);sp,_,_,sh,sfloor=pads_setup(src,True);tp,_,_,th,tfloor=pads_setup(r,False)
sg=sp(SM)[1].min(1)-sfloor;tg=tp(M)[1].min(1)-tfloor;ph=t/d
phase=json.loads(Path('husky-phase-comparison.json').read_text())['comparisons'][-1]['fit'];start=phase['longestNoMarkedSupportStart']/d;end=phase['longestNoMarkedSupportEnd']/d
# Main flight only, smooth endpoints, scale by measured mean physical leg ratio.
ratio=.602;gate=smooth((ph-start)/.085)*smooth((end-ph)/.085);need=np.maximum(0,ratio*sg-tg);lift=gate*np.minimum(.20,gaussian_filter1d(need,1.3));T[:,0,1]+=lift
b=copy.deepcopy(a);b['name']='land_husky_source_arc';b['extras']={'lcExperiment':{'source':name,'sourceClip':'AnimalArmature|Jump_ToIdle','method':'leg-length normalized source pad clearance, smooth positive root shift only during existing major no-marked-support interval','researchOnly':True}}
write_channel(g,b,0,'translation',t,T[:,0]);g.j['animations'].append(b);g.save('Volchok-Husky-Arc-Uncompacted.glb');g.j['animations']=[b];g.save('Volchok-Husky-Arc-Only.glb')
M2=np.stack([r.fk(x,y,z) for x,y,z in zip(T,R,S)]);new=tp(M2)[1].min(1)-tfloor;meta=dict(clip=b['name'],sourceMaxGap=float(sg.max()),baselineMaxGap=float(tg.max()),fitMaxGap=float(new.max()),extraRootLiftMax=float(lift.max()),flightPhaseStart=float(start),flightPhaseEnd=float(end),ratio=ratio,sourceSha256=src.g.sha256);Path('husky-arc-metrics.json').write_text(json.dumps(meta,indent=2));print(meta)
