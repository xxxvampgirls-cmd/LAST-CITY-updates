import unittest,numpy as np
from motion_study import fit_speeds, key_times, contact_summary
class Study(unittest.TestCase):
 def test_optimal_speed_and_bias(self):
  v=np.array([-.9,-1.,-1.1])
  x=fit_speeds(v,2)
  self.assertAlmostEqual(x['optimalSpeed'],1)
  self.assertLess(x['optimalRms'],x['minus20Rms'])
  self.assertLess(x['optimalRms'],x['plus20Rms'])
 def test_key_times(self):
  self.assertEqual(len(key_times(1)),8)
  self.assertEqual(key_times(1)[0],0)
  self.assertEqual(key_times(1)[-1],1)
 def test_flight_frame(self):
  c=np.ones((20,4),dtype=bool);c[9:11,:]=False
  times=key_times(1,c,np.linspace(0,1,21))
  self.assertEqual(len(times),8)
  self.assertTrue(any(.45<x<.55 for x in times))
 def test_contact(self):
  r=contact_summary(np.array([[True,False,True,False],[False,True,False,True],[False,False,False,False]]))
  self.assertAlmostEqual(r['suspensionFraction'],1/3)
  self.assertEqual(r['footFractions'],[1/3]*4)
if __name__=='__main__': unittest.main()
