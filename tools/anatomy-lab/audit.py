#!/usr/bin/env python3
"""Read-only rig/skin geometry audit. Uses actual GLB frames, including facial morphs."""
import argparse,json,struct,hashlib,itertools
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
class GLB:
 def __init__(self,path):
  self.path=Path(path);b=self.path.read_bytes();self.sha256=hashlib.sha256(b).hexdigest();assert b[:4]==b'glTF';n=struct.unpack_from('<I',b,12)[0];self.j=json.loads(b[20:20+n]);self.raw=b[28+n:]
 def a(self,i):
  a=self.j['accessors'][i];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
  if 'bufferView' not in a:x=np.zeros((a['count'],n),dtype=dt)
  else:
   v=self.j['bufferViews'][a['bufferView']];x=np.ndarray((a['count'],n),dt,buffer=self.raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*dt.itemsize),dt.itemsize)).copy()
  if 'sparse'in a:
   s=a['sparse'];iv=s['indices'];vv=s['values'];idt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4'}[iv['componentType']]);idx=np.frombuffer(self.raw,idt,s['count'],self.j['bufferViews'][iv['bufferView']].get('byteOffset',0)+iv.get('byteOffset',0));v=np.frombuffer(self.raw,dt,s['count']*n,self.j['bufferViews'][vv['bufferView']].get('byteOffset',0)+vv.get('byteOffset',0)).reshape(-1,n);x[idx]=v
  if a.get('normalized') and dt.kind in 'ui':
   x=x.astype(float)/np.iinfo(dt).max
   if dt.kind=='i':x=np.maximum(-1,x)
  return x
def front_ray(P,F,x,y):
 a,b,c=P[F].transpose(1,0,2);v=b-a;w=c-a; q=np.array([x,y])-a[:,:2]; d=v[:,0]*w[:,1]-v[:,1]*w[:,0];ok=abs(d)>1e-9
 u=np.divide(q[:,0]*w[:,1]-q[:,1]*w[:,0],d,out=np.zeros_like(d),where=ok);k=np.divide(v[:,0]*q[:,1]-v[:,1]*q[:,0],d,out=np.zeros_like(d),where=ok);ok&=(u>=-1e-5)&(k>=-1e-5)&(u+k<=1+1e-5)
 z=a[:,2]+u*v[:,2]+k*w[:,2];return float(z[ok].max()) if ok.any() else None
def audit(file,profile,hz=24):
 g=GLB(file);j=g.j;H=profile['height'];thr=profile['thresholds'];nodes=j['nodes'];skin=j['skins'][0];jointids=skin['joints'];names=[nodes[i]['name'] for i in jointids];head=names.index(profile['headBone']);index={n:i for i,n in enumerate(jointids)}
 parents={index[c]:index[i] for i in jointids for c in nodes[i].get('children',[]) if c in index}
 t0=np.array([nodes[i].get('translation',[0,0,0]) for i in jointids]);r0=np.array([nodes[i].get('rotation',[0,0,0,1]) for i in jointids]);s0=np.array([nodes[i].get('scale',[1,1,1]) for i in jointids]);ib=g.a(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);N=len(names)
 def fk(T,R,S):
  M=np.tile(np.eye(4),(len(T),N,1,1));M[:,:,:3,:3]=Rotation.from_quat(R.reshape(-1,4)).as_matrix().reshape(len(T),N,3,3)*S[:,:,None,:];M[:,:,:3,3]=T
  done=set()
  def calc(i):
   if i in done:return
   if i in parents:calc(parents[i]);M[:,i]=M[:,parents[i]]@M[:,i]
   done.add(i)
  for i in range(N):calc(i)
  return M
 G=fk(t0[None],r0[None],s0[None])[0];assert np.max(abs(G@ib-np.eye(4)))<1e-4,'Nonidentity bind; use supported model with authored rest pose'
 geos=[];static=[];muzzle=profile['muzzle'];paw=profile['pawMasks']
 for mi,mesh in enumerate(j['meshes']):
  p=mesh['primitives'][0];a=p['attributes'];P=g.a(a['POSITION']);F=g.a(p['indices']).reshape(-1,3).astype(int);J=g.a(a['JOINTS_0']).astype(int);W=g.a(a['WEIGHTS_0']);D=np.array([g.a(z['POSITION']) for z in p.get('targets',[])])
  x,y,z=P.T;m=(abs(x)<muzzle['xMax'])&(y>muzzle['yMin'])&(y<muzzle['yMax'])&(z>muzzle['zMin']);assert m.sum()>0,'Muzzle mask selects nothing'
  pawix=[np.flatnonzero((x*side>paw['xMin'])&(y<paw['yMax'])&((z>paw['frontZ']) if front else (z<paw['backZ']))) for side,front in itertools.product([-1,1],[False,True])]
  assert min(map(len,pawix))>5,'Paw profile needs adjustment'
  # UV seams are handled by comparing coincident edges in rest, not counting index splits as holes.
  E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),axis=1),axis=0);L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);good=L>.01*H;E=E[good];L=L[good]
  row={'lod':mesh.get('name',str(mi)),'vertices':len(P),'triangles':len(F),'muzzleVertices':int(m.sum()),'weightErrorMax':float(abs(W.sum(1)-1).max()),'muzzleHeadWeightMin':float((W*(J==head)).sum(1)[m].min()),'muzzleMorphMaxHeightRatio':float(np.linalg.norm(D[:,m,:],axis=-1).max()/H) if len(D) else 0}
  ny=profile['noseLevel'];nx=profile['noseTestX'];center=front_ray(P,F,0,ny);l=front_ray(P,F,-nx,ny);r=front_ray(P,F,nx,ny);stop=front_ray(P,F,0,profile['landmarks']['stop'][1])
  row.update(noseCenter=center,noseSideMax=max(l,r),noseConcavityHeightRatio=max(0,max(l,r)-center)/H,noseProjectionHeightRatio=(center-stop)/H)
  row['flags']=[k for k,v in [('muzzleWeight',row['muzzleHeadWeightMin']<thr['muzzleHeadWeightMin']),('muzzleMorph',row['muzzleMorphMaxHeightRatio']>thr['muzzleMorphMaxHeightRatio']),('noseConcavity',row['noseConcavityHeightRatio']>thr['noseConcavityMaxHeightRatio']),('noseProjection',row['noseProjectionHeightRatio']<thr['noseProjectionMinHeightRatio']),('unweighted',row['weightErrorMax']>1e-4)] if v]
  static.append(row);geos.append((mi,mesh,P,F,J,W,D,m,pawix,E,L))
 results=[]
 for anim in j['animations']:
  duration=max(float(g.a(s['input'])[-1,0]) for s in anim['samplers']);n=max(3,int(np.ceil(duration*hz))+1);ts=np.linspace(0,duration,n)
  T=np.tile(t0,(n,1,1));R=np.tile(r0,(n,1,1));S=np.tile(s0,(n,1,1));Mw={}
  for ch in anim['channels']:
   q=ch['target'];i=q['node'];p=q['path'];sam=anim['samplers'][ch['sampler']];x=g.a(sam['input']).ravel();v=g.a(sam['output']);tt=np.clip(ts,x[0],x[-1])
   if sam.get('interpolation','LINEAR')!='LINEAR':raise ValueError('Explicit support required for '+str(sam.get('interpolation')))
   if p=='weights':
    mi=nodes[i]['mesh'];v=v.reshape(len(x),-1);Mw[mi]=np.stack([np.interp(tt,x,v[:,k]) for k in range(v.shape[1])],1)
   elif i in index:
    i=index[i]
    if p=='rotation':R[:,i]=Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0]
    elif p in ('translation','scale'):
     z=np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1);(T if p=='translation' else S)[:,i]=z
  M=fk(T,R,S)@ib
  for mi,mesh,P,F,J,W,D,m,pawix,E,L in geos:
   low=1e6;stretch=0;comp=1e6;floor=1e6;overlap=0;worst=None;feet=[];mid=(P[E[:,0]]+P[E[:,1]])/2;xx,yy,zz=mid.T;regions={'frontLegs':(yy<.25*H)&(zz>.12),'hindLegs':(yy<.25*H)&(zz<-.14),'head':(yy>.54*H)&(zz>.40),'tail':(zz<-.75)&(yy>.20*H),'trunk':(yy>.25*H)&(yy<.54*H)&(abs(zz)<.72)};regional={k:{'p01':1e6,'p99':0,'compressionTime':None,'stretchTime':None} for k,v in regions.items() if v.sum()>=20}
   for q in range(0,n,16):
    r=min(q+16,n);h=np.broadcast_to(P,(r-q,*P.shape)).copy()
    if mi in Mw and len(D):h+=np.einsum('tm,mvc->tvc',Mw[mi][q:r],D)
    h=np.concatenate([h,np.ones((*h.shape[:2],1))],axis=-1);pos=np.zeros((r-q,len(P),3))
    for k in range(W.shape[1]):pos+=np.einsum('tvij,tvj->tvi',M[q:r,J[:,k],:3,:],h)*W[None,:,k,None]
    miny=pos[:,:,1].min(1);floor=min(floor,float(miny.min()));rat=np.linalg.norm(pos[:,E[:,0]]-pos[:,E[:,1]],axis=-1)/L
    hi=np.quantile(rat,.99,axis=1);lo=np.quantile(rat,.01,axis=1);sc=hi+np.maximum(0,1-lo)
    if worst is None or float(sc.max())>worst[0]:ii=int(sc.argmax());worst=(float(sc[ii]),float(ts[q+ii]))
    for key,rng in regional.items():
     local=rat[:,regions[key]];lq=np.quantile(local,.01,axis=1);hq=np.quantile(local,.99,axis=1);li=int(lq.argmin());hi_i=int(hq.argmax())
     if lq[li]<rng['p01']:rng['p01']=float(lq[li]);rng['compressionTime']=float(ts[q+li])
     if hq[hi_i]>rng['p99']:rng['p99']=float(hq[hi_i]);rng['stretchTime']=float(ts[q+hi_i])
    stretch=max(stretch,float(hi.max()));comp=min(comp,float(lo.min()));feet.extend(np.stack([pos[:,i].mean(1) for i in pawix],1).tolist())
    pawLo=np.stack([pos[:,i].min(1) for i in pawix],1);pawHi=np.stack([pos[:,i].max(1) for i in pawix],1)
    for k,l in itertools.combinations(range(4),2):overlap+=int((np.maximum(pawLo[:,k]-pawHi[:,l],pawLo[:,l]-pawHi[:,k]).max(1)<0).sum())
   f=np.array(feet);vel=np.diff(f,axis=0)*hz/H
   # Contact phasing is measured from positions. Because clips are in-place, this is NOT world-space foot slip.
   contact=(f[:,:,1]<f[:,:,1].min(0)+.025*H)
   row={'clip':anim['name'],'lod':mesh.get('name',str(mi)),'samples':n,'duration':duration,'floorHeightRatio':floor/H,'edgeStretchP99':stretch,'edgeCompressionP01':comp,'pawAabbOverlaps':overlap,'worstTime':worst[1],'regions':regional,'contactFractions':contact.mean(0).tolist(),'pawPhaseVelocity':np.sqrt(np.sum(vel**2,axis=-1)).mean(0).tolist()}
   row['regionalWarnings']=[k for k,v in regional.items() if v['p01']<.60 or v['p99']>1.55];row['flags']=[k for k,v in [('stretch',stretch>thr['poseEdgeStretchMaxP99']),('compression',comp<thr['poseEdgeCompressionMinP01']),('ground',floor/H<-thr['groundPenetrationMaxHeightRatio']),('pawOverlap',overlap>0)] if v];results.append(row)
 return {'schema':'last-city-anatomy-qa-v1','file':g.path.name,'sha256':g.sha256,'profile':profile,'bones':len(names),'sampleHz':hz,'rest':static,'clips':results,'manualReviewRequired':['skull silhouette front/side/three-quarter','muzzle & eyes compared with approved reference','body weight transfer, contacts and timing','game world foot slip at real travel speed','visual acceptance by owner'],'regionalReviewCount':sum(bool(c['regionalWarnings']) for c in results),'regionalReviewScreen':{'p01Below':.60,'p99Above':1.55,'note':'Regional warning requires manual visual check of joint volume.'},'technicalPass':all(not a['flags'] for a in static+results)}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('glb');p.add_argument('profile');p.add_argument('out');p.add_argument('--hz',type=int,default=24);a=p.parse_args();r=audit(a.glb,json.loads(Path(a.profile).read_text()),a.hz);from stance_audit import audit_stance
 r['stance']=audit_stance(a.glb,r['profile'])
 from joint_angles import angles
 r['jointAnatomy']=angles(a.glb,a.hz)
 limits=r['profile'].get('stanceScreenLimits',{'walk':[.12,.35],'trot':[.20,.55],'run':[.25,.70]})
 for row in r['stance']:
  rms,p95=limits[row['clip']];row['flags']=['stanceResidual'] if row['stanceResidualRmsHeightPerSecond']>rms or row['stanceResidualP95HeightPerSecond']>p95 else []
 r['technicalPass']=r['technicalPass'] and all(not x['flags'] for x in r['stance'])
 Path(a.out).write_text(json.dumps(r,indent=2));print('REST',json.dumps(r['rest'],indent=2));print('CLIPS_WITH_FLAGS',sum(bool(c['flags']) for c in r['clips']),'OF',len(r['clips']),'TECHNICAL_PASS',r['technicalPass'])
