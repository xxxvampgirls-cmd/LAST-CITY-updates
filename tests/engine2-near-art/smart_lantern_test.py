from smart_ruins import parse
from smart_lantern import build_lantern
import numpy as np
p,n,c,i=parse('Lantern-original.glb')
a,b,d,k,report=build_lantern(p,n,c,i)
assert (a.min(0)>=p.min(0)-1e-5).all() and (a.max(0)<=p.max(0)+1e-5).all()
assert len(k)<=len(i);assert np.isfinite(a).all() and np.isfinite(b).all() and np.isfinite(d).all()
assert np.allclose(np.linalg.norm(b,axis=1),1,atol=1e-4)
assert report['warmPanelTriangles']==8
assert report['lampWidth']>.6
print(report)
