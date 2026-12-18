import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {bindPersonality,castPersonality,samplePersonality} from '../arena/classic-personality.mjs';
assert.equal(castPersonality.length,10);
const samples=(id,mode,phase)=>[...samplePersonality(id,{mode,phase})];
for(const mode of ['idle','walk','attack']){
 const t=mode==='idle'?2.51:mode==='walk'?.25:.45;
 const signatures=castPersonality.map((_,id)=>samples(id,mode,mode==='idle'?2.83-id*.29:t).join(','));
 assert.equal(new Set(signatures).size,10,mode+' must have ten distinct motion vectors');
}
for(let id=0;id<10;id++){
 assert(samples(id,'attack',0).every(v=>v===0));
 assert(samples(id,'attack',1).every(v=>v===0));
 assert.deepEqual(samples(id,'walk',0),samples(id,'walk',1));
 const hits=[0,1,2].map(variant=>[...samplePersonality(id,{mode:'attack',phase:.55,variant})].join(','));
 assert.equal(new Set(hits).size,3);
 for(let i=0;i<=120;i++)for(const mode of ['idle','walk','attack']){
  const values=samples(id,mode,mode==='idle'?i/10:i/120);
  assert(values.every(x=>Number.isFinite(x)&&Math.abs(x)<.35));
 }
}
if(process.env.BABYLON_JS){
 const B=createRequire(import.meta.url)(process.env.BABYLON_JS);
 const e=new B.NullEngine(),s=new B.Scene(e),sk=new B.Skeleton('audit','audit',s);
 const bones=Array.from({length:17},(_,i)=>new B.Bone('joint'+i,sk,null,B.Matrix.Identity()));
 const layer=bindPersonality(B,bones);
 for(let id=0;id<10;id++){
  const baseline=B.Quaternion.RotationYawPitchRoll(.13,-.07,.04);
  for(const b of bones)b.rotationQuaternion=baseline.clone();
  const state={mode:'attack',phase:.43,variant:1};
  layer.apply(id,state);assert(Math.abs(B.Quaternion.Dot(bones[2].rotationQuaternion,baseline))<.99999);
  const once=bones[2].rotationQuaternion.clone();
  layer.apply(id,state);assert(Math.abs(B.Quaternion.Dot(bones[2].rotationQuaternion,once))>.99999);
  layer.restore();assert(bones.every(b=>Math.abs(B.Quaternion.Dot(b.rotationQuaternion,baseline))>.99999));
 }
 s.dispose();e.dispose();
}
console.log('Classic cast: unique idle / gait / strike signatures, bounded joints, 3 strike variants and reversible quaternion layering passed');
