import assert from 'node:assert/strict';
import {planMeadow,meadowClear} from './nature-meadow.mjs';
const S=3000,w={size:S,paths:[[{x:0,y:1500},{x:S,y:1500}]],cross:[[{x:1500,y:0},{x:1500,y:S}]],rocks:[{x:600,y:600,r:65},{x:2400,y:2400,r:65}],bush:[{x:700,y:900,r:48},{x:2300,y:2100,r:48}],bases:[{x:150,y:150},{x:2850,y:2850}],towers:[],camps:[],bosses:[]},v={bank:(x,y)=>(x+y-S)*.707};
const a=planMeadow(w,v),b=planMeadow(w,v);
assert.deepEqual(a,b);assert.ok(a.length>=80&&a.length<=260&&!(a.length%2));
for(let i=0;i<a.length;i+=2){const [p,q]=a.slice(i,i+2);assert.equal(p.x+q.x,S);assert.equal(p.y+q.y,S);assert.equal(p.r,q.r);assert.ok(meadowClear(w,v,p)&&meadowClear(w,v,q));assert.ok(p.r>=19&&p.r<=55);}
assert.equal(meadowClear(w,v,{x:1500,y:1300,r:40}),false);
assert.equal(meadowClear(w,v,{x:700,y:900,r:25}),false);
console.log('PASS deterministic paired decorative ground patches; road, river, objective, bush exclusion',a.length);
