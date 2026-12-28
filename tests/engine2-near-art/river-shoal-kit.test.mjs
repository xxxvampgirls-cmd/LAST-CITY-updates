import {test} from 'node:test';import assert from 'node:assert/strict';
import {planShoals,mergeShoals} from './river-shoal-kit.mjs';
const v={S:3000,stream:t=>({x:t,y:t}),bank:(x,z)=>(x-z)/2,land:()=>-6,bridges:[{x:1500,y:1500,c:Math.SQRT1_2,s:-Math.SQRT1_2}]};
const w={river:{blocked:(x,z)=>Math.abs(v.bank(x,z))<38},paths:[[{x:1400,y:1600},{x:1600,y:1400}]],cross:[]};
test('local groups stay in existing blocked river outside approach; deterministic and asymmetric',()=>{
 const a=planShoals(w,v,v.bridges[0]);assert.deepEqual(a,planShoals(w,v,v.bridges[0]));assert.ok(a.length>=12&&a.length<=36);
 assert.ok(new Set(a.map(x=>x.group)).size>=4);
 for(const p of a){assert.ok(Math.hypot(p.x-1500,p.z-1500)<450);assert.ok(p.y<=-.6);assert.ok(p.clear);for(let j=0;j<16;j++)assert.ok(w.river.blocked(p.x+p.radius*Math.cos(j*Math.PI/8),p.z+p.radius*Math.sin(j*Math.PI/8)))}
 assert.notDeepEqual(a.filter(x=>x.side===1).map(x=>x.t),a.filter(x=>x.side===-1).map(x=>x.t));
});
test('no placements when river not blocked; no collision is created',()=>{assert.deepEqual(planShoals({...w,river:{blocked:()=>false}},v,v.bridges[0]),[])});
test('merge transformed source vertices, UVs and normals into one mesh, compact indices',()=>{
 const src={positions:[-1,0,0,1,0,0,0,1,0,0,0,1],normals:[0,1,0,0,1,0,0,1,0,0,1,0],uvs:[0,0,1,0,.5,1,1,1],colors:[.8,.8,.8,1,.8,.8,.8,1,.8,.8,.8,1,.8,.8,.8,1],indices:[0,1,2,1,2,3]};
 const plan=planShoals(w,v,v.bridges[0]).slice(0,3),d=mergeShoals(plan,{crag:{data:src,lods:[[0,1,2]]},basalt:{data:src,lods:[[0,1,2]]},limestone:{data:src,lods:[[0,1,2]]}});
 assert.equal(d.indices.length,9);assert.equal(d.positions.length,27);assert.equal(d.uvs.length,18);assert.ok(d.indices.every(x=>x>=0&&x<9));assert.ok(d.normals.every(Number.isFinite));assert.ok(d.colors.every(Number.isFinite));
});
test('broad route margin has only submerged geometry',()=>{
 const q=planShoals({...w,cross:[[{x:1100,y:1100},{x:1900,y:1900}]]},v,v.bridges[0]);assert.ok(q.length>8);assert.ok(q.some(x=>x.submerged));assert.ok(q.filter(x=>x.submerged).every(x=>x.y+x.height<=-.8));
});
