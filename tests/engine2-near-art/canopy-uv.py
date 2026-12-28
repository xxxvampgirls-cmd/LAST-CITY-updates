"""Generate shared-LOD projected UV charts on the sculpted crown.
Each face chooses one of three local planes. Duplicate *only* chart-boundary
vertices; keep source smooth normals. Trunk uses neutral half of the atlas.
"""
import json,pathlib,numpy as np
p=pathlib.Path(__file__).resolve().parent
d=json.loads((p/'sakura-sculpt.json').read_text())
P=np.array(d['positions']).reshape(-1,3);N=np.array(d['normals']).reshape(-1,3);C=np.array(d['colors']).reshape(-1,3)
lo,hi=np.array(d['bounds']);size=max(hi-lo)
out={k:[] for k in ['positions','normals','colors','uvs','levels']};m={}
for level in d['levels']:
 I=np.array(level).reshape(-1,3);q=[]
 for face in I:
  # classify before display-gamma conversion; all original bark pigments are < .27 red.
  crown=C[face].mean(0)[0]>.27
  plane=np.argmax(np.abs(N[face].mean(0))) if crown else 3
  for i in face:
   key=(int(i),int(plane))
   if key not in m:
    m[key]=len(out['positions'])//3
    for k,a in [('positions',P),('normals',N),('colors',C)]:out[k]+=a[i].tolist()
    if crown:
     # Non-overlapping left half; procedural orientation choice only, image is artist-authored.
     x,y,z=(P[i]-lo)/size
     u,v=[(z,y),(x,z),(x,y)][plane]
     # Keep 4% texture gutter; no edge sampling in the entire chart.
     out['uvs'] += [.020+.460*u,.04+.92*v]
    else:out['uvs'] += [.75,.5]
   q.append(m[key])
 out['levels'].append(q)
out.update(bounds=d['bounds'],oldTriangles=d['oldTriangles'],details=d['details'])
assert len(out['positions'])//3<6558 and all(len(a)==len(b) for a,b in zip(d['levels'],out['levels']))
assert all(0<=v<=1 for v in out['uvs'])
(p/'sakura-sculpt-uv.json').write_text(json.dumps(out,separators=(',',':')))
print('UV chart split',len(P),len(out['positions'])//3,'verts, four LOD triangles unchanged', [len(a)//3 for a in out['levels']])
