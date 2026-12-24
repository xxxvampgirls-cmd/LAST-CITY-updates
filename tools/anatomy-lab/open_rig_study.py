"""Generic actual CC0 Mesh2Motion skeleton + skinned pose study.
Geometric tip proximity is a proxy, not actual ground force. No cross-species retargeting."""
import json,hashlib,itertools,sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation,Slerp
from PIL import Image,ImageDraw,ImageFont
from audit import GLB
from motion_study import key_times
rig_cfg={
'fox':dict(feet=['front_leg_tip_l','front_leg_tip_r','back_leg_tip_l','back_leg_tip_r'],labels=['Передняя Л','Передняя П','Задняя Л','Задняя П'],chains=[['front_leg_shoulder_l','front_leg_upper_l','front_leg_lower_l','front_leg_ankle_l','front_leg_foot_l','front_leg_tip_l'],['back_leg_pelvis_l','back_leg_upper_l','back_leg_lower_l','back_leg_ankle_l','back_leg_foot_l','back_leg_toe_l','back_leg_tip_l']],kind='псовые / универсальный CC0 скелет'),
'horse':dict(feet=['front_leg_leaf_l','front_leg_leaf_r','back_leg_leaf_l','back_leg_leaf_r'],labels=['Передняя Л','Передняя П','Задняя Л','Задняя П'],chains=[['front_scapula_l','front_humerus_l','front_leg_upper_l','front_leg_lower_l','front_leg_ankle_l','front_leg_foot_l','front_leg_leaf_l'],['back_leg_pelvis_l','back_leg_upper_l','back_leg_lower_l','back_leg_ankle_l','back_leg_foot_l','back_leg_toe_l','back_leg_leaf_l']],kind='копытные / отдельный CC0 скелет'),
'bird':dict(feet=['Toes_tip_L','Toes_tip_R'],labels=['Левая','Правая'],chains=[['UpperLeg_L','LowerLeg_L','AnkleLeg_L','Foot_L','Toes_L','Toes_tip_L'],['wing_1_L','wing_2_L','wing_3_L','wing_4_L','wing_5_L','wing_tip_L']],kind='птицы / отдельный CC0 скелет')}
def study(file,kind,out,rest_only=False):
 g=GLB(file);j=g.j;nodes=j['nodes'];names=[n['name'] for n in nodes];ids={n:i for i,n in enumerate(names)};cfg=rig_cfg[kind];N=len(nodes);par={c:i for i,n in enumerate(nodes) for c in n.get('children',[])};jointids=j['skins'][0]['joints'];ib=g.a(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
 r0=np.array([n.get('rotation',[0,0,0,1]) for n in nodes]);t0=np.array([n.get('translation',[0,0,0]) for n in nodes]);s0=np.array([n.get('scale',[1,1,1]) for n in nodes]);assert not any('matrix'in n for n in nodes)
 def fk(T,R,S):
  M=np.tile(np.eye(4),(len(T),N,1,1));M[:,:,:3,:3]=Rotation.from_quat(R.reshape(-1,4)).as_matrix().reshape(len(T),N,3,3)*S[:,:,None,:];M[:,:,:3,3]=T;seen=set()
  def visit(i):
   if i in seen:return
   if i in par:visit(par[i]);M[:,i]=M[:,par[i]]@M[:,i]
   seen.add(i)
  for i in range(N):visit(i)
  return M
 M0=fk(t0[None],r0[None],s0[None])[0];geo=[]
 for m in j['meshes']:
  for p in m['primitives']:
   at=p['attributes'];P=g.a(at['POSITION']);J=g.a(at['JOINTS_0']).astype(int);W=g.a(at['WEIGHTS_0']);F=g.a(p['indices']).reshape(-1,3).astype(int);geo.append((P,J,W,F))
 H=float(max(p[:,1].max() for p,*_ in geo)-min(p[:,1].min() for p,*_ in geo));ground=float(min(p[:,1].min() for p,*_ in geo));rest=M0[:,:3,3];feet=[ids[n] for n in cfg['feet']];ref=rest[feet,1]
 # Assign near-ground vertices by nearest foot tip in the rest plane. Masks are geometrical, not physical pressure.
 padGeos=[[] for _ in feet];padCounts=[0 for _ in feet]
 for P,J,W,F in geo:
  distances=np.linalg.norm(P[:,None,[0,2]]-rest[feet][None,:,[0,2]],axis=-1);nearest=distances.argmin(1)
  for k in range(len(feet)):
   mask=(nearest==k)&(distances[:,k]<.14*H)&(P[:,1]<ground+.10*H)
   if mask.any():padCounts[k]+=int(mask.sum());padGeos[k].append((P[mask],J[mask],W[mask],np.empty((0,3),int)))
 actualPads=min(padCounts)>=5
 def skin(M,geo):
  P,J,W,F=geo;mat=M[:,jointids]@ib;X=np.c_[P,np.ones(len(P))];pos=np.zeros((len(M),len(P),3))
  for k in range(4):pos+=np.einsum('tvij,vj->tvi',mat[:,J[:,k],:3,:],X)*W[None,:,k,None]
  return pos
 errors=[float(np.max(abs(skin(M0[None],x)[0]-x[0]))) for x in geo];assert max(errors)<.005*H,(file,errors,H)
 def evaluate(a,t):
  T=np.tile(t0,(len(t),1,1));R=np.tile(r0,(len(t),1,1));S=np.tile(s0,(len(t),1,1))
  if a:
   for c in a['channels']:
    i=c['target']['node'];p=c['target']['path'];s=a['samplers'][c['sampler']];x=g.a(s['input']).ravel();v=g.a(s['output']);tt=np.clip(t,x[0],x[-1]);interp=s.get('interpolation','LINEAR');assert interp in ('LINEAR','STEP');step=v[np.clip(np.searchsorted(x,tt,side='right')-1,0,len(v)-1)]
    if p=='rotation':R[:,i]=step if interp=='STEP' else (Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0])
    elif p in ('translation','scale'):(T if p=='translation' else S)[:,i]=step if interp=='STEP' else np.stack([np.interp(tt,x,v[:,k]) for k in range(3)],1)
    else:raise ValueError(p)
  return fk(T,R,S)
 out=Path(out);out.mkdir(parents=True,exist_ok=True);rows=[];font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
 animations=j.get('animations',[]) if not rest_only else []
 if not animations:animations=[None]
 for ai,a in enumerate(animations):
  name=a['name'] if a else 'Rest';dur=max(float(g.a(s['input'])[-1,0]) for s in a['samplers']) if a else 1.;dur=max(dur,1/60);t=np.linspace(0,dur,max(3,int(np.ceil(dur*60))+1))
  M=evaluate(a,t);pos=M[:,:,:3,3];v=pos[:,feet,1];dt=np.diff(t)[:,None];tipct=(v[:-1]<ref+.025*H)&(v[1:]<ref+.025*H)&(abs(np.diff(v,axis=0)/dt)<.35*H)
  if actualPads:
   gap=np.stack([np.min(np.stack([skin(M,q)[:,:,1].min(1) for q in pp]),axis=0) for pp in padGeos],axis=1)
   ct=(gap[:-1]<ground+.025*H)&(gap[1:]<ground+.025*H)&(abs(np.diff(gap,axis=0)/dt)<.35*H)
  else:ct=tipct
  kt=key_times(dur,ct,t);KM=evaluate(a,kt);bp=KM[:,:,:3,3];vs=[skin(KM,x) for x in geo];idx=np.clip(np.searchsorted(t,kt,side='right')-1,0,len(ct)-1)
  cw,ch=220,165;sheet=Image.new('RGB',(cw*4,ch*4),'#121d27')
  maxspan=max(max(float(np.abs(x[:,:,[0,2]]).max()) for x in vs),.8*H);maxy=max(max(float(x[:,:,1].max()) for x in vs)-ground,H);scale=min((cw-16)/(2*maxspan),(ch-27)/maxy);palette=['#ffc373','#79d9e8','#e6a8ff','#97e09a'];frames=[]
  for k in range(8):
   for view,axis in [('side',2),('front',0)]:
    im=Image.new('RGB',(cw,ch),'#202f3d');dr=ImageDraw.Draw(im);proj=lambda q:np.c_[cw/2+scale*q[:,axis],ch-21-scale*(q[:,1]-ground)]
    dr.line((0,ch-21,cw,ch-21),fill='#89a2ae',width=1)
    for data,x in zip(geo,vs):
     xy=proj(x[k]);F=data[3]
     for face in F:dr.polygon([tuple(z) for z in xy[face]],fill='#a7b8c4')
    coords=proj(bp[k]);valid=set(jointids)
    for i,pa in par.items():
     if i in valid and pa in valid and names[pa].lower()!='root':
      color='#f4d58c' if not names[i].lower().endswith(('_l','_r')) else '#ffc373' if names[i].lower().endswith('_l') else '#79d9e8';dr.line([tuple(coords[pa]),tuple(coords[i])],fill=color,width=2)
    for i,f in enumerate(feet):
     x,y=coords[f];dr.ellipse((x-3,y-3,x+3,y+3),fill=palette[i] if ct[idx[k],i] else '#334451',outline=palette[i])
    dr.text((5,3),f'{k+1:02}  {kt[k]:.3f}s  {view}',font=font,fill='white');sheet.paste(im,(k%4*cw,(k//4*2+(view=='front'))*ch))
   frames.append(dict(time=float(kt[k]),contact=ct[idx[k]].tolist()))
  imageFile='pose-'+str(ai).zfill(2)+'.webp';sheet.save(out/imageFile,quality=86)
  rows.append(dict(clip=name,image=imageFile,duration=dur,frames=frames,sampleCount=len(t),contact=ct.astype(int).T.tolist(),footFractions=ct.mean(0).tolist(),suspensionFraction=float((ct.sum(1)==0).mean()),jointTipFractions=tipct.mean(0).tolist(),rootHeightRange=float(np.ptp(pos[:,ids['hips'],1]/H))))
 chains=[dict(names=chain,lengths=[float(np.linalg.norm(rest[ids[b]]-rest[ids[a]])/H) for a,b in zip(chain,chain[1:])]) for chain in cfg['chains']]
 profile=dict(kind=cfg['kind'],nodes=len(jointids),sourceSha256=g.sha256,meshHeight=H,bindResidual=max(errors)/H,padMaskCounts=padCounts,chains=chains,restJoints=[dict(name=names[i],xyz=(rest[i]/H).tolist(),parent=names[par[i]] if i in par else None) for i in jointids])
 report=dict(schema='last-city-motion-study-v1',sourceSha256=g.sha256,source=str(file),method='CC0 original animations; 60Hz. Contact proxy: skinned near-ground vertex masks when available, otherwise skeletal tip near own rest level and low vertical speed; not physical pressure. Source poses actual evaluated mesh; not accepted for game.',footLabels=cfg['labels'],contactMethod='skinned-pad-proxy' if actualPads else 'skeletal-tip-proxy',rigProfile=profile,clips=rows)
 (out/'study.json').write_text(json.dumps(report,ensure_ascii=False,separators=(',',':')));print(Path(file).name, len(rows),'motions',sum(x['sampleCount'] for x in rows),'samples',profile['nodes'],'joints',flush=True)
 return profile
if __name__=='__main__':
 for k in ('fox','horse','bird'):study('open-rig-library/'+k+'-reference.glb',k,'open-rig-library/'+k+'-study')
