import assert from 'node:assert/strict';
import {test} from 'node:test';
import {energyQuarryOn,energyQuarryCamp,energyQuarryAnchors,buildEnergyQuarry} from '../arena/classic-energy-quarry.mjs';
const H=(x,z)=>Math.sin(x*.003)*3+Math.cos(z*.003)*2;
const pair=[{kind:'camp',name:'Энергоголем',owner:0,home:{x:120,y:130}},{kind:'camp',name:'Энергоголем',owner:1,home:{x:480,y:470}}];
const rocks=[{x:120,y:24,r:34,zone:'clearing'},{x:480,y:576,r:34,zone:'clearing'},{x:252,y:130,r:34,zone:'clearing'},{x:348,y:470,r:34,zone:'clearing'}];
const w={index:0,size:600,camps:pair,rocks,river:{blocked:()=>false}};
const entrance=(_w,z)=>z.owner?Math.PI:0;
test('quarry only appears for the neutral Sakura camps',()=>{
 assert.equal(energyQuarryOn(w,new URLSearchParams()),true);
 for(const p of ['legacyWorld','quarry=off','battleground=off','battleground=pilot'])
  assert.equal(energyQuarryOn(w,new URLSearchParams(p)),false);
 assert.equal(energyQuarryOn({...w,index:1},new URLSearchParams()),false);
 assert.equal(energyQuarryCamp({name:'Энергоголем',kind:'hero'}),false);
 assert.equal(energyQuarryCamp({name:'Лавовый голем',kind:'camp'}),false);
 assert.equal(energyQuarryCamp(pair[0]),true);
});
test('hardware uses mirrored terrain obstacles or stays completely flat',()=>{
 const anchors=energyQuarryAnchors(w,new Set(),entrance);
 assert.equal(anchors.get(pair[0]),rocks[0]);
 assert.equal(anchors.get(pair[1]),rocks[1]);
 assert.equal(energyQuarryAnchors(w,new Set([rocks[0]]),entrance).size,0);
 assert.equal(energyQuarryAnchors({...w,rocks:[rocks[0]]},new Set(),entrance).size,0);
 assert.equal(energyQuarryAnchors({...w,river:{blocked:()=>true}},new Set(),entrance).size,0);
});
test('walkable art remains flat and all raised structures stay within an existing solid radius',()=>{
 const g=buildEnergyQuarry(pair[0],{height:H,entryAngle:0,anchor:rocks[0]});
 let raised=0;
 for(const b of [g.floor,g.details]){
  assert.ok(b.positions.every(Number.isFinite)&&b.normals.every(Number.isFinite));
  assert.equal(b.positions.length/3,b.colors.length/4);
  for(let i=0;i<b.positions.length;i+=3){
   const [x,h,z]=b.positions.slice(i,i+3),a=rocks[0];
   if(h-H(x,z)>.8){
    raised++;
    assert.ok(Math.hypot(x-a.x,z-a.y)<a.r*.81);
   }else assert.ok(Math.hypot(x-pair[0].home.x,z-pair[0].home.y)<=43);
  }
 }
 assert.ok(raised>30);
 assert.ok(g.floor.indices.length+g.details.indices.length<1600);
 assert.notDeepEqual(g.floor.positions,buildEnergyQuarry(pair[0],{height:H,entryAngle:0,clip:(x,z)=>[x,Math.max(112,z)]}).floor.positions);
 const flat=buildEnergyQuarry(pair[0],{height:H,entryAngle:0});
 assert.ok(flat.details.positions.filter((_,i)=>i%3===1).every((y,j)=>y-H(flat.details.positions[j*3],flat.details.positions[j*3+2])<=.8));
});
