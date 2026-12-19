import assert from 'node:assert/strict';
import {test} from 'node:test';
import {forgeNinjaAxeGeometry,NINJA_AXE_EDGE} from '../arena/classic-ninja-forged-axe.mjs';

test('Ninja crescent is a compact indexed prop with a consistent forged bevel and wrist shaft',()=>{
 const {positions,normals,colors,indices}=forgeNinjaAxeGeometry();
 assert.ok(positions.length&&positions.length===normals.length);
 assert.equal(colors.length,positions.length/3*4);
 assert.ok(indices.length>420&&indices.length<3900);
 assert.ok(indices.length>positions.length/3);
 for(let i=0;i<positions.length;i+=3){
  assert.ok(positions.slice(i,i+3).every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(...normals.slice(i,i+3))-1)<1e-5);
 }
 for(let i=0;i<indices.length;i+=3){
  assert.ok(Math.max(...indices.slice(i,i+3))<positions.length/3);
  assert.equal(new Set(indices.slice(i,i+3)).size,3);
 }
 assert.ok(Math.max(...positions.filter((_,i)=>i%3===1))<.5);
 assert.ok(Math.min(...positions.filter((_,i)=>i%3===1))>-.31);
 for(const socket of Object.values(NINJA_AXE_EDGE)){
  assert.ok(Array.from({length:positions.length/3},(_,n)=>n*3).some(i=>socket.every((v,k)=>Math.abs(v-positions[i+k])<.016)));
 }
 assert.ok(Math.abs(NINJA_AXE_EDGE.tip[2]-NINJA_AXE_EDGE.heel[2])>.06);
});
