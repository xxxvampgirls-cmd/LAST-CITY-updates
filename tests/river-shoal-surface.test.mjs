import test from 'node:test';
import assert from 'node:assert/strict';
import * as a from '../arena/atmosphere.mjs';
test('surface sampler uses actual triangulated slope and fails closed outside',()=>{
 assert.equal(typeof a.createRiverSurfaceLookup,'function');
 const f=a.createRiverSurfaceLookup([0,0,0, 10,5,0, 0,10,10, 10,15,10],[0,1,2,1,3,2]);
 assert.ok(Math.abs(f(2,4)-5)<1e-8);assert.ok(Math.abs(f(8,8)-12)<1e-8);assert.equal(f(-1,2),null);
});
test('refined shoal body and tail intersect queried water; legacy untouched',()=>{
 const river={stream:u=>({x:u,y:u}),blocked:()=>true,bridges:[]},w={size:3000,river},v={cam:{x:900,y:900},cw:832,scale:1,player:{x:900,y:900,hp:1},combatFx:[]};
 for(const [mode,surface] of [['old',null],['new',(x,z)=>.01*x+.02*z-25]]){
  const blue={n:0,max:64},sparks={n:0,max:32},rows=[];a.shoalFrame(v,w,120,(b,x,y,z,sx,sy,sz)=>{b.n++;if(b===blue)rows.push({x,y,z,sx,sy,sz})},blue,sparks,true,surface);
  assert.ok(rows.length>=2);for(const q of rows)assert.ok(Math.abs(q.y-(surface?surface(q.x,q.z)+(q.sx===3.1?.04:.02):q.sx===3.1?.32:.3))<1e-8,mode);
 }
 const pool={n:0,max:64};a.shoalFrame(v,w,120,(b)=>b.n++,pool,{n:0,max:32},true,()=>null);assert.equal(pool.n,0);
});
test('third-person fish use public local player focus; overview/invalid player not overridden',()=>{
 const v={cam:{x:300,y:500},thirdPerson:{},player:{x:900,y:1000,hp:1},cw:832,scale:.4,combatFx:[]};
 assert.equal(typeof a.refinedShoalView,'function');assert.deepEqual(a.refinedShoalView(v).cam,{x:900,y:1000});assert.equal(a.refinedShoalView({...v,thirdPerson:null}).cam,v.cam);
 assert.equal(a.refinedShoalView({...v,player:{x:0,y:0,hp:0}}).cam,v.cam);
});

