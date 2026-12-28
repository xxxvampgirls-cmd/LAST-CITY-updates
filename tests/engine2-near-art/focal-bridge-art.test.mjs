import {test} from 'node:test';import assert from 'node:assert/strict';
import {buildFocalField,woodDeckArt,reedSilhouette} from './focal-bridge-art.mjs';
import {battlegroundBridge} from './classic-battleground-audit-original.mjs';
test('focal depth reflects actual water/terrain height, untouched outside local mask',()=>{
 const p=[1500,0,1500,1505,4,1495,2000,0,2000],v={land:(x,y)=>x===1500?-7:x===1505?3:-10};
 const q=buildFocalField(p,v,{x:1500,y:1500},[{x:1507,y:1502,r:6}]);
 assert.equal(q.length,12);assert.ok(q[0]>q[4]);assert.equal(q[1],1);assert.equal(q[9],0);assert.ok([...q].every(Number.isFinite));assert.ok(q[3]>0);
});
test('only deck color/UV changed, geometry and original input exact; one plank across each row',()=>{
 const b={x:1500,y:1500,c:1,s:0},g=battlegroundBridge({height:()=>0},b),original=JSON.stringify(g),q=woodDeckArt(g,b);
 assert.equal(JSON.stringify(g),original);assert.deepEqual(q.positions,g.positions);assert.deepEqual(q.indices,g.indices);
 assert.equal(q.uvs.length,g.positions.length/3*2);assert.ok(q.uvs.every(x=>x>=0&&x<=1));assert.equal(q.colors.length,g.colors.length);
 assert.notDeepEqual(q.colors.slice(0,48),g.colors.slice(0,48));assert.deepEqual(q.colors.slice(48*4,88*4),g.colors.slice(48*4,88*4));
});
test('reed card narrower without height or topology drift',()=>{
 const g={positions:[-1,0,0,1,2,0,0,0,-1,0,2,1],indices:[0,1,2,0,2,3],normals:[0,0,1,0,0,1,1,0,0,1,0,0],colors:[1],uvs:[0,1]};
 const q=reedSilhouette(g,0,0);assert.equal(q.positions[1],g.positions[1]);assert.equal(q.positions[4],g.positions[4]);assert.ok(Math.abs(q.positions[0])<1);assert.deepEqual(q.indices,g.indices);assert.deepEqual(q.uvs,g.uvs);
});
