"""Independent actual packed mesh triangle ray proof; checks all possible LOD index sets.
Not exact alpha-test coverage; ghost uses source instance matrix, no wind override.
"""
import gzip,struct,json,math,pathlib
root=pathlib.Path(__file__).parent
rep=json.loads((root/'rendered-occlusion-targeted/report.json').read_text())
fixture=rep['fixture']; tree=fixture['tree']; key=tree['key']
raw=gzip.open(root/'classic-nature-hybrid-pack.bin.gz','rb').read()
length=struct.unpack_from('<I',raw,8)[0]; manifest=json.loads(raw[12:12+length]); offset=12+(length+3)//4*4
info=next(e for e in manifest['entries'] if e['name']==key)
count=info['n']; lo,hi=info['bounds']; pos=struct.unpack_from('<'+'H'*(count*3),raw,offset+info['pos'])
local=[tuple(lo[j]+pos[i*3+j]/65535*(hi[j]-lo[j]) for j in range(3)) for i in range(count)]
M=tree['matrix']
def world(p):
 x,y,z=p;return (M[0]*x+M[4]*y+M[8]*z+M[12],M[2]*x+M[6]*y+M[10]*z+M[14],M[1]*x+M[5]*y+M[9]*z+M[13])
p=[world(v) for v in local]
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def intersection(o,d,a,b,c):
 e1,e2=sub(b,a),sub(c,a);h=cross(d,e2);det=dot(e1,h)
 if abs(det)<1e-9:return None
 inv=1/det;s=sub(o,a);u=inv*dot(s,h)
 if not 0<=u<=1:return None
 q=cross(s,e1);v=inv*dot(d,q)
 if v<0 or u+v>1:return None
 t=inv*dot(e2,q);return t if 0<t<1 else None
rows=[]
for row in rep['rows']:
 eye=tuple(row['eye'][k] for k in ('x','y','z')); levels=[]
 for k,(idx,n) in enumerate(info['levels']):
  ix=struct.unpack_from('<'+'H'*n,raw,offset+idx)
  hits=[]
  for z in (20,35):
   dx=row['player']['x']-eye[0];dy=row['player']['y']-eye[1];dist=math.hypot(dx,dy)
   for lateral in (0,-8,8,-12,12):
    hero=(row['player']['x']-dy/dist*lateral,row['player']['y']+dx/dist*lateral,fixture['heroGround']+z);d=sub(hero,eye);ts=[t for i in range(0,n,3) if (t:=intersection(eye,d,p[ix[i]],p[ix[i+1]],p[ix[i+2]])) is not None]
    hits.append({'endpointHeight':z,'lateralOffset':lateral,'trianglesHit':len(ts),'firstFraction':min(ts) if ts else None})
  levels.append({'lod':k,'triangles':n//3,'hits':hits})
 rows.append({'label':row['label'],'levels':levels,'allLodsIntersect':all(any(h['trianglesHit'] for h in l['hits']) for l in levels)})
result={'source':key,'vertices':count,'matrix':M,'rows':rows,'limitation':'Exact indexed triangles from existing source pack and observed transform; tested every LOD, not sampled active buffer. Root-reference/other modified geometry and texture alpha holes not inferred. Raw indexed triangle intersection is not alpha-coverage or screenshot evidence.'}
(root/'rendered-occlusion-targeted/ray-proof.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
