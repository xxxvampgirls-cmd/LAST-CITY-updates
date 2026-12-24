"""Per-frame deformation constrained donor transfer, with continuous smoothing.
This is a laboratory candidate; never overrides game files or original clips."""
from donor_motion import *
from scipy.ndimage import minimum_filter1d
def main():
 f='Volchok-CC0-Fox-Fit-Lab.glb';r=Rig(f);g=GLB(f);p=json.loads(Path('anatomy_profile_volchok.json').read_text());H=p['height'];ids=r.j['skins'][0]['joints'];ib=r.g.a(r.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 geo=[]
 for mesh in r.j['meshes']:
  a=mesh['primitives'][0];at=a['attributes'];P=r.g.a(at['POSITION']);J=r.g.a(at['JOINTS_0']).astype(int);W=r.g.a(at['WEIGHTS_0']);F=r.g.a(a['indices']).reshape(-1,3).astype(int);E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1),axis=0);L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=-1);keep=L>.01*H
  geo.append((np.c_[P,np.ones(len(P))],J,W,E[keep],L[keep]))
 a,ts,T,R,S,_=r.sample('run',121);b,_,U,Q,_,_=r.sample('run_cc0_fox_fit_45',121);relative=Rotation.from_quat(R.reshape(-1,4)).inv()*Rotation.from_quat(Q.reshape(-1,4));D=relative.as_rotvec().reshape(R.shape[0],R.shape[1],3)
 def pose(i,w):
  return T[i]+w*(U[i]-T[i]),(Rotation.from_quat(R[i])*Rotation.from_rotvec(D[i]*w)).as_quat()
 def screen(i,w):
  t,q=pose(i,w);M=r.fk(t,q,S[i])[ids]@ib
  for P,J,W,E,L in geo:
   x=sum(np.einsum('vij,vj->vi',M[J[:,k],:3,:],P)*W[:,k,None] for k in range(4));ratio=np.linalg.norm(x[E[:,0]]-x[E[:,1]],axis=-1)/L
   if np.quantile(ratio,.01)<.665 or np.quantile(ratio,.99)>1.46 or x[:,1].min()<-0.003*H:return False
  return True
 vals=[]
 for i in range(len(ts)):
  # Search largest verified discrete amount, do not assume monotonic skin deformation.
  vals.append(next((w for w in np.linspace(1,0,11) if screen(i,w)),0.))
 raw=np.array(vals);period=raw[:-1];w=np.minimum(period,gaussian_filter1d(minimum_filter1d(period,7,mode='wrap'),1.7,mode='wrap'));w=np.r_[w,w[0]]
 # Post-smoothing screening; if a nonmonotonic interval fails, conservatively reduce with neighboring guard.
 bad=[i for i,v in enumerate(w) if not screen(i,v)]
 for i in bad:
  w[max(0,i-3):min(len(w),i+4)]=0
 TT,RR=zip(*(pose(i,v) for i,v in enumerate(w)));TT=np.array(TT);RR=np.array(RR);b=copy.deepcopy(a);b['name']='run_cc0_fox_fit_adaptive';b['extras']={'lcExperiment':{'source':'run_cc0_fox_fit_45','kind':'closed-loop per-frame geometry screen, conservative smoothed amplitude','meanBlend':float(w.mean()),'researchOnly':True}}
 for i in range(38):
  if np.max(abs(RR[:,i]-R[:,i]))>1e-6:write_channel(g,b,i,'rotation',ts,sign_continuity(RR[:,i]))
 write_channel(g,b,0,'translation',ts,TT[:,0]);g.j['animations'].append(b);g.save('Volchok-CC0-Fox-Fit-Adaptive-Uncompacted.glb')
 Path('adaptive-fit-metrics.json').write_text(json.dumps({'amplitudeFractionOf45':w.tolist(),'meanBlendOf45':float(w.mean()),'maxBlendOf45':float(w.max()),'minBlendOf45':float(w.min()),'screenFrames':len(w),'initialPostSmoothFails':bad},indent=2))
 print('adaptive blend',w.min(),w.mean(),w.max(), 'post smooth fails',bad)
if __name__=='__main__':main()
