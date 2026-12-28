import json,statistics
from pathlib import Path
p=Path('rendered-ground-shader-links');r={k:json.loads((p/k/'report.json').read_text()) for k in ('A','B')}
assert r['A']['tally']==r['B']['tally'];assert len(r['A']['actual'])==len(r['B']['actual'])==95
late=lambda k:[(i['phase'],i['signature']) for i in r[k]['actual'] if i['phase']!='startup']
assert late('A')==late('B')
for a,b in zip(r['A']['phases'],r['B']['phases']):
 assert a['name']==b['name'] and a['mode']==b['mode'] and a['time']==b['time'] and a['counts']==b['counts'] and a['retention']==b['retention']
 assert max(abs(x-y) for x,y in zip(a['eye'],b['eye']))<.04
assert not r['A']['errors'] and not r['B']['errors']
summary={'status':'ground B no additional link invocations compared to generic A in this exact instrumented lab sequence; existing late links remain','source':'35546853405d2281e7699291d757a713e93cbcd0','phaseCounts':r['A']['tally'],'startupA':87,'startupB':87,'totalA':95,'totalB':95,'lateMatched':late('A'),'startupSignatureChanged':len(set(x['signature'] for x in r['A']['actual'] if x['phase']=='startup')-set(x['signature'] for x in r['B']['actual'] if x['phase']=='startup')),'phases':[{'name':a['name'],'counts':a['counts'],'retention':a['retention'],'medianSoftwareIntervalMs':[statistics.median(a['frames']),statistics.median(b['frames'])]} for a,b in zip(r['A']['phases'],r['B']['phases'])],'bootMs':{k:q['enabled']['wallMs'] for k,q in r.items()},'gpuTiming':False,'errors':[]}
Path('ground-shader-link-comparison.json').write_text(json.dumps(summary,indent=2));print(json.dumps(summary,indent=2))
