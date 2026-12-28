import {coherentDecor,channelOutline,paintLandscape,paintNaturalChannel} from './nature-landscape-composition.mjs';
import assert from 'node:assert/strict';
import {edgeBandClear,edgeBandLayout,planEdgeDecor,shoreVergePoints} from './nature-edge-band.mjs';
const S=3000;
const w={size:S,paths:[[{x:100,y:300},{x:2900,y:300}],[{x:100,y:2700},{x:2900,y:2700}],[{x:100,y:100},{x:2900,y:2900}]],cross:[[{x:420,y:700},{x:900,y:1000}],[{x:2580,y:2300},{x:2100,y:2000}]],rocks:[{x:900,y:1900,r:32},{x:2100,y:1100,r:32}],bush:[{x:700,y:800,r:90},{x:2300,y:2200,r:90}],bases:[{x:150,y:2850},{x:2850,y:150}],towers:[{x:600,y:600},{x:2400,y:2400}],bosses:[{x:1100,y:1700},{x:1900,y:1300}],camps:[]};
const v={bank:(x,y)=>(x+y-S)/Math.sqrt(2),stream:t=>({x:t,y:S-t}),bridges:[{x:1500,y:1500}],land:()=>1};
// Use stream normal consistent with actual map for bank contact tests.
const shore={...v,bank:(x,y)=>(x-y)/Math.sqrt(2),stream:t=>({x:t,y:t})};
const patches=edgeBandLayout(w,v),decor=planEdgeDecor(w,v,patches),points=shoreVergePoints(w,shore);
assert.deepEqual(patches,edgeBandLayout(w,v));assert.equal(patches.length,240);assert.ok(decor.length>=480&&decor.length<=578);
for(const group of [patches,decor])for(let i=0;i<group.length;i+=2){const p=group[i],q=group[i+1];assert.ok(edgeBandClear(w,v,p)&&edgeBandClear(w,v,q));assert.ok(Math.abs(p.x+q.x-S)<1e-7&&Math.abs(p.y+q.y-S)<1e-7)}
for(const p of points){assert.ok(Math.abs(shore.bank(p.x,p.y))>=54);assert.ok(Math.hypot(p.x-1500,p.y-1500)>=122)}
assert.ok(points.length>250);console.log('PASS',patches.length,decor.length,points.length);

const richer=coherentDecor(w,v,patches);
assert.equal(richer.length,decor.length);let taller=0;
for(let i=0;i<richer.length;i+=2){
 const a=richer[i],b=richer[i+1];assert.ok(a.decorative&&b.decorative);
 assert.ok(edgeBandClear(w,v,a)&&edgeBandClear(w,v,b));
 assert.ok(Math.abs(a.x+b.x-S)<1e-7&&Math.abs(a.y+b.y-S)<1e-7);
 assert.equal(a.asset,b.asset);assert.ok(a.height<=18&&b.height<=18);
 if(a.height>12)taller+=2;
}
assert.deepEqual(richer,coherentDecor(w,v,patches));
assert.ok(taller>richer.length/2);
const polygon=channelOutline({...shore,S},42,7);
assert.equal(polygon.length,1002);assert.ok(polygon.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
for(let i=0;i<=500;i++){let p=polygon[i],q=polygon[501+i];assert.ok(Math.abs(p.x+q.x-S)<1e-7&&Math.abs(p.y+q.y-S)<1e-7);}
const canvas=new Proxy({}, {get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
let halos=0;assert.equal(paintLandscape(canvas,w,v,()=>halos++,patches),240);assert.equal(halos,1440);paintNaturalChannel(canvas,{...shore,S});
console.log('PASS landscape',richer.length,taller,polygon.length,halos);
