"""Assemble the behavior studies and author pose-matched transition clips.
All geometry and skeletal data originate from the unmodified Volchok v4."""
from behavior_transfer import *
def append_clip(g,src,a):
 b=copy.deepcopy(a)
 for s in b['samplers']:
  for key in ['input','output']:
   v=src.a(s[key]);k=src.j['accessors'][s[key]]['type'];s[key]=g.add(v,k,key=='input')
 g.j['animations'].append(b)
def sample_face(rig,a,t):
 out={}
 for c in a['channels']:
  if c['target']['path']!='weights':continue
  sm=a['samplers'][c['sampler']];x=rig.g.a(sm['input']).ravel();v=rig.g.a(sm['output']).reshape(len(x),-1)
  out[c['target']['node']]=np.array([np.interp(t,x,v[:,i]) for i in range(v.shape[1])])
 return out
def transition(g,trg,fromR,fromName,fromEnd,toR,toName,toEnd):
 a,ta,AT,AR,_,_=fromR.sample(fromName,2);b,tb,BT,BR,_,_=toR.sample(toName,2);i=-1 if fromEnd else 0;j=-1 if toEnd else 0
 name=f'{fromName}_to_{toName}';ts=np.linspace(0,.42,27);w=smooth(ts/ts[-1]);T=AT[i]+(BT[j]-AT[i])*w[:,None,None]
 D=(Rotation.from_quat(AR[i]).inv()*Rotation.from_quat(BR[j])).as_rotvec();Q=np.stack([(Rotation.from_quat(AR[i])*Rotation.from_rotvec(z*D)).as_quat() for z in w])
 floor=clearance(trg,T,Q,get_geo(trg));need=np.maximum(0,.001-floor);need[[0,-1]]=0.;lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.7,mode='nearest'));lift[[0,-1]]=0;T[:,0,1]+=lift
 # All endpoints are bitwise original within float32 tolerances -- including face.
 clip={'name':name,'channels':[],'samplers':[],'extras':{'lcTransition':{'start':fromName,'atEndOfStart':bool(fromEnd),'end':toName,'atEndOfEnd':bool(toEnd),'curve':'smoothstep','duration':.42,'researchOnly':True}}}
 for k in range(38):write_channel(g,clip,k,'rotation',ts,sign_continuity(Q[:,k]))
 write_channel(g,clip,0,'translation',ts,T[:,0])
 X=sample_face(fromR,a,ta[i]);Y=sample_face(toR,b,tb[j])
 for k in set(X)|set(Y):
  x=X.get(k,np.zeros_like(Y[k] if k in Y else X[k]));y=Y.get(k,np.zeros_like(x));V=x+(y-x)*w[:,None];clip['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(V.ravel(),'SCALAR'),interpolation='LINEAR'));clip['channels'].append(dict(sampler=len(clip['samplers'])-1,target={'node':k,'path':'weights'}))
 g.j['animations'].append(clip)
 return {'clip':name,'duration':.42,'rootLiftMax':float(lift.max()),'source':fromName,'target':toName,'sourceTime':float(ta[i]),'targetTime':float(tb[j])}
if __name__=='__main__':
 base=Rig('Volchok-Anatomy-v4-Review.glb');old=Rig('Volchok-Behavior-Lab.glb');new=Rig('Volchok-Behavior-Refinement.glb')
 g=GLB('Volchok-Behavior-Lab.glb')
 for a in new.j['animations']:append_clip(g,new.g,a)
 meta=[]
 for rg,clip in [(old,'play_bow_cc0'),(new,'sneak_cc0_safe')]:
  meta.append(transition(g,base,base,'idle',False,rg,clip,False))
  meta.append(transition(g,base,rg,clip,True,base,'idle',False))
 g.save('Volchok-Behavior-Final-Uncompacted.glb');Path('behavior-transition-metrics.json').write_text(json.dumps(meta,indent=2))
 # Separately audit only changed transitions. All originals retained in final.
 g.j['animations']=[a for a in g.j['animations'] if '_to_' in a['name']];g.save('Volchok-Behavior-Transitions-Only.glb')
