from donor_motion import *
pairs=[('walk_husky_adaptive','walk_husky_adaptive_foreleg_safe'),('run_husky_adaptive','run_husky_adaptive_foreleg_safe_soft'),('jump_husky_adaptive','jump_husky_adaptive_foreleg_clear_soft'),('land_husky_source_arc','land_husky_source_arc_foreleg_safe_soft')]
old=Rig('Volchok-Husky-Final-Arc-Lab.glb');new=Rig('Volchok-Foreleg-Final-Lab.glb')
def analyze(r,clip):
 a=next(x for x in r.j['animations'] if x['name']==clip);d=dur(r.g,a);_,t,T,R,S,M=r.sample(clip,max(3,int(np.ceil(d*120))+1));o={}
 for s in ['L','R']:
  I=[r.names[k+'.'+s] for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']];P=M[:,:,:3,3][:,I,:];v=np.diff(P,axis=1);V=v/np.linalg.norm(v,axis=-1,keepdims=True);angle=np.arctan2(V[:,:,2],-V[:,:,1]);bend=np.degrees(wrap(np.diff(angle,axis=1)));abs_angle=np.degrees(np.arccos(np.clip((V[:,:-1]*V[:,1:]).sum(-1),-1,1)))
  o[s]=dict(signedMin=bend.min(0).tolist(),signedMax=bend.max(0).tolist(),max3DAngle=abs_angle.max(0).tolist(),reverseElbowFrames=int((bend[:,1]<-1).sum()),wristOutsideScreenFrames=int(((bend[:,2]<-6.2)|(bend[:,2]>34.2)).sum()),worstReverseElbowTime=float(t[bend[:,1].argmin()]),worstWristTime=float(t[np.abs(bend[:,2]).argmax()]),samples=len(t))
 return o
a=json.loads(Path('husky-motion-studies/audit.json').read_text());b=json.loads(Path('foreleg-safe-studies/audit.json').read_text());b['clips']+=json.loads(Path('foreleg-separation-study/audit.json').read_text())['clips'];b['clips']+=json.loads(Path('foreleg-soft-studies/audit.json').read_text())['clips'];b['clips']+=json.loads(Path('foreleg-run-soft-study/audit.json').read_text())['clips']
rows=[]
for x,y in pairs:
 A=analyze(old,x);B=analyze(new,y)
 def skin_metrics(q,name):return [{"lod":c["lod"],"frontLegs":c["regions"]["frontLegs"],"primaryFlags":c["flags"],"pawAabbOverlaps":c["pawAabbOverlaps"]} for c in q["clips"] if c["clip"]==name]
 rows.append(dict(source=x,corrected=y,before=A,after=B,beforeSkin=skin_metrics(a,x),afterSkin=skin_metrics(b,y)))
 print(x,'reverse',sum(z['reverseElbowFrames'] for z in A.values()),'→',sum(z['reverseElbowFrames'] for z in B.values()),'wrist max',max(z['max3DAngle'][2] for z in A.values()),'→',max(z['max3DAngle'][2] for z in B.values()),flush=True)
 print('signed elbow min',min(z['signedMin'][1] for z in A.values()),'→',min(z['signedMin'][1] for z in B.values()),'wrist range',min(z['signedMin'][2] for z in B.values()),max(z['signedMax'][2] for z in B.values()))
Path('foreleg-anatomy-comparison.json').write_text(json.dumps(dict(method='Signed sagittal bend of successive bone segments, + elbow bend from target anatomical rest. Engineering screen limits 4..80 elbow, -6..34 carpus, not a veterinary claim. Different 3D bend may include lateral variation; geometry skin independently sampled.',comparisons=rows),indent=2))
