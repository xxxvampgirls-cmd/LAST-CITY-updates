import json,struct,math,bisect
from pathlib import Path
def scan(path):
 data=path.read_bytes()
 size=int.from_bytes(data[12:16],'little')
 obj=json.loads(data[20:20+size]);nodes=obj['nodes']
 names={n['name']:i for i,n in enumerate(nodes)}
 parent={child:i for i,n in enumerate(nodes) for child in n.get('children',[])}
 def acc(i):
  a=obj['accessors'][i];v=obj['bufferViews'][a['bufferView']]
  n={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
  return [struct.unpack_from('<'+'f'*n,data,28+size+v.get('byteOffset',0)+a.get('byteOffset',0)+k*v.get('byteStride',n*4)) for k in range(a['count'])]
 result={}
 for clip in obj['animations']:
  tracks={}
  for ch in clip['channels']:
   target=ch['target'];s=clip['samplers'][ch['sampler']]
   tracks[target['node'],target['path']]=([v[0] for v in acc(s['input'])],acc(s['output']))
  start=min(t[0] for t,v in tracks.values());end=max(t[-1] for t,v in tracks.values())
  def sample(i,key,t,default):
   if (i,key) not in tracks:return nodes[i].get(key,default)
   times,values=tracks[i,key];j=bisect.bisect_right(times,t)
   if j==0 or j==len(times):return values[max(0,j-1)]
   f=(t-times[j-1])/(times[j]-times[j-1]);p,q=values[j-1:j+1]
   if key=='rotation' and sum(x*y for x,y in zip(p,q))<0:q=[-v for v in q]
   return [x+(y-x)*f for x,y in zip(p,q)]
  def point(name,t):
   i=names[name];p=(0,0,0)
   while i is not None:
    x,y,z,w=sample(i,'rotation',t,[0,0,0,1]);mag=math.sqrt(x*x+y*y+z*z+w*w)
    x,y,z,w=[v/mag for v in [x,y,z,w]]
    a,b,c=[v*u for v,u in zip(p,sample(i,'scale',t,[1]*3))]
    u,v,r=2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)
    p=tuple(j+k for j,k in zip([a+w*u+y*r-z*v,b+w*v+z*u-x*r,c+w*r+x*v-y*u],sample(i,'translation',t,[0]*3)))
    i=parent.get(i)
   return p
  frames=[start+(end-start)*k/80 for k in range(81)]
  tips=[point('FX_BladeTip',t) for t in frames]
  peaks=sorted(range(1,81),key=lambda k:-math.dist(tips[k],tips[k-1]))
  grips=[[math.dist(point(hand,t),point(socket,t)) for t in frames] for hand,socket in [('FX_RightPalm','Socket.R'),('FX_LeftPalm','Socket.L')]]
  result[clip['name']]={'duration':round(end-start,3),'peak':peaks[0]/80,'maxZ':max(range(81),key=lambda k:tips[k][2])/80,'minZ':min(range(81),key=lambda k:tips[k][2])/80,'palmMedian':[round(sorted(v)[40],4) for v in grips],'feetMin':[round(min(point(f,t)[1] for t in frames),4) for f in ['foot1','foot-1']]}
 return result
if __name__=='__main__':
 for level in [1,100]:
  data=scan(Path(__file__).resolve().parents[1]/'arena'/'classic'/f'Ronin_LVL{level}_v109_Lite.glb')
  assert len(data)==26
  print(level,json.dumps(data,allow_nan=False))
