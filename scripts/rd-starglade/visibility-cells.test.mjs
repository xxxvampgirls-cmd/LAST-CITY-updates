import test from 'node:test';
import assert from 'node:assert/strict';
import {makeVisibilityCells} from '../../arena/visibility-cells.mjs';
const exact=(a,v)=>{const x=a.x-v.cx,y=a.y-v.cy,m=Math.max(a.r*1.6,62)+58;return !(Math.abs(x*v.ca+y*v.sa)>v.width*.5+m||Math.abs((x*v.sa-y*v.ca)*v.s)>v.height*.57+m+a.height*v.c)};
let seed=90210;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const modeled=Array.from({length:2235},(_,id)=>({id,x:-120+rnd()*3240,y:-120+rnd()*3240,r:4+rnd()*55,height:5+rnd()*180}));
function cameras(n){return Array.from({length:n},()=>{let angle=rnd()*Math.PI*2,pitch=rnd()*Math.PI*.5;return {cx:rnd()*3400-200,cy:rnd()*3400-200,width:300+rnd()*2100,height:230+rnd()*800,ca:Math.cos(angle),sa:Math.sin(angle),s:Math.sin(pitch),c:Math.cos(pitch)}})}
test('map-size model 2235, 800 cameras incl rotation/pitch: exact membership and order',()=>{
 const idx=makeVisibilityCells(modeled);let full=0,n=0,cells=0;
 for(const v of cameras(800)){const q=idx.candidates(v);assert.deepEqual(q.items.filter(a=>exact(a,v)),modeled.filter(a=>exact(a,v)));full+=modeled.length;n+=q.items.length;cells+=q.tested;}
 console.log(JSON.stringify({modeledItems:modeled.length,cameras:800,fullInstanceChecks:full,candidateInstanceChecks:n,cellChecks:cells,reduction:1-n/full}));
});
test('exact boundary, reverse rotation, large radius, unknown input fail open',()=>{
 const a={x:320,y:0,r:10,height:0},items=[a,{x:500,y:0,r:500,height:20}];
 const idx=makeVisibilityCells(items,{minItems:1});
 const v={cx:0,cy:0,width:400,height:0,ca:1,sa:0,s:1,c:0};
 assert.deepEqual(idx.candidates(v).items.filter(a=>exact(a,v)),items.filter(a=>exact(a,v)));
 assert.equal(idx.candidates({...v,c:-1}),null);
 assert.equal(makeVisibilityCells(items),null);
 assert.equal(makeVisibilityCells([{x:NaN}],{minItems:1}),null);
});
