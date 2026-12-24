"""Research-only storyboard and contact analysis of authored Volchok GLB. No model mutations."""
import json,sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
from PIL import Image,ImageDraw,ImageFont
from audit import GLB

def key_times(d,contact=None,t=None):
 if contact is None:return np.linspace(0,d,8)
 # Storyboard captures actual event beats; include centers of no-support windows first.
 chosen=[0.,float(d)];air=np.flatnonzero(contact.sum(1)==0)
 runs=np.split(air,np.where(np.diff(air)>1)[0]+1) if len(air) else []
 for a in sorted(runs,key=len,reverse=True)[:2]:
  k=a[len(a)//2];chosen.append(float((t[k]+t[k+1])/2))
 events=np.flatnonzero(np.any(contact[1:]!=contact[:-1],axis=1))+1
 for k in sorted(events,key=lambda k: (-int((contact[k]!=contact[k-1]).sum()),k)):
  x=float(t[k])
  if len(chosen)<6 and min(abs(x-y) for y in chosen)>d/10:chosen.append(x)
 for x in np.linspace(0,d,50):
  if len(chosen)>=8:break
  # Fill largest uncovered temporal gaps, not consecutive early frames.
  grid=np.linspace(0,d,50);x=float(max(grid,key=lambda q:min(abs(q-y) for y in chosen)));chosen.append(x)
 return np.array(sorted(chosen))

def fit_speeds(v,H):
 v=np.asarray(v);opt=float(-v.mean());med=float(-np.median(v))
 rms=lambda speed:float(np.sqrt(np.mean((v+speed)**2))/H)
 return dict(optimalSpeed=opt,medianSpeed=med,optimalRms=rms(opt),medianRms=rms(med),minus20Rms=rms(opt*.8),plus20Rms=rms(opt*1.2),stationaryRms=rms(0),samples=len(v))
def contact_summary(c):
 return dict(footFractions=c.mean(0).tolist(),suspensionFraction=float((c.sum(1)==0).mean()),supportCounts=np.bincount(c.sum(1),minlength=5).tolist())

def study(file,profile,out):
 g=GLB(file);j=g.j;H=profile['height'];N=38;nodes=j['nodes'];names=[n['name'] for n in nodes[:N]]
 assert j['skins'][0]['joints']==list(range(N))
 par={c:i for i,n in enumerate(nodes[:N]) for c in n.get('children',[]) if c<N}
 T0=np.array([n['translation'] for n in nodes[:N]]);R0=np.array([n['rotation'] for n in nodes[:N]])
 ib=g.a(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 def poses(a,t):
  n=len(t);T=np.tile(T0,(n,1,1));R=np.tile(R0,(n,1,1));morph={};S=np.ones((n,N,3))
  for ch in a['channels']:
   i=ch['target']['node'];p=ch['target']['path'];s=a['samplers'][ch['sampler']];x=g.a(s['input']).ravel();v=g.a(s['output']);tt=np.clip(t,x[0],x[-1])
   assert s.get('interpolation','LINEAR')=='LINEAR'
   if p=='rotation':R[:,i]=Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0]
   elif p in ('translation','scale'):(T if p=='translation' else S)[:,i]=np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1)
   elif p=='weights':
    v=v.reshape(len(x),-1);morph[nodes[i]['mesh']]=np.stack([np.interp(tt,x,v[:,k]) for k in range(v.shape[1])],1)
  M=np.tile(np.eye(4),(n,N,1,1));M[:,:,:3,:3]=Rotation.from_quat(R.reshape(-1,4)).as_matrix().reshape(n,N,3,3)*S[:,:,None,:];M[:,:,:3,3]=T
  for i,p in par.items():M[:,i]=M[:,p]@M[:,i]
  return M,morph
 def skin(M,P,J,W,D=None,weights=None):
  h=np.broadcast_to(P,(len(M),*P.shape)).copy()
  if weights is not None and D is not None and len(D): h+=np.einsum('tm,mvc->tvc',weights,D)
  X=np.concatenate([h,np.ones((*h.shape[:2],1))],axis=-1);res=np.zeros((len(M),len(P),3));M=M@ib
  for k in range(4):res+=np.einsum('tvij,tvj->tvi',M[:,J[:,k],:3,:],X)*W[None,:,k,None]
  return res
 # LOD1 actual skinned silhouette and pads (not artist-drawn or generated substitute).
 p=j['meshes'][1]['primitives'][0];at=p['attributes'];P=g.a(at['POSITION']);J=g.a(at['JOINTS_0']).astype(int);W=g.a(at['WEIGHTS_0']);F=g.a(p['indices']).reshape(-1,3).astype(int);D=np.array([g.a(z['POSITION']) for z in p.get('targets',[])])
 x,y,z=P.T;pm=profile['pawMasks'];masks=[(sign*x>pm['xMin'])&(y<.11)&((z>pm['frontZ']) if front else(z<pm['backZ'])) for sign,front in [(-1,True),(1,True),(-1,False),(1,False)]]
 assert min(m.sum() for m in masks)>5
 out=Path(out);out.mkdir(parents=True,exist_ok=True);items=[]
 palette=['#ffc373','#79d9e8','#e6a8ff','#97e09a'];font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
 for a in j['animations']:
  name=a['name'];duration=max(float(g.a(s['input'])[-1,0]) for s in a['samplers']);t=np.linspace(0,duration,max(3,int(np.ceil(duration*120))+1));M,morph=poses(a,t);pads=[];gaps=[]
  for mask in masks:
   q=skin(M,P[mask],J[mask],W[mask],D[:,mask],morph.get(1));pads.append(q.mean(1));gaps.append(q[:,:,1].min(1))
  gaps=np.stack(gaps,1);pads=np.stack(pads,1);dt=np.diff(t)[:,None]
  contact=(gaps[:-1]<.025*H)&(gaps[1:]<.025*H)&(abs(np.diff(gaps,axis=0)/dt)<.35*H)
  # Pick samples on same exact normalized time grid for front/side storyboard.
  kt=key_times(duration,contact,t);KM,km=poses(a,kt);pv=skin(KM,P,J,W,D,km.get(1));bones=KM[:,:,:3,3];idx=np.clip(np.searchsorted(t,kt,side='right')-1,0,len(contact)-1)
  frames=[];cw,ch=220,165;sheet=Image.new('RGB',(cw*4,ch*4),'#121d27')
  # consistent crop across clip, same scale for front and side; ground baseline stays fixed.
  maxspan=max(float(np.abs(pv[:,:,[0,2]]).max()),.8*H);maxy=max(float(pv[:,:,1].max()),H);scale=min((cw-16)/(2*maxspan),(ch-25)/maxy)
  for k in range(8):
   for view,axis in [('side',2),('front',0)]:
    start=(k%4*cw,(k//4*2+(view=='front'))*ch);im=Image.new('RGB',(cw,ch),'#202f3d');dr=ImageDraw.Draw(im)
    proj=lambda q:np.c_[cw/2+scale*q[:,axis],ch-21-scale*q[:,1]]
    pos=proj(pv[k]);bp=proj(bones[k]);dr.line((0,ch-21,cw,ch-21),fill='#89a2ae',width=1)
    for face in F:dr.polygon([tuple(v) for v in pos[face]],fill='#a7b8c4')
    for i,parent in par.items():
     n=names[i];color='#f4d58c' if '.' not in n else '#ffc373' if n.endswith('.L') else '#79d9e8'
     dr.line([tuple(bp[parent]),tuple(bp[i])],fill=color,width=2)
     if n.startswith(('Forearm','Metacarpus','Tibia','Metatarsus','ForeToe','HindToe','Humerus','Femur')):bx,by=bp[i];dr.ellipse((bx-2,by-2,bx+2,by+2),fill=color)
    for i,mask in enumerate(masks):
     px,py=proj(pv[k,mask].mean(0)[None])[0];dr.ellipse((px-3,py-3,px+3,py+3),fill=palette[i] if contact[idx[k],i] else '#334451',outline=palette[i])
    dr.text((5,3),f'{k+1:02}  {kt[k]:.3f}s  {view}',font=font,fill='white');sheet.paste(im,start)
   frames.append(dict(time=float(kt[k]),contact=contact[idx[k]].tolist(),padHeight=(gaps[idx[k]]/H).tolist()))
  sheet.save(out/(name+'.webp'),quality=88)
  row=dict(clip=name,duration=duration,frames=frames,contact=contact.astype(int).T.tolist(),sampleCount=len(t),height=H,**contact_summary(contact))
  if name in ('walk','trot','run') and contact.any():
   vel=np.diff(pads[:,:,2],axis=0)/dt;row['speedExperiment']=fit_speeds(vel[contact],H)
  items.append(row)
 result=dict(schema='last-city-motion-study-v1',sourceSha256=g.sha256,source=file,method='Actual LOD1 skin, four pad masks, 120Hz; geometric near-ground/delta heuristic, not force or engine travel. Eight automatically selected storyboard poses including support/flight events; not manually posed artist keys.',footLabels=['Передняя −X','Передняя +X','Задняя −X','Задняя +X'],clips=items)
 (out/'study.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
 print(f'{len(items)} clips, {sum(len(x["frames"]) for x in items)} key poses, {sum(x["sampleCount"] for x in items)} samples',flush=True)
 for c in items:
  if 'speedExperiment'in c:print(c['clip'],c['speedExperiment'],c['suspensionFraction'])
 return result
if __name__=='__main__':study(sys.argv[1],json.loads(Path(sys.argv[2]).read_text()),sys.argv[3])
