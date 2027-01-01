"""Reuse prior exact source observations; do not inventory or fetch assets."""
import json, pathlib, hashlib, urllib.parse, re
here=pathlib.Path(__file__).resolve().parent
base=here.parents[1]
# Current .11.5 native receipts have complementary override lanes.
inputs=[base/'integration-phone-warm/receipt-A.json',base/'integration-central-garden/A/receipt.json']
cfg=json.loads((base/'mobile-preview-source/pins.json').read_text())
proof=json.loads((base/'mobile-preview-source/published-route-proof.json').read_text())
commit=proof['commit'];tree='6f1754b3071616a60504b0009c693941f2bbc715'
sources={};blobs={};entry=None;external={};provenance=[]
for p in inputs:
 a=json.loads(p.read_bytes())
 assert a['base']==commit and a['tree']==tree and a['ready']['lab']=='046.11.5'
 for k,v in a['sourceRows'].items():
  if v.get('override'):continue
  assert re.fullmatch('[a-f0-9]{40}',v['blob']) and re.fullmatch('[a-f0-9]{64}',v['sha256']) and v['bytes']>0
  if k.startswith('/index.html?'):
   assert entry is None or entry==v
   # served metadata includes observation counter, both observed once
   entry=v
   continue
  assert not re.search(r'\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)',k,re.I)
  row={x:v[x] for x in ['sha256','bytes']}
  assert k not in sources or sources[k]==row and blobs[k]==v['blob']
  sources[k]=row;blobs[k]=v['blob']
 for k,v in a['externalRows'].items():
  assert k in cfg['external'] and v==cfg['external'][k]
  external[k]=v
 provenance.append({'file':str(p.relative_to(base)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'rows':len(a['sourceRows']),'overridesRemoved':sum(v.get('override',False) for v in a['sourceRows'].values())})
assert entry and entry['sha256']==proof['routes'][0]['sha256']
# Use exact published index bootstrap: history.replaceState adds these defaults
# before the first JS URL assertion, even though the network entry request is
# unchanged in content. Generate the already-canonical request, not a relaxed
# runtime equivalence. The pinned index hash makes source drift fatal.
index_path=base/'mobile-preview-source/index.candidate.html'
index_raw=index_path.read_bytes()
assert hashlib.sha256(index_raw).hexdigest()==proof['routes'][0]['sha256']
match=re.search(r'<script>\(\(\)=>\{const u=new URL\(location.href\),features=(\{[^}]+\});for\(const \[k,v\] of Object.entries\(features\)\)if\(!u.searchParams.has\(k\)\)u.searchParams.set\(k,v\);history.replaceState\(history.state,\'\',u\);\}\)\(\);</script>',index_raw.decode('utf-8'))
assert match,'exact canonical bootstrap missing'
defaults=json.loads(match.group(1))
pairs=[(k,v) for k,v in urllib.parse.parse_qsl(cfg['query']) if k!='terrainPrebakeCapture']
known=dict(pairs)
added=[(k,v) for k,v in defaults.items() if k not in known]
query=urllib.parse.urlencode(pairs+added)
url=proof['url']+'index.html?'+query
entryPath='/index.html?'+query
sources[entryPath]={k:entry[k] for k in ['sha256','bytes']};blobs[entryPath]=entry['blob']
sources.update(external)
assert len(external)==2
manifest={'commit':commit,'tree':tree,'url':url,'map':'Сад сакуры','version':'046.11.5','seed':813,'sources':dict(sorted(sources.items()))}
def save(path,data):path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
save(here/'manifest.json',manifest)
save(here/'route-blobs.json',dict(sorted(blobs.items())))
save(here/'manifest-provenance.json',{'commit':commit,'tree':tree,'sourceCount':len(sources),'localRoutes':len(blobs),'externalRoutes':len(external),'sources':provenance,'entryProof':proof['routes'][0],'canonicalDefaultsAdded':added,'note':'Exact logical immutable URL served by pinned local checkout, not a deployed smoke test. New or missing routes remain HOLD.'})
print('manifest',len(sources),'local',len(blobs),'external',len(external))
