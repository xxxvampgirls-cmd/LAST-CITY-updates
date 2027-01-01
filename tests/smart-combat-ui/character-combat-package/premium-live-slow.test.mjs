import test from 'node:test';
import assert from 'node:assert/strict';
import {planPremiumFrame} from '../../../arena/premium-effect-factory.mjs';
import * as visuals from '../../../arena/effect-visuals-catalog.mjs';
const hero=(id=0,extra={})=>({id,x:100+id,y:150,angle:.4,stealthAlpha:1,personality:{hpRatio:.8,intent:'idle'},slowStatus:{remaining:1.25,scale:.82},...extra});
const plan=(heroes,opts={liveSlow:true},extra={})=>planPremiumFrame({time:8,player:{team:0,i:0},combatFx:[],heroes,...extra},{index:0},()=>12,opts);
test('actual visible slow status selects at most two recipients, prioritizes local hero and uses bounded foot cues',()=>{
 const p=plan([hero(7),hero(4),hero(0)]);
 assert.deepEqual([...p.slows],[0,4]);assert.equal(p.effects.length,2);assert.equal(p.expected,4);
 assert.deepEqual(p.effects[0].position,[100,12,150]);assert.equal(p.effects[0].kind,'slow');assert.equal(p.effects[0].variant,'classic-live-slow');
 assert.ok(p.effects.every(e=>e.particleBudget===0&&e.progress>=0&&e.progress<1));
});
test('rejects concealed, dead, dashing, expired, invalid, absent or disabled status',()=>{
 const bad=[hero(1,{stealthAlpha:.45}),hero(2,{personality:{hpRatio:0,intent:'death'}}),hero(3,{dash:true}),hero(4,{slowStatus:{remaining:0,scale:.7}}),hero(5,{slowStatus:{remaining:2,scale:1}}),hero(6,{slowStatus:null}),hero(7,{slowStatus:{remaining:NaN,scale:.82}})];
 assert.equal(plan(bad).expected,0);assert.equal(plan([hero()],{liveSlow:false}).expected,0);assert.equal(plan([hero()],{liveSlow:true},{quietLight:true}).expected,0);
});
test('two short raised cold streaks, no ground area or additional particle pool',()=>{
 const rows=[];visuals.emitLiveSlowAccent((...args)=>rows.push(args),100,12,150,.4,.3);
 assert.deepEqual(rows.map(r=>r[0]),['streak','streak']);
 assert.ok(rows.every(r=>r[2]>12&&r[4]<15&&r[6]<18&&r[9]>0&&r[10]>=0&&r[10]<=1));
});
test('render snapshot reads the stock speed policy and does not alter status or dash mechanics',async()=>{
 const fs=await import('node:fs');const vm=await import('node:vm');
 const src=fs.readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
 const body=src.slice(src.indexOf('function renderCastContext(h)'),src.indexOf('function renderModern3D(detail)'));
 const pet=fs.readFileSync(new URL('../../../arena/classic-pet-battle-progression.js',import.meta.url),'utf8');const c=vm.createContext({time:10,premiumLiveSlow:true,alive:h=>h.hp>0,partyFoxOn:false,partyFoxWinner:null,window:{ClassicCastContext:{createCastContext:()=>({}),updateCastContext:()=>{}}}});
 vm.runInContext(pet,c);vm.runInContext(body,c);
 let h={team:0,i:0,hp:100,x:1,y:2,petSlowUntil:11.25};
 const before=h.petSlowUntil;assert.equal(c.renderCastContext(h).slowStatus.scale,.82);assert.equal(h.petSlowUntil,before);
 h.petFrostUntil=11;assert.equal(c.renderCastContext(h).slowStatus.scale,.7);
 h.dashMotion={end:10.5};assert.equal(c.renderCastContext(h).slowStatus,undefined);
 h.dashMotion=null;h.hp=0;assert.equal(c.renderCastContext(h).slowStatus,undefined);
 h.hp=100;c.time=12;assert.equal(c.renderCastContext(h).slowStatus,undefined);
 c.time=10;c.premiumLiveSlow=false;assert.equal(c.renderCastContext(h).slowStatus,undefined);
});
