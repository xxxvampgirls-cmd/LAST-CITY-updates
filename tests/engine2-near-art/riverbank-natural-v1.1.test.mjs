import {test} from 'node:test';import assert from 'node:assert/strict';
import {planNaturalRiverbed, selectNaturalShorePoint, riverbedProfile} from './riverbank-natural-v1.1.mjs';
const S=3000,v={S,stream:t=>({x:t,y:t}),bank:(x,y)=>(x-y)/2,bridges:[{x:1500,y:1500}]};
test('deterministic non-periodic stationary bed, bounded within original pigment footprint',()=>{
 const a=planNaturalRiverbed(v);assert.deepEqual(a,planNaturalRiverbed(v));assert.ok(a.patches.length>=25&&a.stones.length>=400);
 assert.ok(a.stones.every(p=>p.radius>=2&&p.radius<=11&&Math.abs(v.bank(p.x,p.y))+p.radius<52&&p.x>=0&&p.y>=0&&p.x<=S&&p.y<=S));
 assert.ok(a.patches.every(p=>Math.abs(v.bank(p.x,p.y))+p.across<=54));assert.ok(new Set(a.stones.map(p=>p.tile)).size>=3);
 assert.notDeepEqual(a.stones.filter(p=>p.side===1).map(p=>p.t),a.stones.filter(p=>p.side===-1).map(p=>p.t));
});
test('only full blocked footprint, exact fallback, no mutation and deterministic groups',()=>{
 const old={x:900+22,y:900-22},w={size:S,river:{blocked:(x,y)=>Math.abs(v.bank(x,y))<39}};
 const used=[],before=JSON.stringify(old);
 const p=selectNaturalShorePoint(w,v,.3,1,1,old,7,()=>true,used);
 assert.equal(JSON.stringify(old),before);assert.deepEqual(p,selectNaturalShorePoint(w,v,.3,1,1,old,7,()=>true,used));
 assert.ok(p.moved);assert.ok(Math.hypot(p.x-old.x,p.y-old.y)<=95);
 assert.ok(Array.from({length:8},(_,i)=>i*Math.PI/4).every(t=>w.river.blocked(p.x+Math.cos(t)*7*.8,p.y+Math.sin(t)*7*.8)));
 assert.deepEqual(selectNaturalShorePoint(w,v,.3,1,1,old,7,()=>false,used),{...old,moved:false});
 assert.deepEqual(selectNaturalShorePoint({...w,river:{blocked:()=>false}},v,.3,1,1,old,7,()=>true,used),{...old,moved:false});
});
test('profiles preserve shader B direction, no new geometry/samplers',()=>{
 assert.equal(riverbedProfile('off').paint,false);assert.equal(riverbedProfile('A').group,false);assert.equal(riverbedProfile('B').group,true);assert.equal(riverbedProfile('B').paint,true);
});
import {paintNaturalRiverbed} from './riverbank-natural-v1.1.mjs';
test('world-to-atlas transform is absolute even when terrain painter retained a transform',()=>{
 let set=null,depth=0;const noop=()=>{},g=new Proxy({save(){depth++},restore(){depth--},setTransform(...a){set=a},scale:noop,createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get(o,k){return k in o?o[k]:noop}});
 paintNaturalRiverbed({width:2048,height:2048,getContext:()=>g},v,{},null);
 assert.deepEqual(set,[2048/3000,0,0,2048/3000,0,0]);assert.equal(depth,0);
});
