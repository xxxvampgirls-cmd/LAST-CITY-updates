import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planBeds,bedSample} from './meadow-bed.mjs';
const w={index:0,size:3000,paths:[[{x:700,y:0},{x:700,y:3000}]],cross:[],bush:[{x:1000,y:1050,r:20}],camps:[],bases:[],towers:[],bosses:[]};
const v={bank:(x,y)=>x-500};
const decor=[{asset:'grass',x:1000,y:1000,r:12},{asset:'flower',x:1026,y:1000,r:10},{asset:'grass',x:1049,y:1006,r:10},{asset:'grass',x:1300,y:1000,r:12}].flatMap(a=>[a,{...a,x:3000-a.x,y:3000-a.y}]);
test('coherent paired beds connect actual neighboring anchors; never bridge distant empty lawn',()=>{
 const before=JSON.stringify(decor),b=planBeds(w,decor);assert.equal(JSON.stringify(decor),before);assert.equal(b.length,2);assert.ok(b.every(p=>p.members.length===3));assert.deepEqual(b,planBeds(w,decor));assert.deepEqual(planBeds({...w,index:1},decor),[]);
 assert.ok(bedSample(1013,1000,b,w,v,'A').alpha>.3);assert.equal(bedSample(1175,1000,b,w,v,'A').alpha,0);
});
test('bounded alpha, vegetation substrate, deterministic; no hide or river tint',()=>{
 const b=planBeds(w,decor),a=bedSample(1026,1000,b,w,v,'A'),p=bedSample(1026,1000,b,w,v,'B');assert.ok(a.alpha>0&&p.alpha<=1&&p.rgb.every(c=>c>=0&&c<=255));assert.deepEqual(p,bedSample(1026,1000,b,w,v,'B'));assert.equal(bedSample(1026,1000,b,w,{bank:()=>30},'B').alpha,0);assert.equal(bedSample(1000,1050,b,w,v,'B').alpha,0);assert.equal(bedSample(1026,1000,b,w,v,'off').alpha,0);
});
