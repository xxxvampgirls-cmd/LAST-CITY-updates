"""Study feline-specific source on differently proportioned static CC0 cat.
No canine motion reused; target geometry & bind unchanged. No jaw motion."""
from species_study import *
from behavior_transfer import norm,swing,cap_rot,world_set,world_fit
from donor_motion import GLB,write_channel,sign_continuity,smooth
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
def src_pads(src):
 geos=[g for g in geometries(src) if 'LOD1' not in g['name']];rest=[skin(src.rest[None],g)[0] for g in geos];height=max(v[:,1].max() for v in rest)-min(v[:,1].min() for v in rest);floor=min(v[:,1].min() for v in rest)
 names=['FrontLowerLeg_L','FrontLowerLeg_R','BackLowerLeg_L','BackLowerLeg_R'];feet=np.array([src.pos(src.rest,k) for k in names]);masks=[[] for _ in range(4)]
 for g,v in zip(geos,rest):
  dd=np.linalg.norm(v[:,None,[0,2]]-feet[None,:,[0,2]],axis=-1);near=dd.argmin(1)
  for k in range(4):
   m=(near==k)&(dd[:,k]<.19*height)&(v[:,1]<floor+.14*height)
   if m.any():masks[k].append((g,m))
 def pads(M):return np.stack([np.concatenate([skin(M,g,m) for g,m in ms],1).mean(1) for ms in masks],1)
 return pads,pads(src.rest[None])[0],height
def fit_limb(src,trg,A,t,r,side,front,goal,w):
 side=side.lower();label='front' if front else 'back';source=('Front' if front else 'Back')+'LowerLeg_'+side.upper()
 if front:chain=[f'front_leg_{k}_{side}' for k in ['upper','lower','ankle','foot','tip']]
 else:chain=[f'back_leg_{k}_{side}' for k in ['upper','lower','ankle','foot','toe','tip']]
 a,b,c,*rest=chain;P=np.array([trg.pos(trg.rest,x) for x in chain]);L=np.linalg.norm(np.diff(P,axis=0),axis=1);M=trg.fk(t,r);start=trg.pos(M,a)
 from behavior_transfer import delta
 footrot=cap_rot(delta(src,A,source),w,34);d=footrot@(P[-1]-P[2]);target=goal-d
 direction=norm(target-start);k=float(np.clip(np.linalg.norm(target-start),abs(L[0]-L[1])+.004,L[0]+L[1]-.004));ankle=start+k*direction
 p=P[1]-P[0];p=norm(p-direction*(p@direction));sl=src.pos(A,source)-src.pos(A,source.replace('Lower','Upper'));sl=norm(sl-direction*(sl@direction));pole=norm(.8*p+.2*sl)
 if np.linalg.norm(pole)<.1:pole=norm(np.cross(direction,[1.,0,0]))
 along=(L[0]**2-L[1]**2+k*k)/(2*k);joint=start+along*direction+np.sqrt(max(0,L[0]**2-along**2))*pole
 for name,u,v in [(a,P[1]-P[0],joint-start),(b,P[2]-P[1],ankle-joint)]:world_set(trg,t,r,name,swing(u,v)@trg.rest[trg.names[name],:3,:3])
 for name in chain[2:]:world_set(trg,t,r,name,footrot@trg.rest[trg.names[name],:3,:3])
 return float(np.linalg.norm(trg.pos(trg.fk(t,r),chain[-1])-goal))
def mesh_clearance(trg,T,R,geo):
 M=np.stack([trg.fk(t,r) for t,r in zip(T,R)]);y=np.full(len(M),np.inf)
 for g in geo:
  for i in range(0,len(M),16):j=min(i+16,len(M));y[i:j]=np.minimum(y[i:j],skin(M[i:j],g)[:,:,1].min(1))
 return y
def main():
 base=Path('open-rig-library');src=Rig(str(base/'extended/cat-vuena.glb'));trg=Rig(str(base/'templates/cat.glb'));g=GLB(str(base/'templates/cat.glb'));g.j['animations']=[];geo=geometries(trg);pads,restpads,sourceheight=src_pads(src);trgrest=[skin(trg.rest[None],v)[0] for v in geo];h=max(v[:,1].max() for v in trgrest)-min(v[:,1].min() for v in trgrest);floor=min(v[:,1].min() for v in trgrest)
 root=trg.names['hips'];parent=trg.par[root];pworld=trg.rest[parent,:3,:3];ratio=trg.pos(trg.rest,'hips')[1]/src.pos(src.rest,'Hips')[1]
 feet=[('l',True),('r',True),('l',False),('r',False)];toe_names=[('front' if front else 'back')+'_leg_tip_'+s for s,front in feet];toe_rest=np.array([trg.pos(trg.rest,k) for k in toe_names]);meta=[]
 for clip,amp in [('walk',.90),('run',.80),('jump',.65),('sit',.65)]:
  duration=max(float(src.g.a(sm['input'])[-1,0]) for a in src.j['animations'] if a['name']==clip for sm in a['samplers'])
  _,ts,_,_,_,M=src.sample(clip,max(3,round(duration*60)+1));pt=pads(M);T=np.tile(trg.t,(len(ts),1,1));R=np.tile(trg.r,(len(ts),1,1));errs=[]
  for i,A in enumerate(M):
   t,r=T[i],R[i];delta=src.pos(A,'Hips')-src.pos(src.rest,'Hips');t[root]+=np.linalg.solve(pworld,delta*np.array([ratio,ratio,ratio*.75])*amp)
   for a,b,w,l in [('hips','Hips',amp,35),('spine_1','Spine',amp*.4,22),('spine_2','Spine',amp*.6,30),('spine_3','Spine',amp,38),('spine_4','Neck',amp,40),('spine_5','Neck',amp,40),('head','Head',amp,40),('nose','Head',amp,40),('tail_1','Tail_1',amp,50),('tail_2','Tail_1',amp,50),('tail_3','Tail_2',amp,50),('tail_4','Tail_2',amp,50)]:world_fit(src,trg,A,t,r,a,b,w,l)
   # independent ear chains retain rest shape; no mouth deformation
   for side in ['l','r']:
    for e in ['ear_1_','ear_2_']:world_fit(src,trg,A,t,r,e+side,'Ear_'+side.upper(),amp,35)
   # Ground-space target built from skinned native feline pad displacements, scaled by target leg height.
   goals=toe_rest+(pt[i]-restpads)*np.array([ratio*.75,ratio,ratio*.75])*amp
   for k,(side,front) in enumerate(feet):errs.append(fit_limb(src,trg,A,t,r,side,front,goals[k],amp))
  # Real target skin floor, raise only what is necessary; retain distinct source gait timing.
  y=mesh_clearance(trg,T,R,geo);need=np.maximum(0,floor+.001-y);mode='wrap' if clip in ('walk','run','sit') else 'nearest';lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,5,mode=mode),1.0,mode=mode));T[:,root]+=np.stack([np.linalg.solve(pworld,[0,z,0]) for z in lift])
  a={'name':'feline_'+clip+'_fit','samplers':[],'channels':[],'extras':{'lcExperiment':{'donor':'Vuena CC0 cat','sourceSha256':src.g.sha256,'clip':clip,'strength':amp,'researchOnly':True}}}
  for j in trg.j['skins'][0]['joints']:
   if np.max(abs(R[:,j]-trg.r[j]))>1e-7:write_channel(g,a,j,'rotation',ts,sign_continuity(R[:,j]))
  write_channel(g,a,root,'translation',ts,T[:,root]);g.j['animations'].append(a)
  meta.append(dict(clip=a['name'],sourceClip=clip,duration=duration,rootCorrectionHeight=float(lift.max()/h),endpointRmsHeight=float(np.sqrt(np.mean(np.square(errs)))/h),strength=amp))
  print(meta[-1],flush=True)
 g.save(str(base/'templates/cat-feline-fit.glb'));(base/'templates/cat-feline-fit-metrics.json').write_text(json.dumps(meta,indent=2))
if __name__=='__main__':main()
