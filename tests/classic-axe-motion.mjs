import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {bindCast,impactDelay,motionProfile} from '../arena/classic-motion.mjs';

const B=createRequire(import.meta.url)(process.env.CLASSIC_BABYLON||'babylonjs');
const packed=readFileSync(new URL('../arena/classic-ual.bin',import.meta.url));
const bytes=packed.readUInt32LE(0);
const lib={clips:JSON.parse(packed.toString('utf8',4,bytes+4)),data:new Int16Array(Uint8Array.from(packed.subarray(bytes+4)).buffer)};
const names=['Sword_Heavy_A','Sword_Heavy_C','Sword_Heavy_D','Sword_GroundPound_RM','Sword_Block'];
function motionSpread(group) {
 const amplitudes=group.targetedAnimations.filter(({animation})=>animation.targetProperty==='rotationQuaternion').map(({animation,target})=>{
  const keys=animation.getKeys(),first=keys[0].value;
  return [target.name,Math.max(...keys.map(({value})=>2*Math.acos(Math.min(1,Math.abs(B.Quaternion.Dot(first,value))))))];
 });
 return {arms:Math.max(...amplitudes.filter(([n])=>/shoulder|elbow/.test(n)).map(v=>v[1])),legs:Math.max(...amplitudes.filter(([n])=>/hip|knee|foot/.test(n)).map(v=>v[1]))};
}
function makeCast(scene,file){
 const model={skeletons:[],animationGroups:[],meshes:[B.MeshBuilder.CreateBox(file,{size:1},scene)]};
 bindCast(B,scene,model,new B.Vector3(-.5,-.5,-.5),new B.Vector3(.5,.5,.5),lib,file);
 return new Map(model.animationGroups.map(g=>[g.name,g]));
}
test('five axe Ninja groups articulate arms and legs without changing clip IDs, duration or another hero',()=>{
 const engine=new B.NullEngine(); const scene=new B.Scene(engine);
 try{
  const axe=makeCast(scene,'mayk'),other=makeCast(scene,'krayn');
  for(const name of names){
   const g=axe.get(name),span=lib.clips[name][2]-lib.clips[name][1],v=motionSpread(g);
   assert.deepEqual([g.from,g.to],[0,span],name);
   assert.ok(v.arms>.22&&v.legs>.10,name+' has a frozen arm or leg chain: '+JSON.stringify(v));
   const o=motionSpread(other.get(name));assert.ok(o.arms<.002&&o.legs<.002,name+' must be scoped to axe Ninja');
   for(const {animation} of g.targetedAnimations)assert.ok(animation.getKeys().every(k=>k.value.asArray().every(Number.isFinite)));
  }
  assert.deepEqual(motionProfile(1).strikes,['Sword_Attack_Standing','Sword_Heavy_A','Sword_Heavy_C']);
  assert.equal(impactDelay({team:0,i:1,sequence:2,period:1}),.773);
 } finally {scene.dispose();engine.dispose();}
});
