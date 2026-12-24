"""Pose-compatible links between the canine research clips, no game changes."""
from behavior_transitions import sample_face
from behavior_transfer import clearance,get_geo
from donor_motion import *
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
def transition(g,base,source,from_name,to,to_name,length):
 a,ta,AT,AR,_,_=source.sample(from_name,2);b,tb,BT,BR,_,_=to.sample(to_name,2);i=-1;j=0
 name=f'{from_name}_to_{to_name}';ts=np.linspace(0,length,int(np.ceil(length*120))+1);w=smooth(ts/ts[-1]);T=AT[i]+(BT[j]-AT[i])*w[:,None,None]
 d=(Rotation.from_quat(AR[i]).inv()*Rotation.from_quat(BR[j])).as_rotvec();Q=np.stack([(Rotation.from_quat(AR[i])*Rotation.from_rotvec(z*d)).as_quat() for z in w])
 floor=clearance(base,T,Q,get_geo(base));need=np.maximum(0,.001-floor);need[[0,-1]]=0;lift=np.maximum(need,gaussian_filter1d(maximum_filter1d(need,3,mode='nearest'),.7,mode='nearest'));lift[[0,-1]]=0;T[:,0,1]+=lift
 clip={'name':name,'channels':[],'samplers':[],'extras':{'lcTransition':{'start':from_name,'atEndOfStart':True,'end':to_name,'atEndOfEnd':False,'curve':'smoothstep','duration':length,'researchOnly':True}}}
 for k in range(38):write_channel(g,clip,k,'rotation',ts,sign_continuity(Q[:,k]))
 write_channel(g,clip,0,'translation',ts,T[:,0]);X=sample_face(source,a,ta[i]);Y=sample_face(to,b,tb[j])
 for k in set(X)|set(Y):
  x=X.get(k,np.zeros_like(Y[k] if k in Y else X[k]));y=Y.get(k,np.zeros_like(x));V=x+(y-x)*w[:,None];clip['samplers'].append(dict(input=g.add(ts,'SCALAR',True),output=g.add(V.ravel(),'SCALAR'),interpolation='LINEAR'));clip['channels'].append(dict(sampler=len(clip['samplers'])-1,target={'node':k,'path':'weights'}))
 g.j['animations'].append(clip);return {'clip':name,'duration':length,'rootLiftMax':float(lift.max()),'sourceTime':float(ta[-1]),'targetTime':float(tb[0])}
if __name__=='__main__':
 base=Rig('Volchok-Anatomy-v4-Review.glb');r=Rig('Volchok-Husky-Final-Lab.glb');g=GLB('Volchok-Husky-Final-Lab.glb')
 rows=[transition(g,base,r,s,base if e=='idle' else r,e,d) for s,e,d in [('run_husky_adaptive','jump_husky_adaptive',.16),('jump_husky_adaptive','run_husky_adaptive',.16),('run_husky_adaptive','land_husky_adaptive',.16),('land_husky_adaptive','idle',.30)]]
 g.save('Volchok-Husky-Motion-Transitions-Uncompacted.glb');Path('husky-transition-metrics.json').write_text(json.dumps(rows,indent=2));g.j['animations']=[a for a in g.j['animations'] if '_to_'in a['name']];g.save('Volchok-Husky-Lab-Transitions-Only.glb')
