import {test} from 'node:test';
import assert from 'node:assert/strict';
import {heroHabit, samplePersonality} from '../arena/classic-personality.mjs';
test('All ten heroes have distinct, infrequent contextual signature gestures',()=>{
 const profiles=[];
 for(let id=0;id<10;id++){
  let selected=null;
  for(let t=4;t<30;t+=.05){const x=heroHabit(id,{rest:t,threat:Infinity,intent:'idle'});if(x&&x.phase>.35&&x.phase<.65){selected=x;break}}
  assert.ok(selected,'missing gesture '+id);profiles.push(selected.name);
  const pose=samplePersonality(id,{mode:'habit',phase:.5,weight:1});
  const begin=samplePersonality(id,{mode:'habit',phase:0,weight:1}),end=samplePersonality(id,{mode:'habit',phase:1,weight:1});
  assert.ok(pose.some(x=>Math.abs(x)>.08));assert.ok(begin.every(x=>x===0)&&end.every(x=>x===0),'gesture must settle');
 }
 assert.equal(new Set(profiles).size,10);
});
test('Does not interrupt movement, danger, hit, recall, cast, victory or death',()=>{
 for(const intent of ['run','walk','retreat','hurt','dash','cast','strike','recover','guard','victory','death','spawn','recall']){
  for(let t=0;t<40;t+=.3)assert.equal(heroHabit(1,{rest:t,threat:Infinity,intent}),null)
 }
 for(let t=0;t<40;t+=.3)assert.equal(heroHabit(1,{rest:t,threat:150,intent:'idle'}),null)
 assert.equal(heroHabit(1,{rest:1,threat:Infinity,intent:'idle'}),null)
});
