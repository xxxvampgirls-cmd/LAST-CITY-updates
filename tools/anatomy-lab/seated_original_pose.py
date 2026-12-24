"""Authored canine sit with paws moved *forward* from the hip as in actual
quadruped sitting, rather than forcing a deep fold over rear paws under rump.
Research only. The original model, skin, face, topology and weights remain."""
from donor_motion import *
from foreleg_constraint import fit,floor_skin
from hindleg_constraint import hindfit
from behavior_transfer import world_set
from husky_adaptive import setup,morphs
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
r=Rig('Volchok-Anatomy-v4-Review.glb');g=GLB('Volchok-Anatomy-v4-Review.glb');g.j['animations']=[];p=json.loads(Path('anatomy_profile_volchok.json').read_text());ids,ib,geo=setup(r,p);idle,it,IT,IR,IS,IM=r.sample('idle',2);meta=[]
def write_face(b,ts):
 for c in idle['channels']:
  if c['target']['path']!='weights':continue
  sm=idle['samplers'][c['sampler']];x=r.g.a(sm['input']).ravel();v=r.g.a(sm['output']).reshape(len(x),-1);tt=np.mod(ts,x[-1]);vv=np.stack([np.interp(tt,x,v[:,k]) for k in range(v.shape[1])],1);vv[:,4]=0.;vv[:,7]=0.;b['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(vv.ravel(),'SCALAR'),interpolation='LINEAR'));b['channels'].append(dict(sampler=len(b['samplers'])-1,target=c['target']))
for ypos,theta,name in [(.52,40,'sit_anatomical_forward_paws'),(.44,48,'sit_anatomical_deep')]:
 ts=np.linspace(0,2.8,337);env=smooth(ts/.65)*smooth((ts[-1]-ts)/.65);T=np.tile(IT[0],(len(ts),1,1));R=np.tile(IR[0],(len(ts),1,1));S=np.tile(IS[0],(len(ts),1,1));errs=[];rest=r.rest
 for i,alpha in enumerate(env):
  if alpha<1e-7:continue
  t,q=T[i],R[i];t[0,1]=IT[0,0,1]+alpha*(ypos-IT[0,0,1]);t[0,2]=IT[0,0,2]-.06*alpha
  for n,angle in [('Pelvis',-theta),('Lumbar',-theta),('Thorax',-theta*.88),('Chest',-theta*.65),('NeckBase',-theta*.18),('NeckUpper',-theta*.08),('Head',0.)]:
   j=r.names[n];base=IM[0,j,:3,:3];W=Rotation.from_euler('x',angle*alpha,degrees=True).as_matrix()@base;world_set(r,t,q,n,W)
  for k in range(1,7):
   n='Tail'+str(k);j=r.names[n];W=Rotation.from_euler('x',alpha*(12.+k*2.),degrees=True).as_matrix()@IM[0,j,:3,:3];world_set(r,t,q,n,W)
  for s in ['L','R']:
   side=1 if s=='L' else -1
   M=r.fk(t,q);goal1=IM[0,r.names['ForeToe.'+s],:3,3];goal1=goal1+(np.array([side*.39,.14,.43])-goal1)*alpha
   _,err,_=fit(r,t,q,M,q.copy(),s,None,goal1-M[r.names['ForeToe.'+s],:3,3],elbowMax=73,wristMax=30);errs.append(err)
   M=r.fk(t,q);goal2=IM[0,r.names['HindToe.'+s],:3,3];goal2=goal2+(np.array([side*.52,.13,-.16])-goal2)*alpha
   _,err=hindfit(r,t,q,M,s,None,goal2-M[r.names['HindToe.'+s],:3,3],stifleMax=132,hockMax=98);errs.append(err)
 b={'name':name,'samplers':[],'channels':[],'extras':{'lcExperiment':{'method':'authored upright seated body and forward/outward rear paws with anatomically signed IK','researchOnly':True}}};write_face(b,ts)
 # Morph weights on new g buffers read directly from the copied writer object.
 Mw={}
 for c in b['channels']:
  sm=b['samplers'][c['sampler']];Mw[r.nodes[c['target']['node']]['mesh']]=g.a(sm['output']).reshape(len(ts),-1)
 floor=floor_skin(r,T,R,S,Mw,ids,ib,geo);need=np.maximum(0,.003-floor);lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.9,mode='nearest'));T[:,0,1]+=lift
 for i in range(38):write_channel(g,b,i,'rotation',ts,sign_continuity(R[:,i]))
 write_channel(g,b,0,'translation',ts,T[:,0]);g.j['animations'].append(b);row=dict(clip=name,rootLiftMax=float(lift.max()),minPelvisY=float(T[:,0,1].min()),toeRmsHeight=float(np.sqrt(np.mean(np.square(errs)))/p['height']));meta.append(row);print(row,flush=True)
g.save('Volchok-Seated-Original-Uncompacted.glb');Path('seated-original-metrics.json').write_text(json.dumps(meta,indent=2))
