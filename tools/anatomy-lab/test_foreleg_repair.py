import unittest,json
from pathlib import Path
import numpy as np
from donor_motion import Rig,Rotation,wrap
from behavior_transitions import sample_face
class ForelegRepairTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.base=Rig('Volchok-Anatomy-v4-Review.glb');cls.old=Rig('Volchok-Husky-Final-Arc-Lab.glb');cls.fit=Rig('Volchok-Foreleg-Final-Lab.glb');cls.audit=json.loads(Path('foreleg-final-studies/audit.json').read_text());cls.comparison=json.loads(Path('foreleg-anatomy-comparison.json').read_text())['comparisons']
 def test_only_front_and_vertical_root_and_original_skin(self):
  a,b=self.old.g,self.fit.g;self.assertEqual(a.j['nodes'],b.j['nodes']);np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
  for m,n in zip(a.j['meshes'],b.j['meshes']):
   x,y=m['primitives'][0],n['primitives'][0]
   for k in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][k]),b.a(y['attributes'][k]))
   np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
   for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
  for row in self.comparison:
   _,_,T,R,_,_=self.old.sample(row['source'],121);_,_,U,Q,_,_=self.fit.sample(row['corrected'],121)
   np.testing.assert_allclose(T[:,:,0],U[:,:,0],atol=1e-5);np.testing.assert_allclose(T[:,:,2],U[:,:,2],atol=1e-5);np.testing.assert_allclose(T[:,1:,1],U[:,1:,1],atol=1e-5)
   unchanged=[i for n,i in self.old.names.items() if not n.startswith(('Scapula.','Humerus.','Forearm.','Metacarpus.','ForeToe.'))];delta=(Rotation.from_quat(R[:,unchanged].reshape(-1,4)).inv()*Rotation.from_quat(Q[:,unchanged].reshape(-1,4))).magnitude()
   self.assertLess(float(delta.max()),.0001)
 def test_no_reverse_elbow_or_carpus_overbend_selected(self):
  for row in self.comparison:
   for side,a in row['after'].items():
    self.assertEqual(a['reverseElbowFrames'],0);self.assertEqual(a['wristOutsideScreenFrames'],0);self.assertGreaterEqual(a['signedMin'][1],3.9);self.assertLessEqual(a['signedMax'][1],80.1);self.assertLess(a['max3DAngle'][2],38.)
   for c in row['afterSkin']:self.assertFalse(c['primaryFlags']);self.assertEqual(c['pawAabbOverlaps'],0);self.assertGreaterEqual(c['frontLegs']['p01'],.6);self.assertLessEqual(c['frontLegs']['p99'],1.55)
 def test_exact_transition_and_smooth_landing(self):
  for a in self.fit.j['animations']:
   if 'lcTransition' not in a.get('extras',{}):continue
   m=a['extras']['lcTransition'];_,t,T,R,_,_=self.fit.sample(a['name'],2)
   for k,name,end in [(0,m['start'],True),(-1,m['end'],False)]:
    rg=self.base if name=='idle' else self.fit;source,ts,u,q,_,_=rg.sample(name,2);i=-1 if end else 0;np.testing.assert_allclose(T[k],u[i],atol=1e-6);self.assertLess(float((Rotation.from_quat(R[k]).inv()*Rotation.from_quat(q[i])).magnitude().max()),1e-5)
    X=sample_face(self.fit,a,t[k]);Y=sample_face(rg,source,ts[i])
    for j in Y:np.testing.assert_allclose(X[j],Y[j],atol=1e-5)
  s=json.loads(Path('foreleg-final-studies/study.json').read_text());row=next(c for c in s['clips'] if c['clip']=='land_husky_source_arc_foreleg_safe_soft');c=np.array(row['contact']).T;a=np.flatnonzero(c.sum(1)==0);long=max(np.split(a,np.where(np.diff(a)>1)[0]+1),key=len);i=long[-1]+1;self.assertEqual(int(i),111);self.assertEqual(c[i].tolist(),[1,1,0,0]);self.assertEqual(next(j for j in range(i,len(c)) if c[j].all()),121)
 def test_rejected_overlap_visible_and_all_final_audited(self):
  self.assertEqual(len(self.fit.j['animations']),13);self.assertEqual(self.audit['sha256'],self.fit.g.sha256);self.assertTrue(any(c['flags'] for c in self.audit['clips'] if c['clip']=='jump_husky_adaptive_foreleg_safe'))
  self.assertTrue(all(not c['flags'] for c in self.audit['clips'] if '_to_' in c['clip']))
if __name__=='__main__':unittest.main()
