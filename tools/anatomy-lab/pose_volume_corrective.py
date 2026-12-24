"""Local corrective-shape study for seated trunk and rear skin. 
Weld rest-position UV splits before solving; preserve paws, skull and rest mesh.
The solve produces a per-pose shape correction to existing linear skinning,
not a new game shader or a replacement model."""
from sit_support_solver import *
from dq_skin_study import linear
def relax(P,F,x,J,W,rig,geo,H,iters=32):
 # Weld coincident positions (UV seams). Work on unique vertices, preserving topology.
 key=np.round(P/(1e-5*H)).astype(np.int64);_,inv=np.unique(key,axis=0,return_inverse=True);N=inv.max()+1;counts=np.bincount(inv)
 def avg(v):
  out=np.zeros((N,v.shape[1]));np.add.at(out,inv,v);return out/counts[:,None]
 rest=avg(P);pos=avg(x);original=pos.copy();E=np.unique(np.sort(np.concatenate([inv[F[:,[0,1]]],inv[F[:,[1,2]]],inv[F[:,[2,0]]]],axis=0),axis=1),axis=0);L=np.linalg.norm(rest[E[:,0]]-rest[E[:,1]],axis=-1);keep=L>.002*H;E=E[keep];L=L[keep]
 # Localized weighting, pinned paws (including hock/sole) and skull.
 bone_names=['Pelvis','Lumbar','Thorax','Chest','Femur.L','Femur.R','Tibia.L','Tibia.R','Metatarsus.L','Metatarsus.R','Scapula.L','Scapula.R','Humerus.L','Humerus.R']
 ids=[geo['ids'].index(rig.names[n]) for n in bone_names];weight=np.sum(W*np.isin(J,ids),axis=1)
 y=P[:,1];z=P[:,2];mob=weight*smooth((y-.18)/.20)*smooth((1.78-y)/.20)*smooth((z+1.30)/.15)
 mobility=avg(mob[:,None]).ravel();mobility=np.clip(mobility,0,1)
 i,j=E.T;wi=mobility[i];wj=mobility[j];active=(wi+wj)>1e-6;i,j,L,wi,wj=i[active],j[active],L[active],wi[active],wj[active]
 for _ in range(iters):
  v=pos[j]-pos[i];length=np.linalg.norm(v,axis=1);target=np.clip(length,.78*L,1.28*L);change=(length-target)/np.maximum(length,1e-9);cor=v*change[:,None]/np.maximum(wi+wj,1e-9)[:,None];acc=np.zeros_like(pos);wt=np.zeros(N)
  np.add.at(acc,i,wi[:,None]*cor);np.add.at(acc,j,-wj[:,None]*cor);np.add.at(wt,i,(wi>0).astype(float));np.add.at(wt,j,(wj>0).astype(float))
  pos+=.9*acc/np.maximum(wt,1)[:,None];dr=pos-original;dn=np.linalg.norm(dr,axis=1);pos=original+dr*np.minimum(1,.075*H/np.maximum(dn,1e-9))[:,None]
 # preserve each UV split's identical base motion while adding the welded displacement
 return x+(pos-original)[inv],mob
def local_delta(M,P,J,W,world_delta,H):
 A=np.einsum('vk,vkij->vij',W,M[J,:3,:3]);At=A.transpose(0,2,1);reg=np.eye(3)[None]*1e-5
 delta=np.linalg.solve(At@A+reg,(At@world_delta[:,:,None]))[:,:,0]
 n=np.linalg.norm(delta,axis=1);delta*=np.minimum(1,.10*H/np.maximum(n,1e-9))[:,None]
 return delta
if __name__=='__main__':
 r=Rig('Volchok-Anatomy-v4-Review.glb');supports,legs=setup(r);u,q,rows,low=solve(r,.60,36,.43,-.16,supports,legs);H=2.8893669;ids=r.j['skins'][0]['joints'];ib=r.g.a(r.j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);M=r.fk(u,q)[ids]@ib;out=[]
 for geo,masks,E,L,reg,rump in supports:
  P=geo['X'][:,:3];J=geo['J'];W=geo['W'];x=linear(M,P,J,W)
  v,mob=relax(P,geo['F'],x,J,W,r,geo,H);D=local_delta(M,P,J,W,v-x,H);actual=linear(M,P+D,J,W)
  for amp in [0,.5,.75,1.]:
   xx=linear(M,P+D*amp,J,W);rat=np.linalg.norm(xx[E[:,0]]-xx[E[:,1]],axis=-1)/L;row=dict(lod=geo['name'],blend=amp,p01=float(np.quantile(rat,.01)),p99=float(np.quantile(rat,.99)),floor=float(xx[:,1].min()),rump=float(xx[rump,1].min()),regions={k:np.quantile(rat[z],[.01,.99]).tolist() for k,z in reg.items()},localDeltaMax=float(np.linalg.norm(D,axis=1).max()));out.append(row);print(row,flush=True)
 Path('seated-corrective-static-study.json').write_text(json.dumps(out,indent=2))
