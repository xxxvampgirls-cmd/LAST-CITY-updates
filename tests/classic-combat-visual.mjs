import test from 'node:test';import assert from 'node:assert/strict';
import {strikeVariation,contactPhase} from '../arena/classic-combat-visual.mjs';
test('five discrete strike choices, no immediate repeat within or across rounds',()=>{
 for(let hero=0;hero<10;hero++){
  const keys=Array.from({length:31},(_,j)=>strikeVariation(hero,j+1));
  assert.equal(new Set(keys).size,5);
  assert.ok(keys.slice(1).every((k,i)=>keys[i]!==k));
 }
});
test('animation reaches weapon contact when the existing unchanged hit is due',()=>{
 for(const [hit,clip] of [[.29,.48],[.75,.45],[.4,.72]]){
  assert.equal(contactPhase(0,hit,clip),0);
  assert.equal(contactPhase(hit,hit,clip),clip);
  assert.equal(contactPhase(1,hit,clip),1);
 }
});
