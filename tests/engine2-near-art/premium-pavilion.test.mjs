import {test} from 'node:test';
import assert from 'node:assert/strict';
import {premiumTowerEaves, premiumPavilionMaterial} from './premium-pavilion.mjs';
test('one sculpted four-corner eave replaces deck, within original static belt/deck envelope',()=>{
 const a=premiumTowerEaves('deck',6,47,43);
 assert.ok(a);
 const upper=premiumTowerEaves('turretCap',5,20,26);assert.ok(upper&&upper.indices.length/3<=96); assert.ok(Math.max(...upper.positions.filter((_,i)=>i%3===1))<=2.500001); assert.equal(premiumTowerEaves('barrel-8',42,6,9),null);
 const rs=[],ys=[];
 for(let k=0;k<a.positions.length;k+=3){rs.push(Math.hypot(a.positions[k],a.positions[k+2]));ys.push(a.positions[k+1]);}
 assert.ok(Math.max(...rs)<=23.500001&&Math.min(...ys)>=-7.500001&&Math.max(...ys)<=3.000001);
 assert.ok(Math.max(...rs)>=23.4&&Math.max(...ys)>=2.99);
 assert.ok(a.indices.length/3<=96);
 assert.ok(a.indices.every(i=>i>=0&&i<a.positions.length/3));
 assert.equal(a.normals.length,a.positions.length);
 assert.equal(a.uvs.length,a.positions.length/3*2);
 for(let i=0;i<a.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...a.normals.slice(i,i+3))-1)<1e-6);
 // Surface triangles and normals must face outward, not the previous inside-normal bug.
 for(let i=0;i<a.indices.length;i+=3){
  const q=[0,1,2].map(j=>a.positions.slice(a.indices[i+j]*3,a.indices[i+j]*3+3));
  const u=q[1].map((x,k)=>x-q[0][k]),v=q[2].map((x,k)=>x-q[0][k]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=a.normals.slice(a.indices[i]*3,a.indices[i]*3+3);
  assert.ok(n.reduce((s,x,k)=>s+x*m[k],0)>0);
 }
});
test('only static deck and belt get architectural material mapping; team and mechanics retained',()=>{
 assert.equal(premiumPavilionMaterial('deck','dark'),'team');
 assert.equal(premiumPavilionMaterial('belt','trim'),'trim');
 assert.equal(premiumPavilionMaterial('armor0','team'),'team');
 assert.equal(premiumPavilionMaterial('turretCap','stone'),'team');
});
