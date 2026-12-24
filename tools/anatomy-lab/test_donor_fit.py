import unittest,json
from pathlib import Path
import numpy as np
from audit import GLB
class TestDonorFit(unittest.TestCase):
 def setUp(self):
  self.base=GLB('Volchok-Anatomy-v4-Review.glb');self.fit=GLB('Volchok-CC0-Fox-Fit-Final.glb')
  self.audit=json.loads(Path('donor-fit-studies/audit.json').read_text());self.study=json.loads(Path('donor-fit-studies/study.json').read_text())
 def test_original_geometry(self):
  a,b=self.base,self.fit
  self.assertEqual(a.j['nodes'],b.j['nodes'])
  np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
  for m,n in zip(a.j['meshes'],b.j['meshes']):
   x,y=m['primitives'][0],n['primitives'][0]
   for key in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][key]),b.a(y['attributes'][key]))
   np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
   for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
 def test_motion_original_and_times(self):
  for x in self.fit.j['animations']:
   original=x['name'].split('_')[0];a=next(i for i in self.base.j['animations'] if i['name']==original)
   for key in ['input','output']:
    if x['name']==original:
     for p,q in zip(x['samplers'],a['samplers']):np.testing.assert_array_equal(self.fit.a(p[key]),self.base.a(q[key]))
   for c in x['channels']:
    if c['target']['path']=='weights':
     q=next(y for y in a['channels'] if y['target']==c['target']);np.testing.assert_array_equal(self.fit.a(x['samplers'][c['sampler']]['output']),self.base.a(a['samplers'][q['sampler']]['output']))
   self.assertAlmostEqual(max(float(self.fit.a(z['input'])[-1,0]) for z in x['samplers']),max(float(self.base.a(z['input'])[-1,0]) for z in a['samplers']),places=6)
 def test_audit_must_keep_rejections(self):
  self.assertEqual(self.audit['sha256'],self.fit.sha256);self.assertEqual(self.study['sourceSha256'],self.fit.sha256);self.assertEqual(len(self.study['clips']),11)
  for name in ('run_cc0_fox_fit_adaptive','jump_cc0_fox_fit_45'):
   rows=[c for c in self.audit['clips'] if c['clip']==name];self.assertEqual(len(rows),2);self.assertTrue(all(not c['flags'] for c in rows))
  self.assertTrue(any(c['flags'] for c in self.audit['clips'] if c['clip']=='jump_cc0_fox_fit_75'))
if __name__=='__main__':unittest.main()
