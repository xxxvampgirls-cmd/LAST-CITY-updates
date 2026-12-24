"""Regression of the real changed motions, no repeat of the prior whole roster."""
import unittest,json
from pathlib import Path
import numpy as np
from donor_motion import Rig,Rotation
from hyena_transfer import SOURCE,profile,dur
from husky_adaptive import morphs
GAIT='actual-pet-studies/Hohotala-Gait-Smooth-Lab.glb'
JUMP='actual-pet-studies/Hohotala-FullJump-13-Lab.glb'
def max_delta(r,name):
 a=next(a for a in r.j['animations'] if a['name']==name);a,t,T,R,S,M=r.sample(name,int(np.ceil(dur(r.g,a)*120))+1);ix=[i for k,i in r.names.items() if k.startswith(('Scapula.','Humerus.','Forearm.','Metacarpus.','ForeToe.','Femur.','Tibia.','Metatarsus.','HindToe.'))];d=np.degrees((Rotation.from_quat(R[:-1,ix].reshape(-1,4)).inv()*Rotation.from_quat(R[1:,ix].reshape(-1,4))).magnitude().reshape(len(t)-1,-1));return dict(max=float(d.max()),p99=float(np.quantile(d,.99)),seam=float(d[-1].max()))
class GaitV15(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.raw=Rig(SOURCE);cls.old=Rig('actual-pet-studies/Hohotala-Reduced-half-Lab.glb');cls.gait=Rig(GAIT);cls.jump=Rig(JUMP)
 def test_exact_asset_arrays_and_textures(self):
  for model in (self.gait,self.jump):
   a,b=self.raw.g,model.g;self.assertEqual(a.j['nodes'],b.j['nodes']);self.assertEqual(a.j['materials'],b.j['materials']);self.assertEqual(a.j['textures'],b.j['textures'])
   np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
   for ai,bi in zip(a.j['images'],b.j['images']):
    av,bv=a.j['bufferViews'][ai['bufferView']],b.j['bufferViews'][bi['bufferView']];self.assertEqual(a.raw[av.get('byteOffset',0):av.get('byteOffset',0)+av['byteLength']],b.raw[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])
   for m,n in zip(a.j['meshes'],b.j['meshes']):
    x,y=m['primitives'][0],n['primitives'][0]
    for k in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][k]),b.a(y['attributes'][k]))
    np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
    for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
    self.assertEqual(n['weights'],[0.]*len(n['weights']))
 def test_temporal_smoothness_real_pose(self):
  old=[max_delta(self.old,n) for n in ('walk_lab_fit','run_lab_volume')];new=[max_delta(self.gait,n) for n in ('walk_hyena_v15','run_hyena_v15')]
  self.assertGreater(old[0]['max'],40);self.assertGreater(old[1]['max'],60);self.assertLess(new[0]['max'],6.3);self.assertLess(new[1]['max'],10.4)
  Path('hyena-v15-angular-review.json').write_text(json.dumps(dict(old=old,new=new,jump=max_delta(self.jump,'jump_hyena_full_v15')),indent=2))
 def test_geometry_and_walk_exact_reuse(self):
  a=Rig('actual-pet-studies/Hohotala-Gait-6-Lab.glb');orig,t,T,R,S,M=a.sample('walk_hyena_v15',126);b,s,U,Q,_,_=self.gait.sample('walk_hyena_v15',126);np.testing.assert_array_equal(T,U);np.testing.assert_array_equal(R,Q)
  for k,v in morphs(self.gait,b,s).items():np.testing.assert_allclose(v[:,:14],morphs(a,orig,t)[k][:,:14],atol=1e-6);self.assertFalse(np.any(v[:,14:]))
  rows=[x for x in json.loads(Path('hyena-gait-6-audit.json').read_text()) if x['clip'].startswith('walk')]+[json.loads(Path('hyena-gait-smooth-audit.json').read_text())]+[json.loads(Path('hyena-full-jump-13-audit.json').read_text())]
  for x in rows:
   for v in x['metrics']['geometry']:
    self.assertTrue(v['primaryPass']);self.assertEqual(v['overlap'],0);self.assertTrue(all(.6<=q[0] and q[1]<=1.55 for q in v['regional'].values()))
   self.assertTrue(all(j['reverseFrameCount']==0 for j in x['metrics']['joints']))
 def test_contact_and_endpoints(self):
  rows=[json.loads(Path('hyena-gait-v15-contact.json').read_text())[0],json.loads(Path('hyena-gait-smooth-contact.json').read_text())[0]]
  for j,x in enumerate(rows):
   for v in x['rows']:
    self.assertLess(v['plannedStanceSlipHeightPerSec'],.021);self.assertLess(v['stanceMaxError'],.013);self.assertLess(v['stanceMaxGap'],.027);self.assertAlmostEqual(v['actualAirFraction'],0 if j==0 else .14925373,places=4)
  for c in json.loads(Path('hyena-full-jump-13-audit.json').read_text())['contact']:
   self.assertEqual(c['firstLandingPads'],[0,1,0,1]);self.assertGreater(c['firstHindLandingFrame'],c['firstLandingFrame'])
  for r,n in ((self.gait,'walk_hyena_v15'),(self.gait,'run_hyena_v15'),(self.jump,'jump_hyena_full_v15')):
   a,t,T,R,S,M=r.sample(n,2);np.testing.assert_allclose(T[0],T[-1],atol=1e-6);self.assertLess(float((Rotation.from_quat(R[0]).inv()*Rotation.from_quat(R[-1])).magnitude().max()),1e-5)
   for v in morphs(r,a,t).values():self.assertFalse(np.any(v[:,4]));self.assertFalse(np.any(v[:,7]))
if __name__=='__main__':unittest.main()
