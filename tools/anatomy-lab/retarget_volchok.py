"""Retarget verified CC0-derived motion through fitted Volchok limb lengths.
No deform bone translations except root; species-specific stride and tail dynamics."""
import numpy as np,json,struct,sys
from pathlib import Path
from scipy.spatial.transform import Rotation,Slerp
class GLB:
 def __init__(self,p):
  b=Path(p).read_bytes();n=struct.unpack_from('<I',b,12)[0];self.j=json.loads(b[20:20+n]);self.raw=bytearray(b[28+n:])
 def a(self,i):
  a=self.j['accessors'][i];dtype=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
  if 'bufferView' not in a:x=np.zeros((a['count'],n),dtype=dtype)
  else:
   v=self.j['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);x=np.ndarray((a['count'],n),dtype=dtype,buffer=self.raw,offset=off,strides=(v.get('byteStride',dtype.itemsize*n),dtype.itemsize)).copy()
  if a.get('sparse'):
   s=a['sparse'];iv=s['indices'];vv=s['values'];idt=np.dtype({5121:'u1',5123:'<u2',5125:'<u4'}[iv['componentType']]);io=self.j['bufferViews'][iv['bufferView']].get('byteOffset',0)+iv.get('byteOffset',0);vo=self.j['bufferViews'][vv['bufferView']].get('byteOffset',0)+vv.get('byteOffset',0)
   ix=np.frombuffer(self.raw,dtype=idt,count=s['count'],offset=io);val=np.frombuffer(self.raw,dtype=dtype,count=s['count']*n,offset=vo).reshape(-1,n);x[ix]=val
  return x
 def add(self,x,kind,bounds=False):
  x=np.ascontiguousarray(x,dtype='<f4');self.raw.extend(b'\0'*(-len(self.raw)%4));o=len(self.raw);self.raw.extend(x.tobytes());vi=len(self.j['bufferViews']);self.j['bufferViews'].append({'buffer':0,'byteOffset':o,'byteLength':x.nbytes});a={'bufferView':vi,'componentType':5126,'count':len(x),'type':kind}
  if bounds:a.update(min=[float(x.min())],max=[float(x.max())])
  i=len(self.j['accessors']);self.j['accessors'].append(a);return i
 def save(self,p):
  self.j['buffers'][0]['byteLength']=len(self.raw);js=json.dumps(self.j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);b=bytes(self.raw)+b'\0'*(-len(self.raw)%4);Path(p).write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(js)+8+len(b))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(b),0x004e4942)+b)
g=GLB('Volchok-anatomical-bind.glb');j=g.j;src=GLB('../../oreshek-1790/arena/classic/companions/buran.glb');s=src.j
N=[n['name'] for n in j['nodes'] if 'mesh' not in n];ids={n:i for i,n in enumerate(N)};assert N==[n['name'] for n in s['nodes'][:len(N)]]
par={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[]) if c<len(N)}
def rest(d):return np.array([n.get('translation',[0,0,0]) for n in d['nodes'][:len(N)]]),np.array([n.get('rotation',[0,0,0,1]) for n in d['nodes'][:len(N)]])
T0,R0=rest(j);ST0,SR0=rest(s)
def fk(T,R):
 M=np.tile(np.eye(4),(len(N),1,1));M[:,:3,:3]=Rotation.from_quat(R).as_matrix();M[:,:3,3]=T
 for i,p in par.items():M[i]=M[p]@M[i]
 return M
G=fk(T0,R0);SG=fk(ST0,SR0);ib=g.a(j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
assert np.max(abs(G@ib-np.eye(4)))<1e-5
def norm(v):return v/max(np.linalg.norm(v),1e-12)
def rb(a,b):
 a=norm(a);b=norm(b);c=np.cross(a,b);n=np.linalg.norm(c);co=np.clip(np.dot(a,b),-1,1)
 if n<1e-9:return Rotation.identity()
 return Rotation.from_rotvec(c/n*np.arctan2(n,co))
def worldrot(p,k,R):
 i=ids[k];M=fk(*p);p[1][i]=Rotation.from_matrix(M[par[i],:3,:3].T@R if i in par else R).as_quat()
def rotcap(M,amp,limit):
 v=Rotation.from_matrix(M).as_rotvec();return Rotation.from_rotvec(v*min(amp,np.radians(limit)/max(np.linalg.norm(v),1e-8))).as_matrix()
def solve(p,side,front,toe,footPitch):
 chain=[f'Humerus.{side}',f'Forearm.{side}',f'Metacarpus.{side}',f'ForeToe.{side}'] if front else [f'Femur.{side}',f'Tibia.{side}',f'Metatarsus.{side}',f'HindToe.{side}']
 i,k,m,n=map(ids.get,chain);a0,w0,c0,b0=G[[i,k,m,n],:3,3];A,B,C,D=G[[i,k,m,n],:3,:3]
 foot=Rotation.from_rotvec([footPitch,0,0]).as_matrix();ankle=toe-foot@(b0-c0)
 M=fk(*p);a=M[i,:3,3];u=norm(ankle-a);l1=np.linalg.norm(w0-a0);l2=np.linalg.norm(c0-w0);d=np.clip(np.linalg.norm(ankle-a),abs(l1-l2)+1e-5,l1+l2-1e-5);c=a+u*d
 along=(l1*l1-l2*l2+d*d)/(2*d);pole=w0-a0-u*np.dot(w0-a0,u);pole=norm(pole)
 sagittal=np.array([0,0,-1 if front else 1]);v=norm(sagittal-u*np.dot(sagittal,u))
 if np.dot(pole,v)<0:v=-v
 w=a+u*along+norm(.35*pole+.65*v)*np.sqrt(max(0,l1*l1-along*along))
 worldrot(p,chain[0],rb(w0-a0,w-a).as_matrix()@A);worldrot(p,chain[1],rb(c0-w0,c-w).as_matrix()@B);worldrot(p,chain[2],foot@C);worldrot(p,chain[3],Rotation.from_rotvec([footPitch*.35,0,0]).as_matrix()@D)
def sample_src(anim):
 dur=max(float(src.a(b['input'])[-1,0]) for b in anim['samplers']);n=max(3,round(dur*30)+1);ts=np.linspace(0,dur,n);T=np.tile(ST0,(n,1,1));R=np.tile(SR0,(n,1,1))
 for ch in anim['channels']:
  q=ch['target']['path'];i=ch['target']['node']
  if i>=len(N) or q=='weights':continue
  sam=anim['samplers'][ch['sampler']];x=src.a(sam['input'])[:,0];v=src.a(sam['output']);tt=np.clip(ts,x[0],x[-1])
  if q=='rotation':R[:,i]=Slerp(x,Rotation.from_quat(v))(tt).as_quat() if len(x)>1 else v[0]
  elif q=='translation':T[:,i]=np.array([np.interp(tt,x,v[:,k]) for k in range(3)]).T
 return dur,T,R,np.array([fk(t,r) for t,r in zip(T,R)])
def geom(i):
 p=j['meshes'][i]['primitives'][0];a=p['attributes'];P=g.a(a['POSITION']);J=g.a(a['JOINTS_0']);W=g.a(a['WEIGHTS_0']);h=np.c_[P,np.ones(len(P))];return h,J,W
geos=[geom(i) for i in range(2)]
def skin(M,geo):
 P,J,W=geo;mat=M@ib;out=np.zeros((len(P),3))
 for k in range(4):out+=np.einsum('vij,vj->vi',mat[J[:,k],:3,:],P)*W[:,k,None]
 return out
def pose(name,M,st,sr,t,frames):
 f=t/(len(frames)-1);p=(T0.copy(),R0.copy());rootd=M[0,:3,3]-SG[0,:3,3]
 # Wolf locomotion retains the approved canine phase pattern and fits its own limb lengths.
 scale=.78 if name in ('jump','land','victory') else .68
 if name=='death':scale=.85
 p[0][0]+=rootd*np.array([.57,scale,.64])
 rootDelta=M[0,:3,:3]@SG[0,:3,:3].T;rootRot=rotcap(rootDelta,1 if name=='death' else .80,170 if name=='death' else (17 if name in ('jump','run') else 22))
 if name=='attack':rootRot=Rotation.from_euler('x',-6*np.sin(np.pi*f)**2,degrees=True).as_matrix()@rootRot
 p[1][0]=Rotation.from_matrix(rootRot@G[0,:3,:3]).as_quat()
 limb=set(n for n in N if n.startswith(('Humerus','Forearm','Metacarpus','ForeToe','Femur','Tibia','Metatarsus','HindToe')))
 for i,n in enumerate(N[1:],1):
  if n in limb and name!='death':continue
  delta=M[i,:3,:3]@SG[i,:3,:3].T
  # Preserve common body roll when falling, then independently limit local articulation.
  local=rootDelta.T@delta
  amp=.65;limit=24
  if n.startswith('Tail'):amp=(.19 if name in ('jump','run','victory') else .28);limit=(10 if name in ('jump','run','victory') else 16)
  elif n.startswith('Ear'):amp=.67;limit=28
  elif n=='Head':amp=.77;limit=35
  elif n in limb:amp=.72;limit=60
  R=rootRot@rotcap(local,amp,limit)@G[i,:3,:3]
  if n.startswith('Tail') and name in ('idle','idle_alt','curious','greet','victory','walk','run','trot'):
   k=int(n[4:]);w=np.sin(2*np.pi*f*(2 if name=='run' else 1)-k*.55);strength=2.5 if name in ('idle','idle_alt') else 4.0
   R=Rotation.from_euler('z',strength*w,degrees=True).as_matrix()@R
  worldrot(p,n,R)
 if name=='death':return p
 for side,sg in [('L',1),('R',-1)]:
  for front in (True,False):
   toe=('ForeToe.' if front else 'HindToe.')+side;idx=ids[toe]
   # Preserve natural canine phase from the validated source (no synchronized squirrel bounds).
   dp=M[idx,:3,3]-SG[idx,:3,3]
   dest=G[idx,:3,3]+dp*np.array([.34,.72 if name in ('jump','victory') else (.70 if name=='run' else .68),.68 if name=='run' else .65])
   if name=='attack' and front:
    w=np.sin(np.pi*f)**2;dest[1]+=.13*w;dest[2]+=.10*w
   dest[0]=sg*np.clip(abs(dest[0]),.29,.50) if front else sg*np.clip(abs(dest[0]),.36,.58)
   dest[2]=np.clip(dest[2],.30,1.03) if front else np.clip(dest[2],-1.07,-.35)
   # Feet stay on separate lanes. Body/leg IK keeps fixed lengths; toe roll is small.
   dest[1]=max(.03,dest[1])
   foot=('Metacarpus.' if front else 'Metatarsus.')+side;fi=ids[foot];v0=SG[idx,:3,3]-SG[fi,:3,3];v1=M[idx,:3,3]-M[fi,:3,3]
   aa=np.arctan2(v0[2],-v0[1]);bb=np.arctan2(v1[2],-v1[1]);pitch=np.clip(np.arctan2(np.sin(bb-aa),np.cos(bb-aa))*(.58 if name=='run' else .74),-.39,.39)
   solve(p,side,front,dest,pitch)
 return p
j['animations']=[];report=[]
for a in s['animations']:
 name=a['name']
 if len(sys.argv)>1 and name not in sys.argv[1:]:continue
 dur,ts,rs,frames=sample_src(a);poses=[pose(name,M,st,sr,k,frames) for k,(M,st,sr) in enumerate(zip(frames,ts,rs))];T=np.array([p[0] for p in poses]);R=np.array([p[1] for p in poses])
 if name in ('walk','run','trot','idle'):T[-1]=T[0];R[-1]=R[0]
 mins=[];maxs=[]
 for k in range(len(T)):
  M=fk(T[k],R[k]);ground=min(float(skin(M,geo)[:,1].min()) for geo in geos)
  # Ground the existing motion only at the root; do not shorten limbs or
  # erase intentional airborne frames in jump/victory.
  desired=.009
  if name=='run':desired+=.07*max(0,np.sin(2*np.pi*(k/(len(T)-1)-.10)))**2
  if name in ('jump','victory'):
   lift=max(0,float(ts[k,0,1]-ST0[0,1]))*.65
   desired=max(.009,lift)
  T[k,0,1]+=desired-ground
  mins.append(ground);maxs.append(desired)
 for k in range(1,len(R)):R[k,(R[k]*R[k-1]).sum(1)<0]*=-1
 times=np.linspace(0,dur,len(T));dense_t=np.linspace(0,dur,int(np.ceil(dur*120))+1)
 dense_T=np.tile(T0,(len(dense_t),1,1));dense_T[:,0]=np.array([np.interp(dense_t,times,T[:,0,k]) for k in range(3)]).T
 dense_R=np.stack([Slerp(times,Rotation.from_quat(R[:,i]))(dense_t).as_quat() for i in range(len(N))],axis=1)
 desires=np.interp(dense_t,times,maxs)
 for k in range(len(dense_t)):
  M=fk(dense_T[k],dense_R[k])
  ground=min(float(skin(M,geo)[:,1].min()) for geo in geos)
  dense_T[k,0,1]+=desires[k]-ground
 ti=g.add(times,'SCALAR',True);rt=g.add(dense_t,'SCALAR',True);sam=[];ch=[]
 for i,n in enumerate(N):
  if i==0:sam.append({'input':rt,'output':g.add(dense_T[:,i],'VEC3'),'interpolation':'LINEAR'});ch.append({'sampler':len(sam)-1,'target':{'node':i,'path':'translation'}})
  sam.append({'input':ti,'output':g.add(R[:,i],'VEC4'),'interpolation':'LINEAR'});ch.append({'sampler':len(sam)-1,'target':{'node':i,'path':'rotation'}})
 j['animations'].append({'name':name,'samplers':sam,'channels':ch})
 report.append({'clip':name,'frames':len(T),'raw_min':min(mins),'root_target_max':max(maxs)})
 print(name,len(T),round(min(mins),3),round(max(maxs),3),flush=True)
g.save('Volchok-anatomical-motion.glb');Path('Volchok-motion-report.json').write_text(json.dumps(report,indent=2))
