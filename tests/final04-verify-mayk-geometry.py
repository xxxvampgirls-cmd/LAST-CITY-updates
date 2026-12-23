import sys,struct,json,hashlib
from pathlib import Path
def glb(p):
 b=Path(p).read_bytes();l,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 g=json.loads(b[20:20+l]);n,t=struct.unpack_from('<II',b,20+l);assert t==0x004e4942
 return g,b[28+l:28+l+n]
def view(g,b,i):
 v=g['bufferViews'][i];return b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
def attrs(g,b,k):
 i=g['meshes'][0]['primitives'][0]['attributes'][k];a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 assert a.get('byteOffset',0)==0
 assert not v.get('byteStride')
 return view(g,b,a['bufferView'])
def tex(g,b):return view(g,b,g['images'][0]['bufferView'])
def indices(g,b):
 a=g['accessors'][g['meshes'][0]['primitives'][0]['indices']];raw=view(g,b,a['bufferView']);t={5123:'H',5125:'I'}[a['componentType']]
 return tuple(x[0] for x in struct.iter_unpack('<'+t,raw))
o,ob=glb(sys.argv[1]);d,db=glb(sys.argv[2]);c,cb=glb(sys.argv[3])
for k in ['POSITION','NORMAL','TEXCOORD_0']:assert attrs(o,ob,k)==attrs(c,cb,k),k+' differs from approved art'
assert indices(o,ob)==indices(c,cb),'indices differ'
assert tex(o,ob)==tex(c,cb),'texture differs from approved art'
for k in ['JOINTS_0','WEIGHTS_0']:assert attrs(d,db,k)==attrs(c,cb,k),k+' donor weights changed'
assert d['skins']==c['skins'] and d['nodes']==c['nodes'],'donor rig changed'
i=d['skins'][0]['inverseBindMatrices'];j=c['skins'][0]['inverseBindMatrices']
assert view(d,db,d['accessors'][i]['bufferView'])==view(c,cb,c['accessors'][j]['bufferView'])
print('PASS original exact POSITION/NORMAL/UV/index/texture and exact donor rig/weights/inverse bind',len(Path(sys.argv[3]).read_bytes()),hashlib.sha256(Path(sys.argv[3]).read_bytes()).hexdigest())
