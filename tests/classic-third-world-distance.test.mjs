import test from 'node:test';
import assert from 'node:assert/strict';
import {selectDistantInstances,compactDistantGeometry} from '../arena/third-world-distance.mjs';
const pose={eye:{x:0,y:0,z:50},forward:{x:1,y:0,z:0},right:{x:0,y:1,z:0},up:{x:0,y:0,z:1},fov:1,far:1350};
const item=(x,y)=>({x,y,renderHeight:100,renderRadius:45,renderGround:0,matrix:new Float32Array(16)});
test('far scenery respects real view cone and never duplicates near or ghost source',()=>{
 const near=item(700,0),behind=item(-1200,0),off=item(1200,1800),far=item(1800,80),edge=item(1400,800);
 assert.deepEqual(selectDistantInstances([near,behind,off,far,edge],new Set([near]),pose,1.5,4800,50,1000),[edge,far]);
});
test('triangle cap and disabled view bound allocations and prefer closer candidates',()=>{
 const a=item(2100,0),b=item(900,0),c=item(1500,0),d=item(5300,0);
 assert.deepEqual(selectDistantInstances([a,b,c,d],new Set(),pose,1,4800,100,200),[b,c]);
 assert.deepEqual(selectDistantInstances([a],new Set(),null,1,4800,100,200),[]);
});
test('compact exact selected index topology and attributes, not a changed model',()=>{
 const data={positions:[0,0,0,1,0,0,2,0,0,3,0,0],normals:[0,1,0,0,1,0,0,1,0,0,1,0],uvs:[0,0,1,0,0,1,1,1],colors:[1,0,0,1,0,1,0,1,0,0,1,1,1,1,1,1]};
 const g=compactDistantGeometry(data,[3,1,3]);
 assert.deepEqual(g.indices,[0,1,0]);assert.deepEqual(g.positions,[3,0,0,1,0,0]);assert.deepEqual(g.uvs,[1,1,1,0]);assert.deepEqual(g.colors,[1,1,1,1,0,1,0,1]);
});
