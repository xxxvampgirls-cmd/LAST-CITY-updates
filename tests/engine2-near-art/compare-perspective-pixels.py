from PIL import Image
import numpy as np
from pathlib import Path
import json,hashlib
base=Path('rendered-perspective-lifecycle')
a,b=[json.loads((base/n/'report.json').read_text()) for n in ('0','1')]
r=[]
assert a['tally']=={'startup':87,'first-third-day':4,'third-night':2,'second-third-night':2}
assert b['tally']=={'startup':87,'first-third-day':4,'third-night':2}
for x,y in zip(a['phases'],b['phases']):
 assert (x['name'],x['mode'],x['counts'],x['time'])==(y['name'],y['mode'],y['counts'],y['time'])
 assert max(abs(u-v) for u,v in zip(x['eye'],y['eye']))<.04
 n=x['name']+'.png';p,q=base/'0'/n,base/'1'/n
 im,jm=[np.asarray(Image.open(z).convert('RGB')).astype('int16') for z in (p,q)]
 diff=np.abs(im-jm);d=np.max(diff,axis=2);ys,xs=np.where(d>10)
 box=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())] if xs.size else None
 # Fixed central actor/shadow region (not calculated from the difference).
 mask=np.ones(d.shape,dtype=bool);mask[130:430,450:700]=False
 row={'phase':x['name'],'sameCounts':x['counts'],'meanAbsRGB':float(diff.mean()),'exactPixelFraction':float((d==0).mean()),'changedAbove10Fraction':float((d>10).mean()),'changedAbove10Bounds':box,'outsideCentralROIAbove10':int(((d>10)&mask).sum()),'outsideCentralROIExact':float((d[mask]==0).mean()),'sha256':[hashlib.sha256(z.read_bytes()).hexdigest() for z in (p,q)]}
 assert row['outsideCentralROIAbove10']==0
 r.append(row)
assert not a['errors'] and not b['errors']
result={'source':'579aa157a18afd8bab3f4f492f2fd9d33ac27042','resolution':[1198,553],'method':'actual paired native screenshots with same phase, camera and time; central animated actor/shadow ROI not claimed pixel-identical; no strong changes outside central ROI','phases':r,'linkTally':[a['tally'],b['tally']],'errors':[]}
Path('perspective-pixel-comparison.json').write_text(json.dumps(result,indent=2)); print(json.dumps(result,indent=2))
