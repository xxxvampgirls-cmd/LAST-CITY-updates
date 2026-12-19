import test from 'node:test';
import assert from 'node:assert/strict';
import {neoMode,neoCoverage,neoSite,neoTransit,neoStationSites,neoPad} from '../arena/classic-neo-tokyo.mjs';
const w={size:2000,index:1},r=36,site={x:910,y:1030,r};
test('only map 1 can choose the Neo Tokyo pilot, off or full',()=>{
 assert.equal(neoMode(w,new URLSearchParams()),'districts');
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
 for(const k of ['market','relay','garden','station'])for(const [type,c,x,y,z,sx,sy,sz] of neoTransit(k)){
  assert([x,y,z,sx,sy,sz].every(Number.isFinite));
  assert(type==='roof'?Math.hypot(Math.abs(x)+sx*.72,Math.abs(y)+sy*.72)<.93:
   Math.hypot(Math.abs(x)+sx*.5,Math.abs(y)+sy*.5)<.93);
 }
});
test('the two stations reuse one mirrored obstacle pair and objective pads are scoped',()=>{
 const a={x:900,y:990,r:35},b={x:1100,y:1010,r:35},solo={x:981,y:998,r:32};
 assert.deepEqual([...neoStationSites({...w,rocks:[a,b]})],[a,b]);
 assert.equal(neoStationSites({...w,rocks:[solo]}).size,0);
 assert(neoPad(w,site,'pilot'));
 assert(!neoPad(w,{x:200,y:1800},'pilot'));
});
test('Neo Tokyo scenery is baked into at most four bounded vertex-color batches',async()=>{
 const {createWorldArt}=await import('../arena/world-art.mjs');
 const testWorld={...w,paths:[[{x:120,y:1880},{x:1000,y:1000},{x:1880,y:120}]],cross:[],
  rocks:[{x:921,y:970,r:36},{x:1079,y:1030,r:36}],
  bush:[{x:1050,y:1022,r:36},{x:950,y:978,r:36}],bases:[],camps:[],bosses:[]};
 const stage=createWorldArt(testWorld,null,true,'pilot'), plain=createWorldArt(testWorld,null,true,'off');
 try{
  const parts=stage.userData.neoSectors;
  assert.equal(parts.length,1);
  assert.equal(plain.userData.neoSectors.length,0);
  for(const p of parts){
   assert(p.positions.every(Number.isFinite));assert.equal(p.positions.length,p.normals.length);
   assert.equal(p.colors.length/4,p.positions.length/3);
   assert(p.indices.every(i=>i>=0&&i*3+2<p.positions.length));
  }
 }finally{stage.userData.dispose();plain.userData.dispose();}
});

test('districts upgrade two bounded, mirrored peripheral sectors without widening the pilot',async()=>{
 const {neoOuterCoverage,neoOuterSites,neoOuterCenters}=await import('../arena/classic-neo-tokyo.mjs');
 const mode=neoMode(w,new URLSearchParams()),[a,b]=neoOuterCenters(w);
 assert.equal(mode,'districts');
 assert.equal(neoMode(w,new URLSearchParams('neo=pilot')),'pilot');
 assert(Math.hypot(a.x+b.x-w.size,a.y+b.y-w.size)<1e-6);
 assert.equal(neoCoverage(w,a,'pilot'),0);
 assert.equal(neoOuterCoverage(w,a),1);
 assert.equal(neoOuterCoverage(w,b),1);
 assert.equal(neoCoverage(w,a,mode),1);
 assert.equal(neoCoverage(w,{x:200,y:1800},mode),0);
 assert.equal(neoOuterCoverage(w,{x:1000,y:1000}),0);
 const left={x:a.x+42,y:a.y+12,r:31},right={x:w.size-left.x,y:w.size-left.y,r:left.r};
 assert.deepEqual([...neoOuterSites({...w,rocks:[left,right]})],[left,right]);
 assert.equal(neoOuterSites({...w,rocks:[left]}).size,0);
 for(const [type,c,x,y,z,sx,sy,sz] of neoTransit('terminal')){
   assert([x,y,z,sx,sy,sz].every(Number.isFinite));
   const extent=type==='roof'?.72:.50;
   assert(Math.hypot(Math.abs(x)+sx*extent,Math.abs(y)+sy*extent)<.93);
 }
});
