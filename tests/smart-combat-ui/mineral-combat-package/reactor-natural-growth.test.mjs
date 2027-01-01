import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReactor} from '../../../arena/classic-plasma-reactor.mjs';
const sites=[{owner:0,x:830,y:712,anchor:{x:902,y:537,r:42,zone:'ruins'}},{owner:1,x:2170,y:2288,anchor:{x:2098,y:2463,r:42,zone:'ruins'}}];
function inputs(site){const {anchor,...actor}=site;return {actor,anchor,options:{anchor,outwardNormals:true,entryAngle:.5,height:(x,z)=>18+.019*(x-anchor.x)-.017*(z-anchor.y)+.11*Math.sin(x*.11)}}}
test('replace the entire pedestal, not the old rings or palette; preserve camp floor and feed lines',()=>{
 for(const site of sites){
  const {actor,anchor,options:o}=inputs(site),stock=buildReactor(actor,o),bare=buildReactor(actor,{...o,anchor:null}),q=buildReactor(actor,{...o,naturalGrowth:true});
  assert.equal(q.naturalGrowth?.active,true);
  assert.deepEqual(q.floor,stock.floor);
  for(const k of ['positions','normals','colors','indices'])assert.deepEqual(q.details[k].slice(0,bare.details[k].length),bare.details[k]);
  assert.ok(q.details.positions.length<stock.details.positions.length,'bounded vertex budget');
  assert.ok(q.details.indices.length<=stock.details.indices.length,'bounded triangle budget');
  assert.equal(q.details.uvs.length,q.details.positions.length/3*2);
  const p=q.details.positions,uv=q.details.uvs,n=q.details.normals,first=bare.details.positions.length/3;
  assert.ok(uv.slice(0,first*2).every((v,i)=>v===(i%2?.25:.03125)),'no glow on existing floor lines');
  let planted=0,ores=0,rocks=0,max=0;
  for(let i=first;i<p.length/3;i++){
   const [x,y,z]=p.slice(3*i,3*i+3),height=o.height(x,z),r=Math.hypot(x-anchor.x,z-anchor.y),h=y-height;
   assert.ok([x,y,z,...n.slice(i*3,i*3+3)].every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...n.slice(i*3,i*3+3))-1)<1e-6);
   assert.ok(r<=anchor.r&&h>=-1.02);max=Math.max(max,h);
   if(uv[i*2]>.04)ores++;else {rocks++;if(h<-.1)planted++;}
  }
  assert.ok(planted>=25&&rocks>70&&ores>40,'several separately rooted rocks and mineral faces');
  for(let j=bare.details.indices.length;j<q.details.indices.length;j+=3){
   const [a,b,c]=q.details.indices.slice(j,j+3),A=p.slice(a*3,a*3+3),U=p.slice(b*3,b*3+3).map((v,i)=>v-A[i]),V=p.slice(c*3,c*3+3).map((v,i)=>v-A[i]);
   const cross=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],length=Math.hypot(...cross);
   assert.ok(length>1e-7&&cross.reduce((z,v,i)=>z+v*n[a*3+i],0)/length>.8,'outward lighting normal agrees with every real triangle');
  }
  assert.ok(max>=28&&max<=45,'retain readable strategic landmark silhouette');
  assert.equal(q.naturalGrowth.flatPedestals,0);assert.ok(q.naturalGrowth.rockClusters>=3);
 }
});
test('unapproved anchor or nonfinite anchor contact falls back to exact original',()=>{
 const {actor,options:o}=inputs(sites[0]);
 const off={...o,anchor:{...o.anchor,x:o.anchor.x+1}};assert.deepEqual(buildReactor(actor,{...off,naturalGrowth:true}),buildReactor(actor,off));
 const bad={...o,height:(x,z)=>Math.abs(x-o.anchor.x)<50&&Math.abs(z-o.anchor.y)<50?NaN:o.height(x,z)};
 const a=buildReactor(actor,{...bad,naturalGrowth:true}),b=buildReactor(actor,bad);assert.deepEqual(a,b);
});
