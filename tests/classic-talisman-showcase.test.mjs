import test from 'node:test';
import assert from 'node:assert/strict';
import {sealStyle,sealPose} from '../arena/classic-talisman-showcase.mjs';
test('three distinct earned visual styles, no fallback for unknown',()=>{
 const styles=['common','rare','legendary'].map(sealStyle);
 assert.equal(new Set(styles.map(x=>x.motif)).size,3);
 assert.equal(new Set(styles.map(x=>x.paper)).size,3);
 for(const key of ['',null,'unowned','__proto__'])assert.equal(sealStyle(key),null);
});
test('same scale and static reduced motion across variants',()=>{
 const a=sealPose(0,true),b=sealPose(120,true);
 assert.deepEqual(a,b); assert.equal(a.bob,0); assert.equal(a.tilt,0);
 for(let i=0;i<100;i++){const p=sealPose(i*.13,false);assert.ok(Math.abs(p.bob)<=.08&&Math.abs(p.tilt)<=.10)}
});
