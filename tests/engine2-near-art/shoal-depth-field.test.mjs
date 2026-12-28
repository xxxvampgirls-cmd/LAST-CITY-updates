import {test} from 'node:test';import assert from 'node:assert/strict';
import {applyShoalDepth} from './shoal-depth-field.mjs';
test('submerged top reduces actual depth only near real rock, preserves outer field',()=>{
 const p=[1500,-.85,1500,1530,-.85,1530,1900,-.85,1900],field=new Float32Array([.9,1,0,0,.9,1,0,0,.9,0,0,0]);
 const s=[{x:1500,z:1500,y:-8,height:6.6,radius:12,squash:.8,angle:0}];
 const q=applyShoalDepth(p,field,s);assert.ok(q[0]<.12);assert.ok(q[3]>.8);assert.deepEqual([...q.slice(4)],[...field.slice(4)]);assert.equal(field[0],Math.fround(.9));
});
