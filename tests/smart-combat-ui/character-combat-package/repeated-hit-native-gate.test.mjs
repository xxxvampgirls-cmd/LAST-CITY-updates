// Source-only validator regression: these fabricated rows only check fail-closed
// receipt logic. They are not native gameplay evidence and are never written to receipt.
import test from 'node:test';
import assert from 'node:assert/strict';
import {validateHitPair} from './capture-phase9-repeated-hit-native.mjs';
function frame(time,hp,recoilUntil,phase,delta){
 const hit=Math.min(1,(recoilUntil-time)/.18),matrix=Array.from({length:16},(_,i)=>i===0?delta:i%5===0?1:0);
 return {id:0,native:true,backend:'WebGL',rigs:10,time,clock:time,actor:{id:0,time,hp,recoilUntil,hit,alive:true,priorityHit:true},owner:{id:42,drawn:true,drawError:0,bones:17},clip:{name:'Hit_Knockback',started:true,from:0,to:60,frame:phase*60,phase,weight:.8,ownerTrackCount:20,keyWitness:[{before:{frame:0,value:[0,0,0,1]},after:{frame:60,value:[0,.2,0,.98]}}]},bones:[{name:'Spine',final:matrix}],hud:{unchanged:true}};
}
function pair(){
 const base={id:0,team:0,attackerTeam:1,sameSpace:true,los:true,protected:false};
 return {first:{...base,serial:1,time:1,before:100,after:90,recoilBefore:null,recoilAfter:1.18},second:{...base,serial:2,time:1.12,before:90,after:80,recoilBefore:1.18,recoilAfter:1.30},
 firstFrame:frame(1,90,1.18,0,0),preFrame:frame(1.08,90,1.18,1/3,.1),secondFrame:frame(1.12,80,1.30,0,.01)};
}
test('validator requires actual legal pair, exact owner draw, phase reset and changed pose; synthetic shape only',()=>{
 const q=pair();assert.deepEqual(validateHitPair(q),{stockLegalFreshPair:true,actualNativeOwnerAndClocks:true,authorClipReset:true,drawnPoseChange:true});
});
test('missing/illegal/late/same-tick contacts, malformed metadata, wrong owner or clip never pass',()=>{
 const attacks=[q=>{q.second=undefined},q=>{q.second.time=1.18},q=>{q.second.time=1},q=>{q.second.protected=true},q=>{q.second.los=false},q=>{q.second.sameSpace=false},q=>{q.second.attackerTeam=0},q=>{q.second.recoilBefore=1.15},q=>{q.second.recoilAfter=1.18},q=>{q.secondFrame.clip.name='Idle_Loop'},q=>{q.secondFrame.owner.id=41},q=>{q.secondFrame.owner.drawn=false},q=>{q.secondFrame.owner.drawError=1},q=>{q.secondFrame.actor.priorityHit=false},q=>{q.secondFrame.hud.unchanged=false},q=>{q.secondFrame.clip.keyWitness=[]},q=>{q.secondFrame.clip.phase=.5;q.secondFrame.clip.frame=30},q=>{q.secondFrame.bones=q.preFrame.bones},q=>{q.preFrame.clip.weight=0},q=>{q.secondFrame.time=1.13},q=>{q.secondFrame.actor.hp=90}];
 for(const bad of attacks){const q=pair();bad(q);assert.ok(!Object.values(validateHitPair(q)).every(Boolean),String(bad));}
});
