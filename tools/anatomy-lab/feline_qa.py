from species_study import *
p=Path('open-rig-library/templates/cat-feline-fit.glb');r=Rig(str(p));base=Rig('open-rig-library/templates/cat.glb');gs=geometries(r);rest=[skin(r.rest[None],g)[0] for g in gs];height=max(v[:,1].max() for v in rest)-min(v[:,1].min() for v in rest);ground=min(v[:,1].min() for v in rest)
feet=['front_leg_tip_l','front_leg_tip_r','back_leg_tip_l','back_leg_tip_r'];pos=np.array([r.pos(r.rest,n) for n in feet]);allmasks=[]
for g,v in zip(gs,rest):
 E=np.unique(np.sort(np.concatenate([g['F'][:,[0,1]],g['F'][:,[1,2]],g['F'][:,[2,0]]]),axis=1),axis=0);L=np.linalg.norm(v[E[:,0]]-v[E[:,1]],axis=-1);keep=L>.01*height;dd=np.linalg.norm(v[:,None,[0,2]]-pos[None,:,[0,2]],axis=-1);near=dd.argmin(1);masks=[(near==k)&(dd[:,k]<.18*height)&(v[:,1]<ground+.12*height) for k in range(4)]
 allmasks.append((E[keep],L[keep],masks));assert min(m.sum() for m in masks)>=5
rows=[]
for a in r.j['animations']:
 d=max(float(r.g.a(x['input'])[-1,0]) for x in a['samplers']);n=max(3,int(np.ceil(d*120))+1);_,t,T,R,S,M=r.sample(a['name'],n);lo=9.;hi=0.;floor=9.;overlap=0
 for g,(E,L,mm) in zip(gs,allmasks):
  for q in range(0,n,12):
   P=skin(M[q:q+12],g);rat=np.linalg.norm(P[:,E[:,0]]-P[:,E[:,1]],axis=-1)/L;lo=min(lo,float(np.quantile(rat,.01,axis=1).min()));hi=max(hi,float(np.quantile(rat,.99,axis=1).max()));floor=min(floor,float(P[:,:,1].min()-ground)/height)
   Plo=np.stack([P[:,m].min(1) for m in mm],1);Phi=np.stack([P[:,m].max(1) for m in mm],1)
   for i,j in itertools.combinations(range(4),2):overlap+=int((np.maximum(Plo[:,i]-Phi[:,j],Plo[:,j]-Phi[:,i]).max(1)<0).sum())
 flags=[key for key,bad in [('compression',lo<.65),('stretch',hi>1.5),('ground',floor<-.005),('pawOverlap',overlap>0)] if bad]
 row=dict(clip=a['name'],samples=n,edgeCompressionP01=lo,edgeStretchP99=hi,floorHeightRatio=floor,pawAabbOverlap=overlap,flags=flags);rows.append(row);print(row,flush=True)
Path('open-rig-library/templates/cat-feline-fit-study/audit.json').write_text(json.dumps(dict(sourceSha256=r.g.sha256,profile='temporary feline template engineering screen, not Volchok profile or medical anatomy',meshHeight=float(height),clips=rows,technicalPass=all(not x['flags'] for x in rows)),indent=2))
p=Path('open-rig-library/templates/cat-feline-fit-study/study.json')
if p.exists():
 s=json.loads(p.read_text())
 for row in s['clips']:row['anatomyScreen']=next(c for c in rows if row['clip']==c['clip'])
 p.write_text(json.dumps(s,ensure_ascii=False,separators=(',',':')))
