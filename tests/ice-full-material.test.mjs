import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../arena/ice-surface.mjs';
const w={size:3000,paths:[[{x:0,y:100},{x:3000,y:100}]],cross:[],ice:{land:(x,y)=>x>1000?x*.5:0}};
test('full-map material fields distinguish an off-base lane, snow field and actual slope',()=>{
 const plan=m.iceWorldMaterialPlan(w);
 const road=plan.sample(700,100), snow=plan.sample(700,600),rock=plan.sample(1700,700);
 assert.ok(road[1]>.95);assert.ok(snow[0]>.84);assert.ok(rock[2]>.75);
 for(const a of [road,snow,rock,plan.sample(700,160)]){assert.ok(a.every(v=>v>=0&&v<=1));assert.ok(Math.abs(a.reduce((s,x)=>s+x,0)-1)<1e-8);}
});
test('all weathered materials use a single world-repeat table independent of channel',()=>{
 assert.deepEqual(m.winterMaterialRepeat,{snow:150,pack:130,ice:136,rock:110});
});
