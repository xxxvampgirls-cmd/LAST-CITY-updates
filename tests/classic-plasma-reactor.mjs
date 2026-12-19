import test from 'node:test';
import assert from 'node:assert/strict';
import {reactorOn,reactorAnchors,buildReactor} from '../arena/classic-plasma-reactor.mjs';
const a={species:'plasmabeast',owner:0,home:{x:810,y:720}},b={...a,owner:1,home:{x:2190,y:2280}};
const r={x:650,y:720,r:35,zone:'ruins'},s={...r,x:2350,y:2280};
const w={size:3000,index:0,river:{blocked:()=>false},rocks:[r,s],camps:[a,b]};
test('only normal Sakura selects plasma reactor art; override allows comparison',()=>{
 const p=s=>new URLSearchParams(s);
 assert(reactorOn(w,p('')));
 for(const k of ['reactor=off','legacyWorld','battleground=off','battleground=pilot'])assert(!reactorOn(w,p(k)));
 assert(!reactorOn({...w,index:1},p('')));
});
test('optional rock art is mirrored and does not replace reserved rocks',()=>{
 assert.deepEqual([...reactorAnchors(w).values()],[r,s]);
 assert.equal(reactorAnchors({...w,rocks:[r]}).size,0);
 assert.equal(reactorAnchors(w,new Set([s])).size,0);
});
test('ground relief is flush, high points remain inside blocked rock, and static geometry is bounded',()=>{
 const height=(x,z)=>Math.sin(x/15)*.2+z/1000;
 for(const anchor of [null,r]){
  const {floor,details}=buildReactor(a,{height,entryAngle:0,anchor});
  assert(floor.indices.length>250&&details.indices.length>190);
  for(const g of [floor,details]){
   assert(g.indices.length<3800);
   assert.equal(g.positions.length,g.normals.length);
   assert.equal(g.positions.length/3,g.colors.length/4);
   assert(g.indices.every(v=>v>=0&&v<g.positions.length/3));
   for(let i=0;i<g.positions.length;i+=3){
    const [x,y,z]=g.positions.slice(i,i+3); assert(Number.isFinite(x+y+z));
    if(y-height(x,z)>1.1)assert(anchor&&Math.hypot(x-anchor.x,z-anchor.y)<anchor.r-3);
   }
  }
 }
});
