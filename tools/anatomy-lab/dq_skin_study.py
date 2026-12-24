"""Study dual-quaternion skinning on existing laboratory mesh. No game shader
changes. Source: Kavan et al., Geometric Skinning with Approximate Dual
Quaternion Blending, ACM TOG 2008. Compute independently from skin transforms."""
from donor_motion import *
from husky_adaptive import setup,morphs
def qmul(a,b):
 v=a[...,:3];w=b[...,:3];s=a[...,3,None];t=b[...,3,None]
 return np.concatenate([s*w+t*v+np.cross(v,w),s*t-(v*w).sum(-1,keepdims=True)],axis=-1)
def dq_skin(M,P,J,W):
 q=Rotation.from_matrix(M[:,:3,:3]).as_quat();dual=.5*qmul(np.c_[M[:,:3,3],np.zeros(len(q))],q);qq=q[J];dd=dual[J];ref=qq[np.arange(len(P)),W.argmax(1)];sign=np.where((qq*ref[:,None]).sum(-1)<0,-1.,1.);r=np.einsum('vk,vki->vi',W*sign,qq);d=np.einsum('vk,vki->vi',W*sign,dd);n=np.linalg.norm(r,axis=1)[:,None];r/=np.maximum(n,1e-12);d/=np.maximum(n,1e-12);d-=r*(r*d).sum(1)[:,None];conj=np.c_[-r[:,:3],r[:,3]];tr=2*qmul(d,conj)[:,:3]
 return Rotation.from_quat(r).apply(P)+tr
def linear(M,P,J,W):
 X=np.c_[P,np.ones(len(P))];return sum(np.einsum('vij,vj->vi',M[J[:,k],:3,:],X)*W[:,k,None] for k in range(W.shape[1]))
def regions(P,E,H):
 x,y,z=((P[E[:,0]]+P[E[:,1]])/2).T
 return {'front':(y<.25*H)&(z>.12),'hind':(y<.25*H)&(z<-.14),'trunk':(y>.25*H)&(y<.54*H)&(abs(z)<.72)}
if __name__=='__main__':
 p=json.loads(Path('anatomy_profile_volchok.json').read_text());H=p['height'];out=[]
 for file,clips in [('Volchok-Behavior-Final-Lab.glb',['sit_cc0','sit_cc0_safe']),('Volchok-Seated-Anatomy-Lab.glb',['sit_cc0_safe_seated_anatomy']),('Volchok-Hindleg-Safe-Lab.glb',['run_husky_adaptive_foreleg_safe_soft_hind_safe'])]:
  r=Rig(file);ids,ib,geo=setup(r,p)
  for name in clips:
   _,t,T,R,S,M=r.sample(name,25);a=next(c for c in r.j['animations'] if c['name']==name);Mw=morphs(r,a,t);M=M[:,ids]@ib
   for mi,P,J,W,D,E,L,masks in geo:
    reg=regions(P,E,H)
    for meth in ['LBS','DQS','MIX50','MIX75']:
     lo=1e9;hi=0.;floor=1e9;regs={k:[1e9,0.] for k in reg}
     for i,mt in enumerate(M):
      V=P+np.einsum('m,mvc->vc',Mw[mi][i],D) if mi in Mw else P;LBS=linear(mt,V,J,W);DQ=dq_skin(mt,V,J,W)
      x=LBS if meth=='LBS' else DQ if meth=='DQS' else LBS+(DQ-LBS)*(.5 if meth=='MIX50' else .75)
      # geometry actual masks, exclude facial/neck region from volume morph in subsequent bake
      rat=np.linalg.norm(x[E[:,0]]-x[E[:,1]],axis=-1)/L;lo=min(lo,float(np.quantile(rat,.01)));hi=max(hi,float(np.quantile(rat,.99)));floor=min(floor,float(x[:,1].min()))
      for k,mask in reg.items():regs[k][0]=min(regs[k][0],float(np.quantile(rat[mask],.01)));regs[k][1]=max(regs[k][1],float(np.quantile(rat[mask],.99)))
     row=dict(file=file,clip=name,lod=r.j['meshes'][mi]['name'],method=meth,compressionP01=lo,stretchP99=hi,floor=floor,regions=regs);out.append(row)
     print(name,row['lod'],meth,round(lo,3),round(hi,3),'hind',np.round(regs['hind'],3),'trunk',np.round(regs['trunk'],3),'floor',round(floor,3),flush=True)
 Path('dq-skin-study.json').write_text(json.dumps(out,indent=2))
