import assert from 'node:assert/strict';
import {fortressPlan, fortressOn} from '../arena/classic-fortress.mjs';
const A=fortressPlan(0), B=fortressPlan(1);
assert.equal(fortressOn(0,new URLSearchParams()),true);
assert.equal(fortressOn(0,new URLSearchParams('fortress=off')),false);
assert.equal(fortressOn(0,new URLSearchParams('battleground=off')),false);
assert.equal(fortressOn(0,new URLSearchParams('battleground=pilot')),false);
for(let i=1;i<5;i++)assert.equal(fortressOn(i,new URLSearchParams()),false);
assert.equal(A.forms.length,5); assert.equal(B.forms.length,5);
assert.ok(B.crest>A.crest+8,'Different landmarks, not a recolor');
assert.notDeepEqual(A.forms.map(o=>o.positions.length),B.forms.map(o=>o.positions.length));
for(const p of [A,B]){
 let n=0,peak=0;
 for(const {positions,indices,colors,anchor} of p.forms){
  assert.equal(colors.length,positions.length/3*4);
  assert.ok(positions.every(Number.isFinite));
  assert.ok(indices.every(x=>Number.isInteger(x)&&x>=0&&3*x+2<positions.length));
  assert.ok(colors.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  n+=indices.length/3;
  for(let i=0;i<positions.length;i+=3){
   const [x,u,z]=positions.slice(i,i+3).map((v,k)=>v+anchor[k]);
   assert.ok(Math.hypot(x,z)<=96.04,'No landmark geometry outside an intact keep collider');
   assert.ok(u>=-1&&u<=p.crest,'Valid foundation and crest');
   peak=Math.max(peak,u);
  }
 }
 assert.ok(n>420&&n<4000,'Geometry budget');
 assert.ok(p.crest-peak<18,'Core is visually connected to the silhouette');
 console.log(p.name,n,peak);
}
