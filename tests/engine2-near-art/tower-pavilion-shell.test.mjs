import test from 'node:test';import assert from 'node:assert/strict';
import {pavilionShell,staticPavilionMaterial} from './tower-pavilion-shell.mjs';
const specs=[['foot',6,49,58],['plinth',5,48,54],['body',26,31,44],['belt',5,43,39],['deck',6,47,43]];
test('decorative lower architecture only; exact original envelope, closed mesh, finite outward normals',()=>{
 for(const [key,h,top,bottom] of specs){
  const a=pavilionShell(key,h,top,bottom);
  assert.ok(a.indices.length/3<=550&&a.indices.length/3>=96);
  const ys=a.positions.filter((_,i)=>i%3===1),rr=a.positions.filter((_,i)=>i%3===0);
  assert.equal(Math.max(...ys),h/2);assert.equal(Math.min(...ys),-h/2);
  assert.ok(Math.abs(Math.max(...rr)-Math.max(top,bottom)/2)<1e-6);
  assert.ok(a.indices.every(i=>i>=0&&i<a.positions.length/3));
  assert.equal(a.positions.length,a.normals.length);assert.equal(a.uvs.length/2,a.positions.length/3);
  assert.ok(a.uvs.every(u=>u>=0&&u<=1));
  for(let i=0;i<a.positions.length;i+=3){const n=a.normals.slice(i,i+3),p=a.positions.slice(i,i+3);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-6);assert.ok(n[0]*p[0]+n[2]*p[2]>=-1e-6)}
 }
 for(const n of ['base','turretArmor','barrel','lamp','armor0','gem','upgradeRing'])assert.equal(pavilionShell(n,4,6,6),null);
});
test('materials are selected only on architectural shell and static trim',()=>{
 assert.equal(staticPavilionMaterial('foot','dark','B'),'stone');
 assert.equal(staticPavilionMaterial('plinth','edge','B'),'dark');
 assert.equal(staticPavilionMaterial('armor1','edge','C'),'stone');
 assert.equal(staticPavilionMaterial('armor0','team','C'),'team');
 assert.equal(staticPavilionMaterial('bolt11','edge','C'),'trim');
 for(const n of ['barrel','bearing','turretArmor','muzzle','ring0','flash','lamp','upgradePlate21'])assert.equal(staticPavilionMaterial(n,'edge','C'),'edge');
 assert.equal(staticPavilionMaterial('foot','dark','off'),'dark');
});
test('all nondegenerate triangles have outward winding matching authored normals',()=>{
 for(const [key,h,top,bottom] of specs){
  const a=pavilionShell(key,h,top,bottom);
  for(let i=0;i<a.indices.length;i+=3){
   const ids=a.indices.slice(i,i+3),pts=ids.map(j=>a.positions.slice(3*j,3*j+3)),ns=ids.map(j=>a.normals.slice(3*j,3*j+3)),u=pts[1].map((x,j)=>x-pts[0][j]),v=pts[2].map((x,j)=>x-pts[0][j]);
   const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],avg=ns[0].map((x,j)=>x+ns[1][j]+ns[2][j]);
   assert.ok(cross.reduce((s,x,j)=>s+x*avg[j],0)>0,key+' face '+i/3);
  }
 }
});
