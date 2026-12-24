from donor_motion import *
from hindleg_constraint import CLIPS
old=Rig('Volchok-Foreleg-Final-Lab.glb');new=Rig('Volchok-Hindleg-Safe-Lab.glb')
def analyze(r,clip):
 a=next(x for x in r.j['animations'] if x['name']==clip);d=dur(r.g,a);_,t,T,R,S,M=r.sample(clip,max(3,int(np.ceil(d*120))+1));o={}
 for side in ['L','R']:
  I=[r.names[k+'.'+side] for k in ['Femur','Tibia','Metatarsus','HindToe']];p=M[:,:,:3,3][:,I,:];v=np.diff(p,axis=1);v/=np.linalg.norm(v,axis=-1,keepdims=True);a=np.arctan2(v[:,:,2],-v[:,:,1]);bend=np.degrees(wrap(np.diff(a,axis=1)));absangle=np.degrees(np.arccos(np.clip((v[:,:-1]*v[:,1:]).sum(-1),-1,1)))
  o[side]=dict(signedMin=bend.min(0).tolist(),signedMax=bend.max(0).tolist(),max3DAngle=absangle.max(0).tolist(),reverseStifleFrames=int((bend[:,0]>1).sum()),reverseHockFrames=int((bend[:,1]<-1).sum()),worstReverseStifleTime=float(t[bend[:,0].argmax()]),worstReverseHockTime=float(t[bend[:,1].argmin()]),samples=len(t))
 return o
a=json.loads(Path('foreleg-final-studies/audit.json').read_text());b=json.loads(Path('hindleg-safe-studies/audit.json').read_text())
rows=[]
for x in CLIPS:
 y=x+'_hind_safe';A=analyze(old,x);B=analyze(new,y)
 def skin_metrics(q,name):return [{"lod":c["lod"],"hindLegs":c["regions"]["hindLegs"],"frontLegs":c["regions"]["frontLegs"],"primaryFlags":c["flags"],"pawAabbOverlaps":c["pawAabbOverlaps"]} for c in q["clips"] if c["clip"]==name]
 rows.append(dict(source=x,corrected=y,before=A,after=B,beforeSkin=skin_metrics(a,x),afterSkin=skin_metrics(b,y)))
 print(x,'reverse',sum(z['reverseStifleFrames']+z['reverseHockFrames'] for z in A.values()),'→',sum(z['reverseStifleFrames']+z['reverseHockFrames'] for z in B.values()),flush=True)
Path('hindleg-anatomy-comparison.json').write_text(json.dumps(dict(method='Signed sagittal hind chain from actual world joint segments; target stifle negative, hock positive in rest pose. Engineering screen, not universal veterinary limit.',comparisons=rows),indent=2))
