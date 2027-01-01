import test from 'node:test';import assert from 'node:assert/strict';
import {settleStance} from '../../../arena/classic-feet.mjs';
import {riverImpact} from '../../../arena/atmosphere.mjs';
test('lift releases existing stance smoothly, bounded on sharp turns and expires',()=>{
 const anchor={x:3,z:4};
 for(const hz of [30,60,120])for(let i=0;i<hz;i++){const q=settleStance(anchor,3+i/hz*4,4,12,0);assert.equal(q.x,3);assert.equal(q.z,4);}
 const middle=settleStance(anchor,6,4,12,.075);assert.ok(middle.lift>0&&middle.x>3&&middle.x<6);
 assert.equal(settleStance(anchor,6,4,12,.15),null);assert.equal(settleStance(anchor,30,40,12,0),null);assert.deepEqual(anchor,{x:3,z:4});
});
test('river reaction only inside real timed impact and existing capacity, not dry ground or bridge',()=>{
 const f={a:{x:100,y:100},reach:90,cone:true,angle:0,life:.5,max:1,windup:.25};
 const river={stream:()=>({x:120,y:100}),blocked:()=>true,bridges:[]};
 const b={n:0,max:4},put=(slot,...row)=>{assert.ok(row.every(Number.isFinite));slot.n++};
 riverImpact(f,river,put,b);assert.equal(b.n,4);
 for(const [fx,w] of [[{...f,angle:Math.PI},river],[{...f,life:.9},river],[{...f,life:.05},river],[{...f,reach:10},river],[f,{...river,blocked:()=>false}],[f,{...river,bridges:[{x:120,y:100}]}]])riverImpact(fx,w,assert.fail,{n:0,max:10});
});
