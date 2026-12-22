"""Copy the CC0 source into a compact GLB retaining canonical, unmodified skeletal clips."""
import json,struct,hashlib,argparse
from pathlib import Path
parser=argparse.ArgumentParser(description='Prepare the verified CC0 wolf source without changing mesh, weights or clips.')
parser.add_argument('source',type=Path);parser.add_argument('out',type=Path);args=parser.parse_args();src=args.source
b=src.read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);raw=b[28+n:]
d['animations']=[a for a in d['animations'] if '|' not in a['name']]
# The supplied Body (2) is NOT ancestor of the four weighted IK chains.
# Correct root to AnimalArmature (1), the true common joint ancestor.
assert d['skins'][0]['skeleton']==2 and d['nodes'][1]['name']=='AnimalArmature'
d['skins'][0]['skeleton']=1
refs=set()
for m in d['meshes']:
 for p in m['primitives']:
  refs.update(p['attributes'].values());refs.add(p['indices'])
for skin in d['skins']: refs.add(skin['inverseBindMatrices'])
for a in d['animations']:
 for s in a['samplers']:refs.update([s['input'],s['output']])
accessors=sorted(refs);amap={x:i for i,x in enumerate(accessors)}
views=sorted({d['accessors'][i]['bufferView'] for i in accessors});vmap={x:i for i,x in enumerate(views)}
buf=bytearray();vs=[]
for i in views:
 v=d['bufferViews'][i].copy();base=v.get('byteOffset',0);part=raw[base:base+v['byteLength']]
 while len(buf)%4:buf.append(0)
 v['byteOffset']=len(buf);buf.extend(part);vs.append(v)
while len(buf)%4:buf.append(0)
d['accessors']=[{**d['accessors'][i],'bufferView':vmap[d['accessors'][i]['bufferView']]} for i in accessors];d['bufferViews']=vs;d['buffers']=[{'byteLength':len(buf)}]
for m in d['meshes']:
 for p in m['primitives']:
  p['attributes']={k:amap[v] for k,v in p['attributes'].items()};p['indices']=amap[p['indices']]
for skin in d['skins']:skin['inverseBindMatrices']=amap[skin['inverseBindMatrices']]
for a in d['animations']:
 for s in a['samplers']:s['input']=amap[s['input']];s['output']=amap[s['output']]
d['asset']['extras']={'source':'https://poly.pizza/m/P1gU3Qkr9r','author':'Quaternius','license':'CC0-1.0','sourceSha256':hashlib.sha256(b).hexdigest(),'change':'Keep the twelve canonical clips and referenced accessors only, fix skin.skeleton to actual common joint ancestor AnimalArmature, no geometry/weight edits.'}
js=json.dumps(d,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
out=struct.pack('<4sIIII',b'glTF',2,28+len(js)+len(buf),len(js),0x4e4f534a)+js+struct.pack('<II',len(buf),0x004e4942)+buf
p=args.out;p.write_bytes(out)
print(len(b),len(out),hashlib.sha256(out).hexdigest(),len(d['animations']),len(d['skins'][0]['joints']))
