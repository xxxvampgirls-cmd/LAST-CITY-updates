from smart_ruins import parse,make_ruin
from smart_ruins_trim import map_trim
import numpy as np
P,N,C,I=parse('House1-original.glb');R,_,_,_=parse('Temple1_Ruin-original.glb')
for role in ['light','medium','strong']:
 p,n,c,i,r=make_ruin(P,N,C,I,R,role)
 a,b,d,k,uv,stats=map_trim(p,n,c,i)
 assert np.array_equal(a,p[i.ravel()]) and np.array_equal(b,n[i.ravel()])
 assert len(k)==len(i) and np.isfinite(uv).all() and uv.min()>=0 and uv.max()<=1
 assert sum(stats.values())==len(i) and stats['roof']>100 and stats['wood']>50 and stats['stone']>10 and stats['plaster']>10
 print(role,stats,len(a),len(k))
