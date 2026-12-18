import test from 'node:test';
import assert from 'node:assert/strict';
import {foundryOn,foundryAnchors,buildFoundry} from '../arena/classic-cyberwolf-foundry.mjs';
const a={name:'Киберволк',owner:0,x:1200,y:540},m={...a,owner:1,x:1800,y:2460};
const r={x:1020,y:582,r:36,zone:'ruins'},s={...r,x:1980,y:2418};
const near={x:1050,y:560,r:34,zone:'ruins'},near2={...near,x:1950,y:2440};
const world={index:0,size:3000,camps:[a,m],rocks:[r,s,near,near2],river:{blocked:()=>false}};
test('foundry is separate from old landscape and other maps',()=>{
 const q=p=>new URLSearchParams(p);
 assert(foundryOn(world,q('')));
 for(const p of ['foundry=off','battleground=pilot','battleground=off','legacyWorld=1'])assert(!foundryOn(world,q(p)));
 assert(!foundryOn({...world,index:1},q('')));
});
test('landmarks are mirrored, use original rocks, and avoid sites reserved by other art',()=>{
 const marks=foundryAnchors(world,new Set([near,near2]));
 assert.equal(marks.get(a),r);assert.equal(marks.get(m),s);
 assert.equal(foundryAnchors({...world,rocks:[r]},new Set()).size,0);
 assert.equal(foundryAnchors(world,new Set(world.rocks)).size,0);
});
test('courtyard is flush, axis and bounds stay inside the original rock, mesh is budgeted',()=>{
 const h=(x,z)=>Math.sin(x*.01)*.35+.001*z;
 for(const [actor,anchor] of [[a,r],[m,s]]){
  const g=buildFoundry(actor,{height:h,anchor,entryAngle:.8});
  assert(g.floor.indices.length/3>300&&g.floor.indices.length/3<1300);
  assert(g.details.indices.length/3>400&&g.details.indices.length/3<2600);
  for(const part of [g.floor,g.details]){
   assert(part.positions.every(Number.isFinite));
   assert.equal(part.positions.length,part.normals.length);
   assert.equal(part.positions.length/3,part.colors.length/4);
   assert(part.indices.every(i=>i>=0&&i*3+2<part.positions.length));
   for(let i=0;i<part.positions.length;i+=3){
    const [x,y,z]=part.positions.slice(i,i+3);
    if(y-h(x,z)>1.1)assert(Math.hypot(x-anchor.x,z-anchor.y)<=anchor.r-3);
   }
  }
 }
});
