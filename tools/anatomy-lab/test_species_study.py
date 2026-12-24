import unittest,json,hashlib
from pathlib import Path
import numpy as np
from donor_motion import Rig
from audit import GLB
class SpeciesTests(unittest.TestCase):
 def test_source_hashes_inventory_and_atlas(self):
  base=Path('open-rig-library/extended');reg=json.loads((base/'SOURCES.json').read_text());count=0
  for f in reg['files']:
   p=base/f['out'];b=p.read_bytes();self.assertEqual(hashlib.sha256(b).hexdigest(),f['sha256']);self.assertEqual(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest(),f['sha']);self.assertEqual(len(b),f['bytes'])
   g=GLB(p);d=base/(p.stem+'-study');s=json.loads((d/'study.json').read_text());self.assertEqual(s['sourceSha256'],g.sha256);self.assertEqual([a['name'] for a in g.j['animations']],[a['clip'] for a in s['clips']]);self.assertTrue(all(x>=3 for x in s['rigProfile']['padMaskCounts']));self.assertTrue(all((d/x['image']).exists() for x in s['clips']));count+=len(s['clips'])
  self.assertEqual(count,50)
  for doc in reg['licenseEvidence']:
   b=(base/doc['out']).read_bytes();self.assertEqual(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest(),doc['sha'])
 def test_original_feline_geometry_and_rest_unchanged(self):
  base=Path('open-rig-library/templates');a=GLB(base/'cat.glb');b=GLB(base/'cat-feline-fit.glb')
  self.assertEqual(a.j['nodes'],b.j['nodes']);self.assertEqual(a.j['meshes'],b.j['meshes'])
  np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
  for m in a.j['meshes']:
   for p in m['primitives']:
    for i in list(p['attributes'].values())+[p['indices']]:np.testing.assert_array_equal(a.a(i),b.a(i))
  for x in b.j['animations']:
   for c in x['channels']:
    node=b.j['nodes'][c['target']['node']]['name'];self.assertNotIn(node,['mouth','mouth_tip']);self.assertFalse(c['target']['path']=='scale');self.assertTrue(c['target']['path']!='translation' or node=='hips')
 def test_feline_geometry_screen(self):
  base=Path('open-rig-library/templates');d=base/'cat-feline-fit-study';r=json.loads((d/'audit.json').read_text());self.assertEqual(r['sourceSha256'],GLB(base/'cat-feline-fit.glb').sha256);self.assertEqual([x['clip'] for x in r['clips'] if not x['flags']],['feline_walk_fit','feline_run_fit','feline_jump_fit']);self.assertIn('compression',r['clips'][-1]['flags'])
if __name__=='__main__':unittest.main()
