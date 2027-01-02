import test from 'node:test';
import assert from 'node:assert/strict';
import * as lib from '../../../arena/classic-pose-batch.mjs';
const D=(y,vy=0,life=1.6,size=8)=>({contactSize:size,life,vx:4,vy,vz:3,m:{position:{x:0,y,z:0},rotation:{x:0,z:0},scaling:{setAll(n){this.n=n}}}});
test('rotated cube support matches analytic flat and slope',()=>{
 assert.equal(typeof lib.jungleFragmentGroundSupport,'function');
 const s=lib.jungleFragmentGroundSupport;
 assert.ok(Math.abs(s(0,0,0,0,4,()=>0)-4)<1e-8);
 assert.ok(Math.abs(s(0,0,0,Math.PI/4,4,()=>0)-Math.sqrt(32))<1e-8);
 assert.ok(Math.abs(s(0,0,0,0,4,x=>x*.5)-6)<1e-8);
});
test('airborne retains initial ballistic and spin trajectory',()=>{
 const d=D(100,30);
 lib.stepJungleFragmentContact(d,1/60,()=>0);
 assert.equal(d.grounded,undefined);assert.ok(Math.abs(d.vy-(30-130/60))<1e-8);
 assert.ok(Math.abs(d.m.position.y-(100+d.vy/60))<1e-8);
 assert.equal(d.m.rotation.x,4/60);assert.equal(d.m.rotation.z,3/60);
});
test('grounded fragment stops sliding and follows shrinking support',()=>{
 const d=D(4,-20,0.5,8),h=(x,z)=>.1*x-.03*z;
 lib.stepJungleFragmentContact(d,1/60,h);assert.equal(d.grounded,true);
 assert.deepEqual([d.vx,d.vy,d.vz],[0,0,0]);
 const p={...d.m.position},r={...d.m.rotation};
 for(let i=0;i<23;i++)lib.stepJungleFragmentContact(d,1/60,h);
 assert.deepEqual([d.m.position.x,d.m.position.z],[p.x,p.z]);assert.deepEqual(d.m.rotation,r);
 const half=d.contactSize*Math.max(.01,d.life/.4)/2;
 assert.ok(Math.abs(d.m.position.y-lib.jungleFragmentGroundSupport(p.x,p.z,r.x,r.z,half,h)-.02)<1e-8);
});
