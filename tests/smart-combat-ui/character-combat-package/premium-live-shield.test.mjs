import test from 'node:test';
import assert from 'node:assert/strict';
import {planPremiumFrame} from '../../../arena/premium-effect-factory.mjs';
const h=(id,extra={})=>({id,x:100+id*2,y:150,angle:.4,stealthAlpha:1,personality:{blocked:true,hpRatio:.8,intent:'guard'},...extra});
const frame=(heroes,extra={},opts={liveShield:true})=>planPremiumFrame({time:8.4,player:{team:0,i:0},cam:{x:100,y:150},combatFx:[],heroes,...extra},{index:0},()=>12,opts);
test('real render-authoritative shield state creates shared visual only at visible hero',()=>{
 const hero=h(0),p=frame([hero]);
 assert.deepEqual([...p.shields],[0]);assert.equal(p.effects.length,1);assert.equal(p.expected,3);
 assert.equal(p.effects[0].kind,'shield');assert.deepEqual(p.effects[0].position,[100,12,150]);assert.equal(p.effects[0].team,0);assert.equal(p.effects[0].particleBudget,0);
 assert.equal(hero.personality.blocked,true);
});
test('concealment, death, expired state, quiet mode and opt-out cannot display shield',()=>{
 const heroes=[h(1,{stealthAlpha:.45}),h(5,{personality:{blocked:true,hpRatio:0,intent:'death'}}),h(2,{personality:{blocked:false,hpRatio:1}}),h(6,{stealthAlpha:undefined})];
 assert.equal(frame(heroes).effects.length,0);assert.equal(frame([h(0)],{quietLight:true}).effects.length,0);assert.equal(frame([h(0)],{},{}).effects.length,0);
});
test('local hero is preferred, other visible owners capped, enemy team palette distinct and duplicate id ignored',()=>{
 const p=frame([h(6),h(5),h(9),h(0),h(0),h(1)]);
 assert.equal(p.shields.size,3);assert.equal([...p.shields][0],0);assert.equal(p.effects[0].team,0);
 assert.ok(p.effects.some(e=>e.team===1));assert.equal(p.expected,9);
});
