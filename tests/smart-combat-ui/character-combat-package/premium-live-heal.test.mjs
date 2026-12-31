import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {planPremiumFrame} from '../../../arena/premium-effect-factory.mjs';
const source=fs.readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
const hero={id:0,x:100,y:150,angle:.4,stealthAlpha:1,personality:{hpRatio:.8,intent:'idle'}};
const record={a:{x:100,y:150},float:'+90',col:'#9be89b',life:.8,max:1,healCue:{owner:0,amount:90}};
const plan=(combatFx=[record],heroes=[hero],opts={liveHeal:true},extra={})=>planPremiumFrame({time:8.4,player:{team:0,i:0},cam:{x:100,y:150},combatFx,heroes,...extra},{index:0},()=>12,opts);
test('stock positive heal creates exactly one bounded restorative effect, never a shield',()=>{
 const p=plan();assert.equal(p.heals?.size,1);assert.equal(p.expected,3);assert.equal(p.effects.length,1);
 assert.equal(p.effects[0].kind,'heal');assert.equal(p.effects[0].team,3);assert.equal(p.effects[0].particleBudget,0);
 assert.deepEqual(p.effects[0].position,[100,12,150]);assert.equal(p.shields.size,0);
});
test('rejects full-health zero, enemy/hidden/dead, malformed, expired and disabled cues',()=>{
 for(const f of [{...record,healCue:{owner:0,amount:0}},{...record,healCue:{owner:1,amount:90}},{...record,healCue:{owner:0,amount:91}},{...record,healCue:{owner:0,amount:90},life:0},{...record,life:1.1},{...record,healCue:null}])
  assert.equal(plan([f]).expected,0);
 assert.equal(plan([record],[{...hero,stealthAlpha:.4}]).expected,0);
 assert.equal(plan([record],[{...hero,personality:{hpRatio:0,intent:'death'}}]).expected,0);
 assert.equal(plan([record],[hero],{liveHeal:false}).expected,0);
 assert.equal(plan([record],[hero],{liveHeal:true},{quietLight:true}).expected,0);
 assert.equal(plan([record,record]).expected,3);
});
test('actual spell producer preserves HP/cooldown, emits only positive bounded health gain',()=>{
 const spell=source.slice(source.indexOf('function spell(){'),source.indexOf("$('lobby').addEventListener('click'",source.indexOf('function spell(){')));
 for(const [hp,flag,kind,gain] of [[100,true,'heal',90],[260,true,'heal',40],[300,true,'heal',0],[100,false,'heal',90],[100,true,'shield',0]]){
  const player={hp,max:300,team:0,i:0,x:100,y:150,angle:0},fx=[];
  const c=vm.createContext({player,fx,time:20,spellCd:0,idx:0,premiumLiveHeal:flag,profile:{spell:kind},kickoffActive:()=>false,inMatch:true,over:false,paused:false,menuOpen:false,exitOpen:false,rotateBlocked:false,alive:()=>true,cancelRecall:()=>{},say:()=>{}});
  vm.runInContext(spell,c);c.spell();
  assert.equal(player.hp,hp+gain);assert.equal(c.spellCd,42);
  assert.equal(fx.length,flag&&gain>0?1:0);
  if(fx.length){assert.equal(fx[0].healCue.amount,gain);assert.equal(fx[0].healCue.owner,0);}
 }
});
test('positive recovery rises with the actual living recipient instead of a fixed ground marker',()=>{
 const moved={...hero,x:114,y:177};
 const p=plan([record],[moved]);
 assert.deepEqual(p.effects[0].position,[114,12,177]);
 assert.equal(plan([record],[{...moved,x:NaN}]).expected,0);
});
test('restorative accent uses two upward brush strokes and a small elevated crescent, no ground ring',async()=>{
 const {emitLiveHealAccent}=await import('../../../arena/effect-visuals-catalog.mjs');
 const phases=[.05,.35,.65,.95].map(p=>{
  const rows=[];emitLiveHealAccent((...args)=>rows.push(args),100,12,150,.4,3,p);
  assert.deepEqual(rows.map(r=>r[0]),['streak','streak','arc']);
  assert.ok(rows.every(r=>r[2]>12&&r[9]>0&&r[10]>=0&&r[10]<=1));
  assert.ok(rows.slice(0,2).every(r=>Math.abs(r[11]+Math.PI/2)<1e-9));
  assert.ok(rows.every(r=>Math.hypot(r[1]-100,r[3]-150)<20));
  assert.ok(rows.every(r=>r[4]<22&&r[6]<22));
  return rows;
 });
 assert.ok(phases[2][0][2]>phases[0][0][2]);
 assert.ok(phases[3][0][9]<phases[1][0][9]);
});
