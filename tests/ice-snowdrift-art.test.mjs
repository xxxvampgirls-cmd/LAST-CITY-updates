import test from 'node:test';import assert from 'node:assert/strict';import * as M from '../arena/ice-snowdrift-art.mjs';
const z={x:100,y:400,r:48},w={size:3000,ice:{land:(x,y)=>Math.sin(x*.03)*5+y*.12}};
test('smooth drifting snow falls to terrain tangentially, has no angular spikes and has a feathered halo',()=>{
 const p=M.iceSnowDriftPlan(z,w.size);
 assert.ok(p.height(0,0)>12&&p.height(0,0)<21);
 for(let i=0;i<128;i++){
   const a=i*Math.PI/64,b=p.edge(a),u=p.point(a,1);
   assert.ok(b<=1.05&&b>=.87);assert.ok(Math.abs(p.height(u.x-z.x,u.y-z.y))<1e-8);
   const m=p.point(a,.99);assert.ok(p.height(m.x-z.x,m.y-z.y)<.035);
   const far=p.point(a,1.21);assert.equal(p.blend(far.x-z.x,far.y-z.y),0);
 }
 const inner=p.point(0,.5),outer=p.point(0,1.05);
 assert.ok(p.blend(inner.x-z.x,inner.y-z.y)>p.blend(outer.x-z.x,outer.y-z.y));
});
test('drift mesh aligns every edge with the rendered triangular terrain, uses valid smooth normals and bounded triangles',()=>{
 const g=M.iceSnowDriftMesh(w,z,32,9);
 assert.ok(g.indices.length/3<=600);
 for(let i=0;i<g.positions.length;i+=3){
   const x=g.positions[i],y=g.positions[i+1],v=g.positions[i+2],n=g.normals.slice(i,i+3);
   assert.ok(Math.abs(Math.hypot(x-z.x,v-z.y))<=z.r*1.06);
   assert.ok(Math.abs(Math.hypot(...n)-1)<1e-7);
   assert.ok(y>=M.iceRenderHeight(w,x,v)-.25);
 }
 for(let i=g.positions.length-32*3;i<g.positions.length;i+=3)assert.ok(Math.abs(g.positions[i+1]-M.iceRenderHeight(w,g.positions[i],g.positions[i+2]))<.25);
 const model={size:3000,ice:{land:(x,y)=>x*y}};
 assert.equal(M.iceRenderHeight(model,5,10),100);
});
test('tree snow cuffs are visual only, stay inside old tree rock sites, and keep garden mound skirt separate',()=>{
 const w={size:3000,rocks:[{x:105,y:100,r:40},{x:114,y:100,r:40},{x:121,y:100,r:25,iceGarden:true},{x:125,y:100,r:24,iceCave:true},{x:128,y:100,r:25,iceCrag:true}]};
 const p=M.iceTreeSnowSites(w);
 assert.ok(p.some(z=>z.treeSnow));assert.ok(p.some(z=>z.gardenSnow));
 for(const z of p){const o=w.rocks[z.siteIndex];assert.ok(Math.hypot(z.x-o.x,z.y-o.y)+z.r*1.20<=o.r);assert.ok(z.snowHeight<=.15);}
 assert.ok(p.every(z=>!w.rocks[z.siteIndex].iceCave&&!w.rocks[z.siteIndex].iceCrag));
});
