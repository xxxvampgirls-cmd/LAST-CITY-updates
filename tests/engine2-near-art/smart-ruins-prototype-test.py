import json,math
from pathlib import Path
import numpy as np
from smart_ruins import make_ruin,parse
P,N,C,I=parse('House1-original.glb')
R,_,_,_=parse('Temple1_Ruin-original.glb')
results=[]
for role in ['light','medium','strong']:
 v,n,c,idx,report=make_ruin(P,N,C,I,R,role)
 assert len(v)==len(n)==len(c)
 assert np.isfinite(v).all() and np.isfinite(n).all() and np.isfinite(c).all()
 assert np.all(np.linalg.norm(n,axis=1)>.98)
 assert idx.min()>=0 and idx.max()<len(v)
 assert (v.min(0)>=R.min(0)-1e-5).all() and (v.max(0)<=R.max(0)+1e-5).all(),(role,v.min(0),v.max(0))
 assert report['retainedSourceTriangles']>200 and report['roofRetained']>0 and report['roofRemoved']>0 and report['debrisComponents']>=3
 assert np.array_equal(make_ruin(P,N,C,I,R,role)[0],v)
 results.append(report)
assert results[0]['roofRemoved']<results[1]['roofRemoved']<results[2]['roofRemoved']
print(json.dumps(results,indent=2))
