import json,unittest,numpy as np
from pathlib import Path
from audit import front_ray
class AuditTests(unittest.TestCase):
 def test_frontmost_surface(self):
  p=np.array([[-1,-1,0],[1,-1,0],[0,1,0],[-1,-1,2],[1,-1,2],[0,1,2]],float);f=np.array([[0,1,2],[3,4,5]])
  self.assertEqual(front_ray(p,f,0,0),2);self.assertIsNone(front_ray(p,f,3,4))
 def test_actual_pilot_reports(self):
  before=json.loads(Path('volchok-before.json').read_text());after=json.loads(Path('volchok-after.json').read_text())
  self.assertEqual(len(before['clips']),70);self.assertEqual(len(after['clips']),70)
  self.assertTrue(all('muzzleWeight'in r['flags'] and 'muzzleMorph'in r['flags'] for r in before['rest']))
  self.assertTrue(all(not r['flags'] for r in after['rest']))
  self.assertEqual({r['clip'] for r in after['clips'] if r['flags']},{'run','wake'})
  self.assertFalse(after['technicalPass']);self.assertEqual(len(after['manualReviewRequired']),5)
if __name__=='__main__':unittest.main()
