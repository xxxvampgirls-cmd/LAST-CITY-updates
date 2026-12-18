import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sanctuaryOn,planLordSanctuary,buildLordSanctuary} from '../arena/classic-lord-sanctuary.mjs';
const {riverLayout}=vm.runInNewContext(readFileSync(new URL('../arena/classic-river.js',import.meta.url),'utf8')+'\n;({riverLayout})');
const river=riverLayout({size:3000,paths:[]});
const home={x:930,y:1260}, flat=()=>2;
test('only Classic full Sakura map can enable the shrine',()=>{
 assert(sanctuaryOn({index:0,river},new URLSearchParams()));
 for(const s of ['battleground=off','battleground=pilot','sanctuary=off'])
  assert(!sanctuaryOn({index:0,river},new URLSearchParams(s)));
 assert(!sanctuaryOn({index:1,river},new URLSearchParams()));
 assert(!sanctuaryOn({index:0,river:null},new URLSearchParams()));
});
test('open river water contains the entire raised shrine, including eaves',()=>{
 const p=planLordSanctuary(home,river);
 assert(p);assert(Math.hypot(p.x-home.x,p.z-home.y)<265);
 for(let u=-p.halfLength;u<=p.halfLength;u+=2)for(let v=-p.halfDepth;v<=p.halfDepth;v+=2){
  const q=p.point(u,v);
  assert(river.blocked(q[0],q[1])&&Math.abs(river.bank(...q))<=31);
 }
 const bridge={...river,bridges:[{x:p.x,y:p.z}]};
 assert.equal(planLordSanctuary(home,bridge),null);
 assert.equal(planLordSanctuary(home,{...river,bank:()=>50}),null);
});
test('detail mesh stays above the walkable ground only on the existing blocked river',()=>{
 const g=buildLordSanctuary(home,{height:flat,river,entryAngle:.75});
 assert(g);
 assert(g.details.indices.length/3>250&&g.details.indices.length/3<2600);
 for(const part of [g.floor,g.details]){
  assert(part.positions.every(Number.isFinite));assert.equal(part.positions.length,part.normals.length);
  for(let j=0;j<part.positions.length;j+=3){
   const [x,h,y]=part.positions.slice(j,j+3);
   if(h-flat(x,y)>1.2) assert(river.blocked(x,y),'raised art on a walkable point');
  }
  assert(part.indices.every(i=>i>=0&&i*3+2<part.positions.length));
 }
});
test('foreground shrine fades only when it can cover a grounded actor',async()=>{
 const {lordShrineOpacity}=await import('../arena/classic-lord-sanctuary.mjs');
 const shrine={x:100,y:150},actor={x:100,y:100};
 const view={sa:0,ca:1,sin:.47,cos:.88};
 assert(lordShrineOpacity(shrine,actor,view)<.35);
 assert.equal(lordShrineOpacity(shrine,{...actor,x:300},view),1);
 assert.equal(lordShrineOpacity(shrine,{...actor,y:-100},view),1);
 assert.equal(lordShrineOpacity(shrine,actor,{...view,ca:-1}),1);
});
