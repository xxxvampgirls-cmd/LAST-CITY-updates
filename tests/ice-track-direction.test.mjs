import test from 'node:test';import assert from 'node:assert/strict';
import * as M from '../arena/classic-snow-tracks.mjs';
test('texture top (boot toes and paw toes at local negative Z) points in every direction of travel',()=>{
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,.74,2.39]){
   const s={x:31,y:44,yaw,width:8,length:13},m=M.snowTrackMatrix(s,()=>3),ux=Math.cos(yaw),uy=Math.sin(yaw);
   const dx=-m[8],dy=-m[10];assert.ok(dx*ux+dy*uy>s.length-.00001);
   assert.ok(Math.abs(dx*uy-dy*ux)<1e-8);
   assert.ok(m[0]*m[10]-m[2]*m[8]>0,'no reflected coordinate basis');
 }
});
test('toe and heel follow real terrain slope and track remains aligned with actual motion',()=>{
 const slope=(x,y)=>x*.2-y*.1;const z={x:10,y:20,yaw:0,width:8,length:13},m=M.snowTrackMatrix(z,slope);
 assert.ok(m[9]<0);assert.ok(Math.abs((-m[9])-(slope(16.5,20)-slope(3.5,20)))<1e-8);
 const ledger=M.createTrackLedger();ledger.step([{id:1,kind:'hero',x:0,y:0}],0,()=> 'snow');ledger.step([{id:1,kind:'hero',x:28,y:0}],.1,()=> 'snow');assert.equal(ledger.visible(.1)[0].yaw,0);
});
