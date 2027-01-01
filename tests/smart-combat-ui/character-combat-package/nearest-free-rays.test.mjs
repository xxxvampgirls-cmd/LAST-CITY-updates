import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const source=readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
const legacy="function nearestFree(p,pad=10){if(free(p.x,p.y,pad))return{x:p.x,y:p.y};for(let r=8;r<=180;r+=8)for(let i=0;i<24;i++){let t=i*Math.PI/12,x=p.x+r*Math.cos(t),y=p.y+r*Math.sin(t);if(free(x,y,pad))return{x,y}}return{x:clamp(p.x,25,S-25),y:clamp(p.y,25,S-25)}}";
const end=source.indexOf('// Collision footprint follows the body');
const start=source.includes('const NEAREST_FREE_RAYS=')?source.indexOf('const NEAREST_FREE_RAYS='):source.indexOf('function nearestFree(');
assert.ok(start>=0&&end>start);const current=source.slice(start,end);
function fixture(code){let count=0,trace=[],accept=0;const math=Object.create(Math);math.cos=x=>{count++;return Math.cos(x)};math.sin=x=>{count++;return Math.sin(x)};
 const context=vm.createContext({Math:math,S:3000,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),free:(x,y,pad)=>{trace.push([x,y,pad]);return trace.length===accept}});
 vm.runInContext(code,context);return {run(p,pad,n){accept=n;trace=[];count=0;const q=context.nearestFree(p,pad);return {point:[q.x,q.y],trace,count}}};
}
test('same exact coordinates and free-probe order across first/last/no radial hit, map edge and pads',()=>{
 const A=fixture(legacy),B=fixture(current);let x=137;for(let i=0;i<180;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;const p={x:(x%3150)-75.125,y:((x>>>7)%3150)-75.75},pad=[0,6,10,15,22,30][i%6],n=[1,2,24,25,26,100,528,529,530,0][i%10];const a=A.run(p,pad,n),b=B.run(p,pad,n);assert.deepEqual(b.point,a.point);assert.deepEqual(b.trace,a.trace);}
});
test('blocked search uses precomputed exact directions, no per-probe sine/cosine after init',()=>{
 const A=fixture(legacy),B=fixture(current);const a=A.run({x:1500.5,y:1337.25},10,0),b=B.run({x:1500.5,y:1337.25},10,0);assert.ok(a.count>1000);assert.equal(b.count,0,'radial search must not recompute the same directions');
});

