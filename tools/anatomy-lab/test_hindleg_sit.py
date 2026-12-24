import unittest,json
from pathlib import Path
import numpy as np
from donor_motion import Rig,Rotation
from behavior_transitions import sample_face
from species_study import geometries,skin
class HindlegAndSeatTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.base=Rig('Volchok-Anatomy-v4-Review.glb');cls.old=Rig('Volchok-Foreleg-Final-Lab.glb');cls.fit=Rig('Volchok-Hindleg-Final-Lab.glb');cls.sit=Rig('Volchok-True-Sit-Spaced-Lab.glb')
  cls.audit=json.loads(Path('hindleg-final-studies/audit.json').read_text());cls.seataudit=json.loads(Path('sit-spaced-volume-studies/audit.json').read_text());cls.comparison=json.loads(Path('hindleg-anatomy-comparison.json').read_text())['comparisons']
 def test_mesh_base_arrays_and_unchanged_bones(self):
  a=self.base.g
  for model in (self.fit,self.sit):
   b=model.g;self.assertEqual(a.j['nodes'],b.j['nodes']);np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
   for m,n in zip(a.j['meshes'],b.j['meshes']):
    x,y=m['primitives'][0],n['primitives'][0]
    for k in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][k]),b.a(y['attributes'][k]))
    np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
    for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
  for row in self.comparison:
   _,_,T,R,_,_=self.old.sample(row['source'],121);_,_,U,Q,_,_=self.fit.sample(row['corrected'],121)
   np.testing.assert_allclose(T[:,:,0],U[:,:,0],atol=1e-5);np.testing.assert_allclose(T[:,:,2],U[:,:,2],atol=1e-5);np.testing.assert_allclose(T[:,1:,1],U[:,1:,1],atol=1e-5)
   unchanged=[i for n,i in self.old.names.items() if not n.startswith(('Femur.','Tibia.','Metatarsus.','HindToe.'))];delta=(Rotation.from_quat(R[:,unchanged].reshape(-1,4)).inv()*Rotation.from_quat(Q[:,unchanged].reshape(-1,4))).magnitude()
   self.assertLess(float(delta.max()),.0001)
 def test_hind_anatomy_and_geometry(self):
  self.assertEqual(self.fit.g.sha256,self.audit['sha256']);self.assertEqual(len(self.fit.j['animations']),8)
  for row in self.comparison:
   for side,a in row['after'].items():
    self.assertEqual(a['reverseStifleFrames'],0);self.assertEqual(a['reverseHockFrames'],0);self.assertLess(a['signedMax'][0],-7.9);self.assertGreater(a['signedMin'][1],11.9)
   for c in row['afterSkin']:self.assertFalse(c['primaryFlags']);self.assertEqual(c['pawAabbOverlaps'],0);self.assertGreaterEqual(c['frontLegs']['p01'],.6);self.assertGreaterEqual(c['hindLegs']['p01'],.6)
 def test_transitions_and_landing(self):
  for a in self.fit.j['animations']:
   if 'lcTransition' not in a.get('extras',{}):continue
   m=a['extras']['lcTransition'];_,t,T,R,_,_=self.fit.sample(a['name'],2)
   for k,name,end in [(0,m['start'],True),(-1,m['end'],False)]:
    rg=self.base if name=='idle' else self.fit;source,ts,u,q,_,_=rg.sample(name,2);i=-1 if end else 0;np.testing.assert_allclose(T[k],u[i],atol=1e-6);self.assertLess(float((Rotation.from_quat(R[k]).inv()*Rotation.from_quat(q[i])).magnitude().max()),1e-5)
    X=sample_face(self.fit,a,t[k]);Y=sample_face(rg,source,ts[i])
    for j in Y:np.testing.assert_allclose(X[j],Y[j],atol=1e-5)
  s=json.loads(Path('hindleg-final-studies/study.json').read_text());row=next(c for c in s['clips'] if c['clip']=='land_husky_source_arc_foreleg_safe_soft_hind_safe');c=np.array(row['contact']).T;a=np.flatnonzero(c.sum(1)==0);long=max(np.split(a,np.where(np.diff(a)>1)[0]+1),key=len);i=long[-1]+1;self.assertEqual(int(i),111);self.assertEqual(c[i].tolist(),[1,1,0,0]);self.assertEqual(next(j for j in range(i,len(c)) if c[j].all()),121)
 def test_seat_correctives_are_optional_and_all_skins_pass(self):
  g=self.sit.g;a=g.j['animations'][0];self.assertEqual(self.seataudit['sha256'],g.sha256);self.assertTrue(self.seataudit['technicalPass']);self.assertTrue(all(not c['regionalWarnings'] for c in self.seataudit['clips']))
  for m in g.j['meshes']:self.assertEqual(len(m['weights']),13);self.assertEqual(m['weights'],[0.]*13)
  for c in a['channels']:
   if c['target']['path']=='weights':
    v=g.a(a['samplers'][c['sampler']]['output']).reshape(-1,13);self.assertEqual(float(np.abs(v[:,4]).max()),0.);self.assertTrue(np.allclose(v[0,8:],0));self.assertTrue(np.allclose(v[-1,8:],0));self.assertGreater(float(v[:,8:].max()),.99)
  _,_,T,R,S,M=self.sit.sample('sit_supported_volume_spaced',3);self.assertLess(T[1,0,1],.62);self.assertGreater(T[0,0,1],1.0)
if __name__=='__main__':unittest.main()
