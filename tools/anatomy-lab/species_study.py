"""Read-only original CC0 species study. Handles node transforms, multiple
primitives, skinned mesh, rigid attachments, and separate LODs. Contact = proxy."""
import json,itertools,hashlib,sys
from pathlib import Path
from scipy.spatial.transform import Rotation,Slerp
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from donor_motion import Rig
from motion_study import key_times
CFG={
 'cat-feline-fit':dict(label='Кошка Mesh2Motion / Vuena transfer',feet=['front_leg_tip_l','front_leg_tip_r','back_leg_tip_l','back_leg_tip_r'],chains=[['front_leg_shoulder_l','front_leg_upper_l','front_leg_lower_l','front_leg_ankle_l','front_leg_foot_l','front_leg_tip_l'],['back_leg_pelvis_l','back_leg_upper_l','back_leg_lower_l','back_leg_ankle_l','back_leg_foot_l','back_leg_toe_l','back_leg_tip_l']],hips='hips',spine='spine_3',head='head',kind='feline fit'),
 'cat-vuena':dict(label='Кошка / Vuena CC0',feet=['FrontLowerLeg_L','FrontLowerLeg_R','BackLowerLeg_L','BackLowerLeg_R'],chains=[['FrontUpperLeg_L','FrontLowerLeg_L'],['BackUpperLeg_L','BackLowerLeg_L']],hips='Hips',spine='Spine',head='Head',kind='feline'),
 'husky':dict(label='Хаски / Quaternius CC0',feet=['FF.L_end','FF.R_end','FFB.L_end','FFB.R_end'],chains=[['FrontShoulder.L','FrontUpperLeg.L','FrontLowerLeg.L','FrontLowerLeg.L_end'],['BackShoulder.L','BackLeg.L','BackUpperLeg.L','BackLowerLeg.L','BackLowerLeg.L_end']],hips='Back',spine='Torso3',head='Head',kind='canid'),
 'alpaca':dict(label='Альпака / Quaternius CC0',feet=['FF.L_end','FF.R_end','FFB.L_end','FFB.R_end'],chains=[['FrontShoulder.L','FrontUpperLeg.L','FrontLowerLeg.L','FrontLowerLeg.L_end'],['BackShoulder.L','BackLeg.L','BackUpperLeg.L','BackLowerLeg.L','BackLowerLeg.L_end']],hips='Back',spine='Torso3',head='Head',kind='camelid'),
 'stag':dict(label='Олень / Quaternius CC0',feet=['FF.L_end','FF.R_end','FFB.L_end','FFB.R_end'],chains=[['FrontShoulder.L','FrontUpperLeg.L','FrontLowerLeg.L','FrontLowerLeg.L_end'],['BackShoulder.L','BackLeg.L','BackUpperLeg.L','BackLowerLeg.L','BackLowerLeg.L_end']],hips='Back',spine='Torso3',head='Head',kind='cervid')
}
def geometries(r):
 rows=[]
 for i,node in enumerate(r.nodes):
  if 'mesh' not in node:continue
  for p in r.j['meshes'][node['mesh']]['primitives']:
   a=p['attributes'];P=r.g.a(a['POSITION']);F=r.g.a(p['indices']).reshape(-1,3).astype(int);X=np.c_[P,np.ones(len(P))]
   J=W=ids=ib=None
   if 'skin' in node:
    s=r.j['skins'][node['skin']];ids=s['joints'];ib=r.g.a(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);J=r.g.a(a['JOINTS_0']).astype(int);W=r.g.a(a['WEIGHTS_0'])
   rows.append(dict(node=i,name=node['name'],X=X,F=F,J=J,W=W,ids=ids,ib=ib))
 return rows
def skin(M,g,mask=None):
 X=g['X'] if mask is None else g['X'][mask]
 if g['J'] is None:return np.einsum('tij,vj->tvi',M[:,g['node'],:3,:],X)
 J=g['J'] if mask is None else g['J'][mask];W=g['W'] if mask is None else g['W'][mask];mat=M[:,g['ids']]@g['ib']
 return sum(np.einsum('tvij,vj->tvi',mat[:,J[:,k],:3,:],X)*W[None,:,k,None] for k in range(W.shape[1]))
def study(file,out):
 r=Rig(str(file));c=CFG[file.stem];full=geometries(r);rows=[g for g in full if 'LOD1'not in g['name']]
 rest=[skin(r.rest[None],g)[0] for g in rows];low=min(v[:,1].min() for v in rest);height=max(v[:,1].max() for v in rest)-low;feet=[r.names[n] for n in c['feet']];pos=r.rest[feet,:3,3];counts=np.zeros(4,int);masks=[[] for _ in feet]
 for g,v in zip(rows,rest):
  if g['J'] is None:continue
  dd=np.linalg.norm(v[:,None,[0,2]]-pos[None,:,[0,2]],axis=-1);nearest=dd.argmin(1)
  for k in range(4):
   mask=(nearest==k)&(dd[:,k]<.20*height)&(v[:,1]<low+.14*height)
   if mask.any():masks[k].append((g,mask));counts[k]+=mask.sum()
 actual=min(counts)>=3;assert actual,(file,counts)
 # glTF source node pose can differ from inverse bind matrices; report observed residual,
 # don't "repair" the source or misclassify rest as actual inverse bind pose.
 residual=[]
 for g,v in zip(rows,rest):residual.append(float(np.max(np.linalg.norm(v-np.einsum('ij,vj->vi',r.rest[g['node'],:3,:],g['X']),axis=1))/height))
 out.mkdir(parents=True,exist_ok=True);studies=[];font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13);pal=['#ffc373','#79d9e8','#e6a8ff','#97e09a'];jointset=set(r.j['skins'][0]['joints'])
 # include only actual deformation hierarchy in overlay: hide exported poles/IK helpers
 valid={i for i in jointset if not any(x in r.nodes[i]['name'].lower() for x in ('pole','ik','ffb','ff.','jaw','lid'))}
 for ai,a in enumerate(r.j['animations']):
  name=a['name'];d=max(float(r.g.a(sm['input'])[-1,0]) for sm in a['samplers']);n=max(3,int(np.ceil(d*60))+1);_,t,T,R,S,M=r.sample(name,n);gaps=np.stack([np.min(np.stack([skin(M,g,mm)[:,:,1].min(1) for g,mm in data]),0) for data in masks],1)
  contact=(gaps[:-1]<low+.025*height)&(gaps[1:]<low+.025*height)&(abs(np.diff(gaps,axis=0)/np.diff(t)[:,None])<.35*height)
  kt=key_times(d,contact,t);idx=[int(np.argmin(abs(t-q))) for q in kt];KM=M[idx];verts=[skin(KM,g) for g in rows];cw,ch=220,165;sheet=Image.new('RGB',(cw*4,ch*4),'#121d27');maxspan=max(max(float(np.abs(v[:,:,[0,2]]).max()) for v in verts),.8*height);maxy=max(max(float(v[:,:,1].max()) for v in verts)-low,height);scale=min((cw-16)/(2*maxspan),(ch-29)/maxy);frames=[]
  for k,i in enumerate(idx):
   cf=contact[min(i,len(contact)-1)]
   for view,axis in [('side',2),('front',0)]:
    im=Image.new('RGB',(cw,ch),'#202f3d');draw=ImageDraw.Draw(im);proj=lambda q:np.c_[cw/2+scale*q[:,axis],ch-21-scale*(q[:,1]-low)]
    draw.line((0,ch-21,cw,ch-21),fill='#89a2ae',width=1)
    for g,v in zip(rows,verts):
     xy=proj(v[k])
     for face in g['F']:draw.polygon([tuple(p) for p in xy[face]],fill='#a7b8c4')
    bp=proj(KM[k,:,:3,3])
    for j,p in r.par.items():
     if j in valid and p in valid:
      namej=r.nodes[j]['name'];color='#ffc373' if namej.endswith(('.L','_L')) else '#79d9e8' if namej.endswith(('.R','_R')) else '#f4d58c';draw.line([tuple(bp[p]),tuple(bp[j])],fill=color,width=2)
    for fi,data in enumerate(masks):
     points=np.concatenate([skin(KM[k:k+1],g,mm)[0] for g,mm in data]);x,y=proj(points.mean(0)[None])[0];draw.ellipse((x-3,y-3,x+3,y+3),fill=pal[fi] if cf[fi] else '#334451',outline=pal[fi])
    draw.text((5,3),f'{k+1:02}  {t[i]:.3f}s  {view}',font=font,fill='white');sheet.paste(im,(k%4*cw,(k//4*2+(view=='front'))*ch))
   frames.append(dict(time=float(t[i]),contact=cf.tolist(),padHeight=(gaps[i]/height).tolist()))
  fn='pose-'+str(ai).zfill(2)+'.webp';sheet.save(out/fn,quality=86)
  bone=r.names[c['hips']];sp=r.names[c['spine']];hd=r.names[c['head']]
  # Real skinned floor and relative limb movement across all primitives. Cat separately includes LOD1.
  floor=float(np.min(gaps));head=M[:,hd,:3,3];body=M[:,bone,:3,3];spine=M[:,sp,:3,3]
  row=dict(clip=a['name'],image=fn,duration=d,frames=frames,sampleCount=n,contact=contact.astype(int).T.tolist(),footFractions=contact.mean(0).tolist(),suspensionFraction=float((contact.sum(1)==0).mean()),rootHeightRange=float(np.ptp(body[:,1])/height),padMinimumHeightRatio=float((floor-low)/height),spineLengthRangeRatio=float(np.ptp(np.linalg.norm(spine-body,axis=1))/height),headHeightRangeRatio=float(np.ptp(head[:,1])/height))
  # Distinct anatomical signature; no speed claim. Relative fore/hind horizontal pad sweep (geometry contact masks).
  padCenters=np.stack([np.concatenate([skin(M,g,mm) for g,mm in data],axis=1).mean(1) for data in masks],1);row['padForeAftSweepsHeight']=np.ptp(padCenters[:,:,2],axis=0).tolist();row['padLiftRangesHeight']=np.ptp(padCenters[:,:,1],axis=0).tolist()
  row['padForeAftSweepsHeight']=[x/height for x in row['padForeAftSweepsHeight']];row['padLiftRangesHeight']=[x/height for x in row['padLiftRangesHeight']]
  studies.append(row)
 chain=[dict(names=a,lengths=[float(np.linalg.norm(r.direction(r.rest,b,z))/height) for b,z in zip(a,a[1:])]) for a in c['chains']]
 profile=dict(kind=c['kind'],sourceSha256=r.g.sha256,meshHeight=float(height),sourceNodeRestVsMeshTransformResidualHeight=max(residual),padMaskCounts=counts.tolist(),nodes=len(jointset),restJoints=[dict(name=r.nodes[i]['name'],xyz=(r.rest[i,:3,3]/height).tolist(),parent=r.nodes[r.par[i]]['name'] if i in r.par else None) for i in r.j['skins'][0]['joints']],chains=chain,geometryNodes=sorted(set(g['name'] for g in rows)),availableLods=sorted(set(g['name'] for g in full)))
 report=dict(schema='last-city-motion-study-v1',sourceSha256=r.g.sha256,source=str(file),method='Actual CC0 source skin and rigid attachments, full glTF node transforms, 60 Hz. Masked near-floor contact is a geometric proxy, not ground force. No game certification.',footLabels=['Передняя Л','Передняя П','Задняя Л','Задняя П'],contactMethod='skinned-pad-proxy',rigProfile=profile,clips=studies)
 (out/'study.json').write_text(json.dumps(report,ensure_ascii=False,separators=(',',':')));print(file.name,'joints',len(jointset),'clips',len(studies),'samples',sum(x['sampleCount'] for x in studies),'mask',counts,'rest residual',max(residual),flush=True)
if __name__=='__main__':
 base=Path('open-rig-library/extended')
 if len(sys.argv)>1:
  p=Path(sys.argv[1]);study(p,p.parent/(p.stem+'-study'))
 else:
  for p in base.glob('*.glb'):study(p,base/(p.stem+'-study'))
