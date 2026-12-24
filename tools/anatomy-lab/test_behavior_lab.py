import unittest,json
from pathlib import Path
import numpy as np
from donor_motion import Rig,Reader,Rotation
from behavior_transitions import sample_face
class BehaviorTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.base=Rig('Volchok-Anatomy-v4-Review.glb');cls.fit=Rig('Volchok-Behavior-Final-Lab.glb');cls.audit=json.loads(Path('behavior-final-studies/audit.json').read_text())
 def test_unchanged_mesh_rest_and_skin(self):
  a,b=self.base.g,self.fit.g
  self.assertEqual(a.j['nodes'],b.j['nodes'])
  np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
  for m,n in zip(a.j['meshes'],b.j['meshes']):
   x,y=m['primitives'][0],n['primitives'][0]
   for k in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][k]),b.a(y['attributes'][k]))
   np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
   for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
 def test_closed_mouth_all_clips(self):
  for a in self.fit.j['animations']:
   for c in a['channels']:
    if c['target']['path']=='weights':
     v=self.fit.g.a(a['samplers'][c['sampler']]['output']).reshape(-1,8);self.assertEqual(float(np.abs(v[:,4]).max()),0.)
 def test_exact_pose_transition_endpoints(self):
  for a in self.fit.j['animations']:
   if 'lcTransition' not in a.get('extras',{}):continue
   m=a['extras']['lcTransition'];_,_,T,R,_,_=self.fit.sample(a['name'],2)
   for k,name,end in [(0,m['start'],m['atEndOfStart']),(-1,m['end'],m['atEndOfEnd'])]:
    rg=self.base if name=='idle' else self.fit;source,ts,t,r,_,_=rg.sample(name,2);i=-1 if end else 0
    np.testing.assert_allclose(T[k],t[i],atol=1e-6)
    self.assertLess(float((Rotation.from_quat(R[k]).inv()*Rotation.from_quat(r[i])).magnitude().max()),1e-5)
    X=sample_face(self.fit,a,.42 if k==-1 else 0);Y=sample_face(rg,source,ts[i])
    for n in Y:np.testing.assert_allclose(X[n],Y[n],atol=1e-5)
 def test_no_silent_rejected_files(self):
  self.assertEqual(self.fit.g.sha256,self.audit['sha256']);self.assertEqual(len(self.fit.j['animations']),13)
  passed=[a['name'] for a in self.fit.j['animations'] if all(not x['flags'] for x in self.audit['clips'] if x['clip']==a['name'])]
  self.assertEqual(len(passed),9);self.assertNotIn('scratch_ear_cc0',passed);self.assertNotIn('sit_cc0',passed);self.assertIn('sneak_cc0_safe',passed)
if __name__=='__main__':unittest.main()
