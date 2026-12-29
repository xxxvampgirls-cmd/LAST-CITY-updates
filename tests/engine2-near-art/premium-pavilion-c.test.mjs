import {test} from 'node:test';
import assert from 'node:assert/strict';
import {premiumTowerCrown,compactCrownPart} from './premium-pavilion-c.mjs';
test('a broad Japanese roof crown stays within existing tower footprint and crystal height, using exactly old cap triangle budget',()=>{
 const a=premiumTowerCrown(5,20,26);
 assert.equal((a.roofIndices.length+a.trimIndices.length)/3,96);
 assert.ok(a.trimIndices.length>0&&a.roofIndices.length>0);
 const rr=[],ys=[];
 for(let i=0;i<a.positions.length;i+=3){rr.push(Math.hypot(a.positions[i],a.positions[i+2]));ys.push(a.positions[i+1]);}
 assert.ok(Math.max(...rr)>22&&Math.max(...rr)<=29);
 // Original pivot y43, cap center y18; crystal at y76. Keep roof below it.
 assert.ok(Math.min(...ys)>=1&&Math.max(...ys)<=10.1);
 assert.ok(Math.max(...ys)>=9);
 for(let i=0;i<a.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...a.normals.slice(i,i+3))-1)<1e-6);
 for(const ids of [a.roofIndices,a.trimIndices])for(let i=0;i<ids.length;i+=3){
  const q=[0,1,2].map(j=>a.positions.slice(ids[i+j]*3,ids[i+j]*3+3)),u=q[1].map((x,k)=>x-q[0][k]),v=q[2].map((x,k)=>x-q[0][k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=a.normals.slice(ids[i]*3,ids[i]*3+3);
  assert.ok(n.reduce((s,x,k)=>s+x*m[k],0)>0);
 }
});

test('compacts each material part without unreferenced buffer vertices',()=>{const q=premiumTowerCrown(5,20,26),a=compactCrownPart(q,q.roofIndices),b=compactCrownPart(q,q.trimIndices);for(const p of [a,b]){assert.equal(new Set(p.indices).size,p.positions.length/3); assert.ok(p.indices.every(i=>i<p.positions.length/3));}assert.equal((a.indices.length+b.indices.length)/3,96);assert.ok((a.positions.length+b.positions.length)/3<=100);});
