#!/usr/bin/env python3
"""Rehydrate the existing isolated Sakura lab from authenticated project Git history.
Do not checkout, mutate or publish main. Choose a fresh target directory.
Usage: python restore-lab-through-038.py NEW_DIRECTORY [--ref COMMIT]
"""
import argparse,concurrent.futures,hashlib,json,pathlib,subprocess,time,shutil
P=argparse.ArgumentParser();P.add_argument('target');P.add_argument('--ref',default='461296c9131027f1bd4dd7c61e9242677bd856af');a=P.parse_args()
root=pathlib.Path(a.target).absolute()
if root.exists():raise SystemExit('Choose a fresh directory; never overwrite an existing lab.')
for d in ('near-art','materials','public-1810'):(root/d).mkdir(parents=True)
repo='https://raw.githubusercontent.com/xxxvampgirls-cmd/LAST-CITY-updates';main='cf3b3fdc22030f3d519e8f4a0436f75dadad8172'
def fetch(url):return subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','60',url])
tree=json.loads(fetch('https://api.github.com/repos/xxxvampgirls-cmd/LAST-CITY-updates/git/trees/'+a.ref+'?recursive=1'))
if tree['truncated']:raise SystemExit('Incomplete tree')
tasks=[];prefix='tests/engine2-near-art/'
specific=set('classic-nature-hybrid-pack.bin.gz rounded-foliage-atlas.webp green-foliage-atlas.webp ground-microdetail.png stone-moss-albedo-atlas.jpg terrain-albedo-atlas.jpg terrain-material-detail-atlas.png terrain-material-detail-garden.png premium-precinct-f-fixture.json.gz grove-garden-fixture.json.gz river-art-C-snapshot.json.gz world-art-audit-B-replay.json.gz architect-ruin-collapsed-hall.py architect-ruin-premium.py architect-ruin-foundation-f.py smart_ruins.py smart_ruins_trim.py smart_lantern.py nature-composition-sha256.json nature-edge-final-sha256.json nature-edge-reconstructed-sha256.json audit-architecture-terrain.py'.split())
for q in tree['tree']:
 p=q['path'];n=p.removeprefix(prefix)
 if q['type']!='blob':continue
 if p.startswith(prefix) and ('/' not in n or n.startswith('patches/')) and (n.endswith(('.patch','.mjs')) or n in specific or n.startswith('test-native-')):
  tasks.append((a.ref,p,root/'near-art'/n,q['sha']))
 elif p.startswith('tests/engine2-materials/') and p.split('/')[-1] in ['sakura-horizon-painted.jpg','sakura-fortress-emission.png','sakura-fortress-trim.jpg']:
  tasks.append((a.ref,p,root/'materials'/p.split('/')[-1],q['sha']))
for n in ['classic-world.mjs','babylon-engine.mjs','classic-terrain.mjs','classic-combat.mjs','classic-living-camps.mjs','classic-energy-quarry.mjs','classic-plasma-reactor.mjs','classic-scarab-ruins.mjs','classic-shader-retention.mjs','classic-battleground.mjs','classic-lord-sanctuary.mjs','classic-third-horizon.mjs','classic-drone-canopy.mjs']:
 tasks.append((main,'arena/'+n,root/'public-1810'/n,None))
for p,n in [('Buildings/House1.glb','House1-original.glb'),('Ruins/Temple1_Ruin.glb','Temple1_Ruin-original.glb'),('Props/Lantern.glb','Lantern-original.glb')]:tasks.append((main,'arena/assets/world/'+p,root/'near-art'/n,None))
def get(task):
 r,p,out,sha=task;data=fetch(f'{repo}/{r}/{p}')
 if sha and hashlib.sha1(('blob '+str(len(data))+'\0').encode()+data).hexdigest()!=sha:raise ValueError('sha mismatch '+p)
 out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(data)
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as ex:list(ex.map(get,tasks))
d=root/'near-art'
for x in (root/'public-1810').glob('*.mjs'):
 if not (d/x.name).exists():(d/x.name).write_bytes(x.read_bytes().replace(b'\r\n',b'\n'))
shutil.copyfile(d/'classic-shader-retention.mjs',d/'classic-shader-retention-original.mjs')
shutil.copyfile(root/'public-1810'/'classic-combat.mjs',d/'classic-combat-public1810.mjs')
def patch(base,out,filename,fuzz=0,binary=False,required=True):
 target=d/out
 if target.exists():return True
 if not (d/base).exists():return False
 cmd=['patch','--batch',f'--fuzz={fuzz}']+(['--binary'] if binary else [])+['-o',out,base,filename]
 q=subprocess.run(cmd,cwd=d,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
 if q.returncode:target.unlink(missing_ok=True)
 if required and q.returncode:raise RuntimeError(filename+'\n'+q.stdout)
 return q.returncode==0
# Named patch chain with exact context. Skip alternatives that are not prerequisites.
for _ in range(30):
 count=0
 for p in sorted(list(d.glob('*.patch'))+list((d/'patches').glob('*.patch'))):
  lines=p.read_text().splitlines();old=next((x[4:].split('\t')[0].strip() for x in lines if x.startswith('--- ')),None);new=next((x[4:].split('\t')[0].strip() for x in lines if x.startswith('+++ ')),None)
  if not old or not new:continue
  x,y=pathlib.Path(old).name,pathlib.Path(new).name
  if x!=y and not (d/y).exists() and patch(x,y,str(p.relative_to(d)),required=False,binary=y=='classic-combat-mint-lod.mjs'):count+=1
 if not count:
  # Special branch retains historical audit hook on later river source.
  if (d/'classic-world-smart-river.mjs').exists() and not (d/'classic-world-smart-river-audit-base.mjs').exists():
   patch('classic-world-smart-river.mjs','classic-world-smart-river-audit-1.mjs','classic-world-intelligent-art-audit.patch')
   patch('classic-world-smart-river-audit-1.mjs','classic-world-smart-river-audit-base.mjs','classic-world-intelligent-art-audit-v1.1.patch');continue
  break
patch('classic-combat-public1810.mjs','classic-combat-mint-lod.mjs','patches/classic-combat-mint-lod.patch',binary=True)
patch('classic-scarab-ruins.mjs','classic-scarab-ruins-normal.mjs','classic-scarab-ruins-normal.patch')
# historical same-filename patch headers need explicit parent
patch('classic-living-camps-precinct-C.mjs','classic-living-camps-quarry-kit.mjs','classic-living-camps-quarry-kit.patch',fuzz=1)
patch('classic-living-camps-quarry-kit.mjs','classic-living-camps-quarry-landmark.mjs','classic-living-camps-quarry-landmark.patch')
patch('classic-living-camps-quarry-landmark.mjs','classic-living-camps-quarry-lifecycle.mjs','classic-living-camps-quarry-lifecycle.patch')
patch('classic-living-camps-quarry-lifecycle.mjs','classic-living-camps-sunken-final.mjs','classic-living-camps-sunken-final.patch',fuzz=1)
patch('babylon-engine-perspective-retention.mjs','babylon-engine-sunken-final.mjs','babylon-engine-sunken-final.patch')
patch('babylon-engine-sunken-final.mjs','babylon-engine-tower-pavilion.mjs','babylon-engine-tower-pavilion.patch')
patch('babylon-engine-tower-pavilion.mjs','babylon-engine-area-ring-lod.mjs','patches/babylon-engine-area-ring-lod.patch')
patch('babylon-engine-area-ring-lod.mjs','babylon-engine-cinematic-night-balanced-lab.mjs','babylon-engine-cinematic-night-balanced-lab.patch')
patch('babylon-engine-cinematic-night-balanced-lab.mjs','babylon-engine-premium-precinct-c.mjs','babylon-engine-premium-precinct-c.patch')
patch('babylon-engine-premium-precinct-c.mjs','babylon-engine-architecture-strategic-audit.mjs','babylon-engine-architecture-strategic-audit.patch')
for n in ['smart_ruins_trim.py','smart_lantern.py','architect-ruin-collapsed-hall.py','architect-ruin-premium.py','architect-ruin-foundation-f.py']:subprocess.check_call(['python',n],cwd=d,stdout=subprocess.DEVNULL)
for n,sha in [('architect-ruin-collapsed-hall.glb','fb0579b2354fab3f543ab0c69ca35f489d8f1bf0e6258485cf18f6fc4b2d145d'),('architect-ruin-premium.glb','16b4b9feca338c9b89fa839e817ba60ad0349048566e7992be7912bf9f491dbf'),('architect-ruin-foundation-f.glb','681941905e3ae080166bd035080465a18d7185db51882727d1e7e7d0c78e814e')]:
 if hashlib.sha256((d/n).read_bytes()).hexdigest()!=sha:raise RuntimeError('private derived asset hash mismatch '+n)
for n in ['classic-world-architecture-terrain-audit.mjs','classic-world-terrain-integration-candidate.mjs','classic-world-tree-composition-candidate.mjs','babylon-engine-premium-precinct-c.mjs','classic-living-camps-sunken-final.mjs']:
 subprocess.check_call(['node','--check',n],cwd=d)
print('Source and private asset recovery validated. Browser + native actual evidence are separate. Do not publish standalone derived GLBs.')
