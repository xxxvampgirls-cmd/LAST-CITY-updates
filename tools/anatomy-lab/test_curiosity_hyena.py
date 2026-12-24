import unittest, json
from pathlib import Path
import numpy as np
from donor_motion import Rig,Rotation
from foreleg_constraint import chain_info
from hyena_transfer import SOURCE
from husky_adaptive import morphs
class LabV14(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.wolf=Rig('Volchok-Anatomy-v4-Review.glb');cls.curious=Rig('Volchok-Curious-Lab.glb');cls.hyena=Rig(SOURCE);cls.fit=Rig('actual-pet-studies/Hohotala-Reduced-half-Lab.glb')
 def geometry_equal(self,a,b):
  self.assertEqual(a.j['nodes'],b.j['nodes'])
  self.assertEqual(a.j['materials'],b.j['materials']);self.assertEqual(a.j['textures'],b.j['textures'])
  for ai,bi in zip(a.j['images'],b.j['images']):
   av,bv=a.j['bufferViews'][ai['bufferView']],b.j['bufferViews'][bi['bufferView']]
   self.assertEqual(a.raw[av.get('byteOffset',0):av.get('byteOffset',0)+av['byteLength']],b.raw[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])
  np.testing.assert_array_equal(a.a(a.j['skins'][0]['inverseBindMatrices']),b.a(b.j['skins'][0]['inverseBindMatrices']))
  for m,n in zip(a.j['meshes'],b.j['meshes']):
   x,y=m['primitives'][0],n['primitives'][0];self.assertEqual(m['extras']['targetNames'],n['extras']['targetNames'][:len(m['weights'])])
   for k in x['attributes']:np.testing.assert_array_equal(a.a(x['attributes'][k]),b.a(y['attributes'][k]))
   np.testing.assert_array_equal(a.a(x['indices']),b.a(y['indices']))
   for u,v in zip(x['targets'],y['targets']):np.testing.assert_array_equal(a.a(u['POSITION']),b.a(v['POSITION']))
 def test_wolf_geometry_and_contact(self):
  self.geometry_equal(self.wolf.g,self.curious.g);a=json.loads(Path('curiosity-studies/audit.json').read_text());c=json.loads(Path('curiosity-studies/contact.json').read_text())
  self.assertTrue(a['technicalPass']);self.assertEqual(a['sha256'],self.curious.g.sha256);self.assertTrue(all(not x['regionalWarnings'] for x in a['clips']))
  for x in c:
   for q in x['rows']:
    self.assertLess(q['groundedXZDriftMax'],.026);self.assertLess(q['groundedMaxHeight'],.021);self.assertGreater(q['liftMax'],.17);self.assertEqual(q['liftedSamples'],q['centroidInsideCount'])
 def test_wolf_endpoints_face_and_anatomy(self):
  _,_,T,R,_,_=self.wolf.sample('idle',2)
  for x in self.curious.j['animations']:
   a,t,U,Q,S,M=self.curious.sample(x['name'],337)
   for k in [0,-1]:
    np.testing.assert_allclose(U[k],T[0],atol=1e-6);self.assertLess(float((Rotation.from_quat(Q[k]).inv()*Rotation.from_quat(R[0])).magnitude().max()),1e-5)
   for v in morphs(self.curious,a,t).values():self.assertEqual(float(abs(v[:,4]).max()),0.)
   for side in ['L','R']:
    ix=[self.curious.names[k+'.'+side] for k in ['Scapula','Humerus','Forearm','Metacarpus','ForeToe']]
    self.assertGreater(float(np.min([chain_info(m[ix,:3,3])[1][1] for m in M])),0)
 def test_second_species_original_geometry_and_timing(self):
  self.geometry_equal(self.hyena.g,self.fit.g)
  self.assertEqual(len(self.fit.j['meshes'][0]['weights']),22)
  self.assertTrue(all(m['weights']==[0.]*22 for m in self.fit.j['meshes']))
  for old,new in [('walk','walk_lab_fit'),('run','run_lab_volume'),('jump','jump_lab_volume'),('land','land_lab_volume')]:
   a,t,T,R,S,M=self.hyena.sample(old,121);b,s,U,Q,_,_=self.fit.sample(old,121);np.testing.assert_allclose(t,s,atol=1e-6);np.testing.assert_allclose(T,U,atol=1e-6);self.assertLess(float((Rotation.from_quat(Q.reshape(-1,4)).inv()*Rotation.from_quat(R.reshape(-1,4))).magnitude().max()),1e-5)
   for v in morphs(self.fit,b,s).values():self.assertEqual(float(abs(v[:,8:]).max()),0.)
   b,s,U,Q,_,_=self.fit.sample(new,121);np.testing.assert_allclose(t,s,atol=1e-6)
   for v in morphs(self.fit,b,s).values():self.assertEqual(float(abs(v[:,4]).max()),0.);self.assertEqual(float(abs(v[:,7]).max()),0.)
   np.testing.assert_allclose(T[:,:,0],U[:,:,0],atol=1e-5);np.testing.assert_allclose(T[:,:,2],U[:,:,2],atol=1e-5)
 def test_hyena_selected_candidate_metrics(self):
  rows=json.loads(Path('hyena-reduced-half-audit.json').read_text());walk=next(x for x in json.loads(Path('hyena-volume-audit.json').read_text()) if x['clip']=='walk_lab_fit');rows.append(walk)
  for x in rows:
   for a in x['metrics']['geometry']:
    self.assertTrue(a['primaryPass']);self.assertEqual(a['overlap'],0);self.assertTrue(all(.60<=v[0] and v[1]<=1.55 for v in a['regional'].values()))
   self.assertTrue(all(s['reverseFrameCount']==0 for s in x['metrics']['joints']))
  # Reducing the morph keys changed none of the walk's skeleton or active face shape weights.
  w=Rig('actual-pet-studies/Hohotala-Volume-Lab.glb');a,t,T,R,_,_=w.sample('walk_lab_fit',126);b,s,U,Q,_,_=self.fit.sample('walk_lab_fit',126);np.testing.assert_array_equal(T,U);np.testing.assert_array_equal(R,Q)
  for k,v in morphs(self.fit,b,s).items():np.testing.assert_allclose(v[:,:8],morphs(w,a,t)[k][:,:8],atol=1e-6);self.assertEqual(float(abs(v[:,8:]).max()),0.)
if __name__=='__main__':unittest.main()
