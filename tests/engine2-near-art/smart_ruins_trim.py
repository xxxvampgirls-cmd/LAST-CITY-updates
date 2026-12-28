# Shared original fortress atlas is light/neutral, unlike the dark raw rock atlas.
# One UV channel means same mesh/pass, no additional texture image.
import numpy as np,struct,json,collections
from pathlib import Path
from smart_ruins import parse,make_ruin
def map_trim(p,n,c,i):
 q=p[i.ravel()];norm=n[i.ravel()];col=c[i.ravel()];uv=[];stats=collections.Counter()
 for j,tr in enumerate(i):
  pts=p[tr];mean=pts.mean(0);co=c[tr,:3].mean(0);nn=np.abs(n[tr].mean(0));r,g,b=co
  if mean[1]<.35:slot,kind=2,'stone'
  elif b>r*1.24 and mean[1]>1.48:slot,kind=0,'roof'
  elif r>.42 and g>.20 and b<.13:slot,kind=4,'trim'
  elif r>g*1.25 and b<g*.90:slot,kind=1,'wood'
  elif r>.22 and g>.16 and b>.10 and r<g*1.8:slot,kind=3,'plaster'
  else:slot,kind=1,'wood'
  stats[kind]+=1
  # UV continuity by object-space projection. White existing atlas tiles
  # retain original pigmentation, plaster/stone/roof/wood differentiated.
  if slot==4:uv.extend([[.994,.006]]*3);continue
  a,bax=([0,2] if slot==0 else [[1,2],[0,2],[0,1]][int(np.argmax(nn))])
  if bax!=1 and a==1:a,bax=bax,a
  for pt in pts:
   u=np.clip((pt[a]+2.23)/4.46 if a!=1 else pt[a]/2.45,.02,.98)
   vv=np.clip((pt[bax]+2.23)/4.46 if bax!=1 else pt[bax]/2.45,.02,.98)
   uv.append([slot%2*.5+.012+u*.476,1-(slot//2*.5+.012+vv*.476)])
 return q,norm,col,np.arange(len(q),dtype=np.uint32).reshape(-1,3),np.asarray(uv,dtype=np.float32),dict(stats)

def write_uv_glb(filename,p,n,c,i,uv):
 arrays=[p.astype('<f4'),n.astype('<f4'),c.astype('<f4'),uv.astype('<f4'),i.astype('<u4').ravel()]
 views=[];accessors=[];buf=bytearray()
 for j,a in enumerate(arrays):
  while len(buf)%4:buf.append(0)
  views.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes,'target':34963 if j==4 else 34962});buf.extend(a.tobytes())
  q={'bufferView':j,'componentType':5125 if j==4 else 5126,'count':len(a),'type':['VEC3','VEC3','VEC4','VEC2','SCALAR'][j]}
  if j==0:q.update(min=a.min(0).tolist(),max=a.max(0).tolist())
  accessors.append(q)
 d={'asset':{'version':'2.0','generator':'LAST CITY Smart Ruins existing trim lab'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'SmartRuin_body','mesh':0}],'meshes':[{'name':'SmartRuin_body','primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2,'TEXCOORD_0':3},'indices':4,'material':0}]}],'materials':[{'name':'LC pigment','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.85}}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors}
 j=json.dumps(d,separators=(',',':')).encode();j+=b' ' *((4-len(j)%4)%4);buf+=b'\0'*((4-len(buf)%4)%4)
 total=12+8+len(j)+8+len(buf)
 Path(filename).write_bytes(struct.pack('<III',0x46546c67,2,total)+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf)
if __name__=='__main__':
 P,N,C,I=parse('House1-original.glb');R,_,_,_=parse('Temple1_Ruin-original.glb')
 rows=[]
 for role in ['light','medium','strong']:
  p,n,c,i,r=make_ruin(P,N,C,I,R,role);a,b,d,k,uv,stats=map_trim(p,n,c,i);write_uv_glb('SmartRuin-'+role+'-trim.glb',a,b,d,k,uv);rows.append({**r,'uvVertices':len(a),'triangles':len(k),'atlasSlots':stats,'samePositionsPerTriangle':bool(np.array_equal(a,p[i.ravel()]))})
 Path('smart-ruins-trim-report.json').write_text(json.dumps(rows,indent=2));print(json.dumps(rows,indent=2))
