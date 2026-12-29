import test from 'node:test';import assert from 'node:assert/strict';
import {partitionPerspectiveLod,copyCohortMatrices} from './nature-perspective-lod.mjs';
const a=(x,h)=>({x,y:0,renderGround:0,renderHeight:h,renderRadius:h*.4});
test('far-only LOD protects near models and overhead, applies hysteresis',()=>{
 const items=[a(50,60),a(500,45),a(950,40),a(1500,45)],cam={x:0,y:25,z:0,focal:500},state=new WeakMap();
 let p=partitionPerspectiveLod(items,cam,0,state,36);
 assert.deepEqual(p.near,[0,1]);assert.deepEqual(p.far,[2,3]);
 assert.deepEqual(partitionPerspectiveLod(items,null,0,state,36),{near:[0,1,2,3],far:[]});
 assert.deepEqual(partitionPerspectiveLod(items,cam,2,state,36),{near:[0,1,2,3],far:[]});
 const boundary=a(640,45);const p1=partitionPerspectiveLod([boundary],cam,0,state,36);assert.deepEqual(p1.far,[]);boundary.x=740;const p2=partitionPerspectiveLod([boundary],cam,0,state,36);assert.deepEqual(p2.far,[0]);boundary.x=650;assert.deepEqual(partitionPerspectiveLod([boundary],cam,0,state,36).far,[0]);boundary.x=500;assert.deepEqual(partitionPerspectiveLod([boundary],cam,0,state,36).near,[0]);
});
test('exact matrices copied after wind for disjoint cohorts',()=>{
 const m=Float32Array.from({length:64},(_,i)=>i+.25),near=new Float32Array(64),far=new Float32Array(64);
 copyCohortMatrices(m,{near:[0,3],far:[1,2]},near,far);
 assert.deepEqual([...near.slice(0,32)],[...m.slice(0,16),...m.slice(48,64)]);
 assert.deepEqual([...far.slice(0,32)],[...m.slice(16,48)]);
});
