import assert from 'node:assert/strict';
import {composeWorldArt,RECIPES,VARIANTS} from './world-composition-system.mjs';
const w={size:3000,rocks:[{x:800,y:950,r:40,zone:'blossom'},{x:2200,y:2050,r:40,zone:'canyon'}],bases:[{x:180,y:2800},{x:2820,y:200}],towers:[{x:900,y:300}],camps:[{x:1100,y:700}],bosses:[{x:2100,y:1900}],paths:[[{x:300,y:300},{x:2700,y:300}]],cross:[[{x:400,y:700},{x:900,y:1000}]]};
const v={S:3000,bank:(x,y)=>(x-y)/Math.SQRT2,stream:t=>({x:t,y:t})};
const layout=[{asset:'sakura',x:730,y:720,r:37},{asset:'flower',x:1100,y:1600,r:12},{asset:'crag',x:50,y:200,r:70},{asset:'house',x:300,y:2800,r:30}];
const patches=[{x:1300,y:800,r:25,zone:'lane',phase:12,rot:0},{x:1700,y:2200,r:25,zone:'lane',phase:12,rot:Math.PI}];
const frozen=JSON.stringify({w,layout,patches});
assert.equal(Object.keys(RECIPES).length,8);
for(const id of ['A','B','C']){
 const r=composeWorldArt(w,v,layout,patches,id);
 assert.equal(r.width,VARIANTS[id].size);assert.equal(r.rgba.length,r.width*r.width*4);
 assert.equal(Object.keys(r.counts).length,8);assert.ok(Object.values(r.counts).every(x=>x>0));
 assert.ok(r.rgba.some((v,i)=>i%4===3&&v>100));assert.ok(r.rgba.every(Number.isFinite));
 assert.deepEqual(r.rgba,composeWorldArt(w,v,layout,patches,id).rgba);
 assert.equal(JSON.stringify({w,layout,patches}),frozen);
}
assert.throws(()=>composeWorldArt(w,v,layout,patches,'bad'));
console.log('PASS world composition: 8 recipes, 3 deterministic profiles, unchanged scene anchors');
