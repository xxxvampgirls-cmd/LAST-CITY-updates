import test from 'node:test';
import assert from 'node:assert/strict';
import {scarabRuinsOn,scarabRuinAnchors,buildScarabRuins} from '../arena/classic-scarab-ruins.mjs';
const r={x:538,y:1627,r:32,zone:'bamboo'},m={...r,x:2462,y:1373};
const a={name:'Скарабей',owner:0,x:720,y:1680},b={...a,owner:1,x:2280,y:1320};
const world={index:0,size:3000,river:{blocked:()=>false},camps:[a,b],rocks:[r,m]};
const q=s=>new URLSearchParams(s);
test('only full Classic Sakura has the new camps',()=>{
 assert(scarabRuinsOn(world,q('')));
 for(const s of ['legacyWorld=1','battleground=off','battleground=pilot','scarabRuins=off'])assert(!scarabRuinsOn(world,q(s)));
 assert(!scarabRuinsOn({...world,index:1},q('')));
});
test('both camps use existing mirrored rock obstacles, or neither does',()=>{
 const marks=scarabRuinAnchors(world);
 assert.equal(marks.get(a),r);assert.equal(marks.get(b),m);
 assert.equal(scarabRuinAnchors({...world,rocks:[r]}).size,0);
});
test('walkable floor is flush; tall sandstone fits the true rock footprint',()=>{
 for(const [actor,anchor] of [[a,r],[b,m]]){
  const geometry=buildScarabRuins(actor,{height:()=>0,entryAngle:.7,anchor});
  assert(geometry.details.indices.length/3>400&&geometry.details.indices.length/3<1400);
  for(const g of [geometry.floor,geometry.details]){
   assert(g.positions.every(Number.isFinite)&&g.positions.length===g.normals.length);
   assert(g.indices.every(i=>i*3+2<g.positions.length));
   for(let i=0;i<g.positions.length;i+=3){
    const [x,h,y]=g.positions.slice(i,i+3);
    if(h>.9)assert(Math.hypot(x-anchor.x,y-anchor.y)<anchor.r-5);
   }
  }
 }
});
