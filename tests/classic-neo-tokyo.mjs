import test from 'node:test';
import assert from 'node:assert/strict';
import {neoMode,neoCoverage,neoSite,neoTransit,neoCover} from '../arena/classic-neo-tokyo.mjs';
const w={size:2000,index:1},r=36,site={x:910,y:1030,r};
test('only map 1 can choose the Neo Tokyo pilot, off or full',()=>{
 assert.equal(neoMode(w,new URLSearchParams()),'pilot');
 assert.equal(neoMode(w,new URLSearchParams('neo=full')),'full');
 assert.equal(neoMode(w,new URLSearchParams('neo=off')),'off');
 assert.equal(neoMode({...w,index:0},new URLSearchParams('neo=full')),'off');
 assert.equal(neoCoverage(w,{x:1000,y:1000},'pilot'),1);
 assert.equal(neoCoverage(w,{x:1600,y:1600},'pilot'),0);
});
test('building identity, height and location mirror without widening obstacles',()=>{
 const mate={x:w.size-site.x,y:w.size-site.y,r}, a=neoSite(w,site),b=neoSite(w,mate);
 assert.equal(a.kind,b.kind);assert.equal(a.scale,b.scale);
 assert(Math.abs(Math.cos(a.rot)+Math.cos(b.rot))<1e-9);
 for(const k of ['market','relay','garden'])for(const [type,c,x,y,z,sx,sy,sz] of neoTransit(k)){
  assert([x,y,z,sx,sy,sz].every(Number.isFinite));
  assert(type==='roof'?Math.hypot(Math.abs(x)+sx*.72,Math.abs(y)+sy*.72)<.93:
   Math.hypot(Math.abs(x)+sx*.5,Math.abs(y)+sy*.5)<.93);
 }
});
test('visible tactical cover never resembles a blocking tall wall',()=>{
 for(const [, , x,y,z,sx,sy,sz] of neoCover(0)){
  assert(Math.hypot(Math.abs(x)+sx*.5,Math.abs(y)+sy*.5)<.9);
  assert(z+sz*.5<=.095);
 }
});
