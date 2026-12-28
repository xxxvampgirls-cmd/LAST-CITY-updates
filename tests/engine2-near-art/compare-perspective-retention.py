import json,statistics
from pathlib import Path
a=json.loads(Path('rendered-ground-effect-trace/B/report.json').read_text());b=json.loads(Path('rendered-perspective-retention/B/report.json').read_text())
assert a['tally']=={'startup':87,'first-third-day':4,'third-night':2,'second-third-night':2}
assert b['tally']=={'startup':87,'first-third-day':4,'third-night':2}
assert not a['errors'] and not b['errors']
la=[(i['phase'],i['signature']) for i in a['actual'] if i['phase']!='startup'];lb=[(i['phase'],i['signature']) for i in b['actual'] if i['phase']!='startup']
assert lb==la[:-2] and len(la)-len(lb)==2
phases=[]
for x,y in zip(a['phases'],b['phases']):
 assert x['name']==y['name'] and x['counts']==y['counts'] and x['time']==y['time'] and x['mode']==y['mode']
 assert max(abs(u-v) for u,v in zip(x['eye'],y['eye']))<.04
 phases.append({'name':x['name'],'counts':x['counts'],'retentionBefore':x['retention'],'retentionAfter':y['retention'],'medianSoftwareIntervals':[statistics.median(x['frames']),statistics.median(y['frames'])]})
assert b['phases'][-1]['retention']['perspectiveAcquired']==2 and b['phases'][-1]['retention']['perspectiveEvicted']==0
summary={'status':'two repeated late default perspective link invocations removed in isolated native lab; first links remain','source':'c452390dfaa79737721f4a890aa5c6d86b5cda3f','before':a['tally'],'after':b['tally'],'removed':la[-2:],'startup':87,'totalBefore':len(a['actual']),'totalAfter':len(b['actual']),'lateBefore':len(la),'lateAfter':len(lb),'phases':phases,'gpuTiming':False,'actualDeviceFPS':False,'errors':[]}
Path('perspective-retention-comparison.json').write_text(json.dumps(summary,indent=2))
print(json.dumps(summary,indent=2))
