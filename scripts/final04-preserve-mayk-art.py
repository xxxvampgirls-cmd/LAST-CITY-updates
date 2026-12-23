"""Make a separate candidate from the owner's rig while preserving approved art exactly.
Usage: python final04-preserve-mayk-art.py approved.glb donor.glb output.glb
Never modifies either input.
"""
from pathlib import Path
import json,struct,sys,copy
def read(p):
 b=Path(p).read_bytes();magic,version,total=struct.unpack_from('<III',b,0);assert magic==0x46546c67 and version==2 and total==len(b)
 l,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 g=json.loads(b[20:20+l]);n,t=struct.unpack_from('<II',b,20+l);assert t==0x004e4942
 return g,b[28+l:28+l+n]
def view(g,b,i):
 v=g['bufferViews'][i];assert v.get('buffer',0)==0
 return b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def attr(g,k):
 a=g['accessors'][g['meshes'][0]['primitives'][0]['attributes'][k]]
 assert a.get('byteOffset',0)==0 and not g['bufferViews'][a['bufferView']].get('byteStride')
 return a
def indices(g,b):
 a=g['accessors'][g['meshes'][0]['primitives'][0]['indices']];t={5123:'H',5125:'I'}[a['componentType']]
 return tuple(i[0] for i in struct.iter_unpack('<'+t,view(g,b,a['bufferView'])))
def align(b,n=4):return b+b'\0'*((-len(b))%n)
o,ob=read(sys.argv[1]);d,db=read(sys.argv[2])
assert len(o['meshes'])==len(d['meshes'])==1 and len(d['skins'])==1
assert view(o,ob,attr(o,'POSITION')['bufferView'])==view(d,db,attr(d,'POSITION')['bufferView'])
assert indices(o,ob)==indices(d,db),'not same mesh'
g=copy.deepcopy(d);replacements={}
for k in ['NORMAL','TEXCOORD_0']:
 a,da=attr(o,k),attr(d,k)
 assert all(a[key]==da[key] for key in ['count','type','componentType'])
 replacements[da['bufferView']]=view(o,ob,a['bufferView'])
 ga=g['accessors'][g['meshes'][0]['primitives'][0]['attributes'][k]]
 for key in ['min','max']:
  if key in a:ga[key]=a[key]
  else:ga.pop(key,None)
assert len(o['images'])==len(d['images'])==1 and o['images'][0]['mimeType']==d['images'][0]['mimeType']
replacements[d['images'][0]['bufferView']]=view(o,ob,o['images'][0]['bufferView'])
buffer=b''
for i,v in enumerate(g['bufferViews']):
 buffer=align(buffer);raw=replacements.get(i,view(d,db,i));v['byteOffset']=len(buffer);v['byteLength']=len(raw);buffer+=raw
g['buffers'][0]['byteLength']=len(buffer);buffer=align(buffer)
text=json.dumps(g,ensure_ascii=False,separators=(',',':')).encode();text+=b' '*((-len(text))%4)
out=struct.pack('<III',0x46546c67,2,12+8+len(text)+8+len(buffer))+struct.pack('<II',len(text),0x4e4f534a)+text+struct.pack('<II',len(buffer),0x004e4942)+buffer
Path(sys.argv[3]).write_bytes(out)
