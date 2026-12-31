"""Exact Codex228 House1 source correction; repair inward closed masonry blocks.
No positions, colors, counts, material, or source upper geometry edits.
"""
import argparse, hashlib, json, math, pathlib, struct

SOURCE = '66617841b723f2154e4bb047ca114a66473064e0e3888abef20dd4f625e18b79'
UPPER, TRIS = 3574,4246
def sha(b):return hashlib.sha256(b).hexdigest()
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def average(v):return tuple(sum(q[i] for q in v)/len(v) for i in range(3))
def load(blob):
 assert blob[:4]==b'glTF' and struct.unpack_from('<I',blob,4)[0]==2 and struct.unpack_from('<I',blob,8)[0]==len(blob)
 n,t=struct.unpack_from('<II',blob,12); assert t==0x4e4f534a
 j=json.loads(blob[20:20+n]);bn,bt=struct.unpack_from('<II',blob,20+n);assert bt==0x004e4942 and 28+n+bn==len(blob)
 start=28+n; prim=j['meshes'][0]['primitives'][0]; assert len(j['nodes'])==len(j['meshes'])==len(j['meshes'][0]['primitives'])==1
 def ac(idx,fmt,count):
  a=j['accessors'][idx];v=j['bufferViews'][a['bufferView']];o=start+v.get('byteOffset',0)+a.get('byteOffset',0);st=struct.calcsize(fmt);assert a['count']==count and v.get('byteStride',st)==st
  return o,fmt,[struct.unpack_from(fmt,blob,o+k*st) for k in range(count)]
 p=ac(prim['attributes']['POSITION'],'<fff',TRIS*3);n=ac(prim['attributes']['NORMAL'],'<fff',TRIS*3);c=ac(prim['attributes']['COLOR_0'],'<fff',TRIS*3);ix=ac(prim['indices'],'<I',TRIS*3)
 assert sorted(x[0] for x in ix[2])==list(range(TRIS*3))
 return j,p,n,c,ix

def inspect(blob):
 j,p,n,c,ix=load(blob);v=p[2];no=n[2];indices=[x[0] for x in ix[2]]
 rows=[]
 for t in range(UPPER,TRIS,12):
  ids=indices[t*3:(t+12)*3];pts=[v[q] for q in ids];cent=average(pts);direction=[];agreement=[]
  for q in range(12):
   ks=ids[q*3:q*3+3];a,b,c=[v[k] for k in ks];face=cross(sub(b,a),sub(c,a));norm=no[ks[0]];assert all(no[k]==norm for k in ks);ln=math.sqrt(dot(face,face));assert ln>1e-8
   agreement.append(dot(face,norm)/ln)
   direction.append(dot(sub(average([a,b,c]),cent),norm))
  # Closed 12-triangle block with all consistent winding and all inward/outward.
  assert min(agreement)>.99 and (all(x>1e-5 for x in direction) or all(x< -1e-5 for x in direction))
  rows.append({'triangleStart':t,'faces':12,'orientation':'outward' if direction[0]>0 else 'inward','minSignedNormalDistance':min(direction),'maxSignedNormalDistance':max(direction),'minWindingNormalAgreement':min(agreement)})
 return rows

def repair(blob):
 assert sha(blob)==SOURCE
 before=inspect(blob);assert len(before)==56 and sum(r['orientation']=='inward' for r in before)==55
 j,p,n,c,ix=load(blob);out=bytearray(blob);ids=[x[0] for x in ix[2]]
 for row in before:
  if row['orientation']!='inward':continue
  for t in range(row['triangleStart'],row['triangleStart']+12):
   k0,k1,k2=ids[t*3:t*3+3]
   for k in (k0,k1,k2): struct.pack_into('<fff',out,n[0]+12*k,*(-x for x in n[2][k]))
   struct.pack_into('<III',out,ix[0]+12*t,k0,k2,k1)
 after=inspect(out);assert all(r['orientation']=='outward' for r in after)
 # Binary identity except permitted inverted normals/index order. Position, color,
 # all JSON+materials, every other view and original upper data byte-identical.
 q=load(out);assert j==q[0] and p[2]==q[1][2] and c[2]==q[3][2]
 assert n[2][:UPPER*3]==q[2][2][:UPPER*3] and ix[2][:UPPER*3]==q[4][2][:UPPER*3]
 assert len(blob)==len(out)
 return bytes(out),{'sourceSHA':sha(blob),'candidateSHA':sha(out),'blocks':len(before),'sourceInward':55,'sourceOutward':1,'candidateInward':0,'candidateOutward':56,'trianglesCorrected':660,'totalTriangles':TRIS,'vertexCount':TRIS*3,'additionalTriangles':0,'positionsColorsMaterialExact':True,'originalUpperExact':True,'sourceDoubleSided':j['materials'][0]['doubleSided'],'source':before,'candidate':after,'nativeContactAndArt':'HOLD'}
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('input');ap.add_argument('output');ap.add_argument('--receipt',required=True);a=ap.parse_args()
 b=pathlib.Path(a.input).read_bytes();out,r=repair(b);pathlib.Path(a.output).write_bytes(out);pathlib.Path(a.receipt).write_text(json.dumps(r,indent=2));print({k:v for k,v in r.items() if k not in ('source','candidate')})
