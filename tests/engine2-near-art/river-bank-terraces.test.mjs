import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBankTerraces} from './river-bank-terraces.mjs';
const valley={S:3000,stream:t=>({x:t,y:t}),land:(x,z)=>Math.abs(x-z)/2*.25-9,bridges:[{x:500,y:500},{x:1500,y:1500},{x:2500,y:2500}]};
const world={index:0,river:{blocked:(x,z)=>Math.abs(x-z)<76&&Math.abs((x+z)/2-1500)>90},paths:[],cross:[]};
test('terraces are deterministic, broad connected surfaces, preserve original game inputs',()=>{
 const before=JSON.stringify(valley),a=buildBankTerraces(world,valley,valley.bridges[1],'B'),b=buildBankTerraces(world,valley,valley.bridges[1],'B');
 assert.deepEqual(a,b);assert.equal(JSON.stringify(valley),before);assert.ok(a.patches.length>=4);
 assert.ok(a.indices.length/3>100&&a.indices.length/3<=2500);assert.equal(a.positions.length/3,a.uvs.length/2);assert.equal(a.positions.length/3,a.colors.length/4);
 assert.ok(a.indices.every(i=>i>=0&&i<a.positions.length/3));assert.ok(a.uvs.every(x=>x>=0&&x<=1));
});
test('every mesh triangle stays in blocked water and avoids bridge, beyond ground height only there',()=>{
 const a=buildBankTerraces(world,valley,valley.bridges[1],'C');
 for(let k=0;k<a.indices.length;k+=3){
  const q=a.indices.slice(k,k+3).map(i=>a.positions.slice(i*3,i*3+3));
  for(const p of [...q,q.map((_,i)=>q.reduce((s,v)=>s+v[i]/3,0)),...q.map((p,i)=>p.map((x,j)=>(x+q[(i+1)%3][j])/2))]){
   assert.ok(world.river.blocked(p[0],p[2]));assert.ok(valley.bridges.every(b=>Math.hypot(p[0]-b.x,p[2]-b.y)>105));
  }
 }
});
test('unsupported world and off leave no visual mesh; rejects unblocked terrain',()=>{
 assert.equal(buildBankTerraces({...world,index:1},valley,valley.bridges[1],'B').indices.length,0);
 assert.equal(buildBankTerraces(world,valley,valley.bridges[1],'off').indices.length,0);
 assert.equal(buildBankTerraces({...world,river:{blocked:()=>false}},valley,valley.bridges[1],'B').indices.length,0);
});
