"""Audit geometric support phases, not force. Distinct source/target masks."""
import json
from pathlib import Path
import numpy as np
def phase(row,target=False):
 c=np.array(row['contact']).T;c=c[:,[1,0,3,2]] if target else c;N=len(c);t=np.linspace(0,row['duration'],N+1);a=np.flatnonzero(c.sum(1)==0);runs=np.split(a,np.where(np.diff(a)>1)[0]+1) if len(a) else [];long=max(runs,key=len) if runs else []
 start=float(t[long[0]]) if len(long) else None;end=float(t[long[-1]+1]) if len(long) else None
 after=int(long[-1]+1) if len(long) else None
 first=c[after].tolist() if after is not None and after<N else None
 full=next((i for i in range(after,N) if c[i].all()),None) if first is not None else None
 return dict(clip=row['clip'],duration=row['duration'],noMarkedSupport=row['suspensionFraction'],supportFractions=c.mean(0).tolist(),longestNoMarkedSupportStart=start,longestNoMarkedSupportEnd=end,firstContactAfter=first,firstFullContactTime=float(t[full]) if full is not None else None)
src=json.loads(Path('open-rig-library/extended/husky-study/study.json').read_text());target=json.loads(Path('husky-adaptive-studies/study.json').read_text()); prior=json.loads(Path('studies/study.json').read_text())
rows=[]
for source,name in [('Walk','walk'),('Gallop','run'),('Gallop_Jump','jump'),('Jump_ToIdle','land')]:
 old=next(c for c in prior['clips'] if c['clip']==name);s=next(x for x in src['clips'] if x['clip']=='AnimalArmature|'+source);x=next(c for c in target['clips'] if c['clip']==name+'_husky_adaptive');rows.append(dict(source=phase(s),baseline=phase(old,True),fit=phase(x,True)))
Path('husky-phase-comparison.json').write_text(json.dumps(dict(method='Actual near-floor skinned pad masks, source 60Hz and target 120Hz, not contact force. Different source geometric masks and no game-world movement. Intervals approximated by sample boundaries.',labels=['Front left','Front right','Rear left','Rear right'],comparisons=rows),indent=2))
for r in rows:print(r['fit'])
