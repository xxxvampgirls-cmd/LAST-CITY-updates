import unittest,json
from pathlib import Path
import numpy as np
from donor_motion import Rig,Rotation
from behavior_transitions import sample_face
class HuskyMotionTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.base=Rig('Volchok-Anatomy-v4-Review.glb');cls.fit=Rig('Volchok-Husky-Final-Arc-Lab.glb');cls.audit=json.loads(Path('husky-motion-studies/audit.json').read_text())
 def test_original_geometry_and_closed_mouth(self):
  a,b=self.base.g,self.fit.g;self.assertEqual(a.j['nodes'],b.j['nodes'])
  np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
  for m,n in zip(a.j['meshes'],b.j['meshes']):
   x,y=m['primitives'][0],n['primitives'][0]
   for key in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][key]),b.a(y['attributes'][key]))
   np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
   for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
  for a in b.j['animations']:
   for c in a['channels']:
    if c['target']['path']=='weights':
     v=b.a(a['samplers'][c['sampler']]['output']).reshape(-1,8);self.assertEqual(float(np.abs(v[:,4]).max()),0.)
 def test_loop_seams_and_transition_endpoints(self):
  for clip in ['walk_husky_adaptive','run_husky_adaptive']:
   a,ts,T,R,S,M=self.fit.sample(clip,2);np.testing.assert_allclose(T[0],T[-1],atol=1e-6);self.assertLess(float((Rotation.from_quat(R[-1]).inv()*Rotation.from_quat(R[0])).magnitude().max()),1e-5)
  for a in self.fit.j['animations']:
   if 'lcTransition' not in a.get('extras',{}):continue
   m=a['extras']['lcTransition'];_,t,T,R,_,_=self.fit.sample(a['name'],2)
   for k,name,end in [(0,m['start'],True),(-1,m['end'],False)]:
    rg=self.base if name=='idle' else self.fit;source,ts,st,sr,_,_=rg.sample(name,2);i=-1 if end else 0;np.testing.assert_allclose(T[k],st[i],atol=1e-6);self.assertLess(float((Rotation.from_quat(R[k]).inv()*Rotation.from_quat(sr[i])).magnitude().max()),1e-5)
    X=sample_face(self.fit,a,t[k]);Y=sample_face(rg,source,ts[i])
    for n in Y:np.testing.assert_allclose(X[n],Y[n],atol=1e-5)
 def test_arc_preserves_exact_endpoints_and_landing(self):
  a,_,T,R,_,_=self.fit.sample('land_husky_adaptive',2);b,_,U,Q,_,_=self.fit.sample('land_husky_source_arc',2);np.testing.assert_allclose(T,U,atol=1e-6);self.assertLess(float((Rotation.from_quat(R.reshape(-1,4)).inv()*Rotation.from_quat(Q.reshape(-1,4))).magnitude().max()),1e-5)
  rows=[c for c in self.audit['clips'] if c['clip']=='land_husky_source_arc'];self.assertEqual(len(rows),2);self.assertTrue(all(not c['flags'] for c in rows))
  s=json.loads(Path('husky-arc-study/study.json').read_text())['clips'][0];c=np.array(s['contact']).T;a=np.flatnonzero(c.sum(1)==0);long=max(np.split(a,np.where(np.diff(a)>1)[0]+1),key=len);self.assertEqual(c[long[-1]+1].tolist(),[1,1,0,0])
 def test_all_rejections_retained_and_landing_is_front_first(self):
  self.assertEqual(self.fit.g.sha256,self.audit['sha256']);self.assertEqual(len(self.fit.j['animations']),13)
  ref=[c for c in self.audit['clips'] if 'adaptive' in c['clip']];self.assertEqual(len(ref),16);self.assertTrue(all(not c['flags'] for c in ref));self.assertTrue(any(c['flags'] for c in self.audit['clips'] if c['clip']=='jump_husky_fit'))
  p=json.loads(Path('husky-phase-comparison.json').read_text())['comparisons'][-1]['fit'];self.assertEqual(p['firstContactAfter'],[1,1,0,0]);self.assertGreater(p['firstFullContactTime'],p['longestNoMarkedSupportEnd'])
if __name__=='__main__':unittest.main()
