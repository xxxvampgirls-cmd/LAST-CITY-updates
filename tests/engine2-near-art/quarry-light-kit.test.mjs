import {test} from 'node:test';import assert from 'node:assert/strict';
import {lampPanelMatrix,appendVisibleLampMatrices,quarryPoolEntries} from './quarry-light-kit.mjs';
test('panel matrix exactly matches the landmark mesh transform and source bounds',()=>{
 const info={cx:.1,cz:-.2,minY:0,h:2.47,radius:.71},p={x:1500,y:23,z:2100,height:22.4,radius:6.2,squash:.88,angle:2.3,kind:'lamp'};
 const m=lampPanelMatrix(info,p),source=[.31,1.6,-.27],sx=p.radius/info.radius,sz=sx*p.squash,sy=p.height/info.h,c=Math.cos(p.angle),s=Math.sin(p.angle);
 const x=(source[0]-info.cx)*sx,z=(source[2]-info.cz)*sz;const target=[p.x+x*c+z*s,p.y+source[1]*sy,p.z-x*s+z*c];
 const actual=[source[0]*m[0]+source[2]*m[8]+m[12],source[1]*m[5]+m[13],source[0]*m[2]+source[2]*m[10]+m[14]];assert.ok(actual.every((x,i)=>Math.abs(x-target[i])<1e-8));
});
test('append visible lamp glow matrices without mutating original geometry or original matrix data',()=>{
 const base={matrix:Array.from({length:16},(_,i)=>i)},extra=[{x:5,z:0,height:20,radius:5,matrix:Array(16).fill(9)},{x:500,z:0,height:20,radius:5,matrix:Array(16).fill(8)}];
 const out=new Float32Array(64),n=appendVisibleLampMatrices(out,[base],extra,{cx:0,cy:0,width:100,height:100,ca:1,sa:0,s:1,c:0});
 assert.equal(n,2);assert.deepEqual(Array.from(out.slice(0,16)),base.matrix);assert.deepEqual(Array.from(out.slice(16,32)),extra[0].matrix);assert.equal(out[32],0);
});
test('pool entries are only synthetic visual lamp centers, not layout mutations',()=>{
 const a=[{x:1,z:2,kind:'lamp'},{x:2,z:3,kind:'ore'}],p=quarryPoolEntries(a);assert.deepEqual(p,[{asset:'lantern',x:1,y:2}]);assert.equal(a.length,2);
});
test('elevated quarry lamps request a bounded broad local pool only for their synthetic entries',()=>{
 const p=quarryPoolEntries([{kind:'lamp',x:3,z:4,poolRadius:60.8},{kind:'lamp',x:5,z:6,poolRadius:100}]);
 assert.equal(p[0].lightRadius,60.8);assert.equal(p[1].lightRadius,64);
});
