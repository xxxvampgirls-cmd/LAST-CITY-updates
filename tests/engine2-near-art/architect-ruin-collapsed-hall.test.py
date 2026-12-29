"""Independent binary readback of candidate guardrails; no runtime or hardware claim."""
import json,struct,hashlib,subprocess,sys
from pathlib import Path
import numpy as np
from smart_ruins import parse
candidate=Path('architect-ruin-collapsed-hall.glb');source=Path('Temple1_Ruin-original.glb');prior=Path('SmartRuin-strong-trim.glb')
def binary_read(path):
 b=path.read_bytes()
 magic,version,total=struct.unpack_from('<III',b);assert (magic,version,total)==(0x46546c67,2,len(b))
 l,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 j=json.loads(b[20:20+l]);l2,t2=struct.unpack_from('<II',b,20+l);assert t2==0x004e4942 and l2==len(b)-(28+l)
 data=b[28+l:]
 def read(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
  return np.frombuffer(data,{5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']],count=a['count']*n,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,n))
 assert len(j['meshes'])==len(j['materials'])==1 and len(j['meshes'][0]['primitives'])==1 and not j.get('images') and not j.get('textures')
 q=j['meshes'][0]['primitives'][0];a=q['attributes'];return read(a['POSITION']),read(a['NORMAL']),read(a['COLOR_0']),read(a['TEXCOORD_0']),read(q['indices']).reshape(-1,3)
p,n,c,uv,i=binary_read(candidate)
r,rn,rc,ri=parse(source)
assert np.array_equal(p.min(0),r.min(0)) and np.array_equal(p.max(0),r.max(0))
radius=lambda a:float(np.max(np.linalg.norm(a[:,[0,2]]-((a.min(0)+a.max(0))/2)[[0,2]],axis=1)))
assert np.isclose(radius(p),radius(r),atol=1e-7)
assert 0<i.shape[0]<=ri.shape[0]==1572 and len(p)<=len(r) # triangle/vertex budget
assert i.min()>=0 and i.max()<len(p)
assert all(np.isfinite(q).all() for q in (p,n,c,uv))
assert uv.min()>=0 and uv.max()<=1 and c.min()>=0 and c.max()<=1 and np.allclose(np.linalg.norm(n,axis=1),1,atol=2e-6)
t=p[i];cross=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);assert np.min(np.linalg.norm(cross,axis=1))>1e-9
out=np.sum(cross*n[i].mean(1),axis=1);assert np.min(out)>0
assert hashlib.sha256(candidate.read_bytes()).digest()!=hashlib.sha256(prior.read_bytes()).digest()
rep=json.loads(Path('architect-ruin-collapsed-hall-report.json').read_text())
assert sum(rep['atlasSlots'].values())==i.shape[0] and rep['roofRetained']>=240 and rep['roofRemoved']>=120 and rep['sourceRetainedHouseTriangles']>=1000
assert np.all(uv[:,0]<=1)
sha=hashlib.sha256(candidate.read_bytes()).hexdigest()
subprocess.run([sys.executable,'architect-ruin-collapsed-hall.py'],check=True,stdout=subprocess.DEVNULL)
assert hashlib.sha256(candidate.read_bytes()).hexdigest()==sha==rep['sha256']
print('PASS_ARCHITECT_RUIN_PRIVATE_MODEL: exact original AABB/radial envelope, deterministic, outward winding/nondegenerate/normals, UV range, one primitive, no new texture; tris',len(i),'vertices',len(p),'radius',radius(p),'sha256',sha)
