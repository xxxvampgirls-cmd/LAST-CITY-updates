import {test} from 'node:test';
import assert from 'node:assert/strict';
import {impactDelay,motionProfile,presentationClip} from '../arena/classic-motion.mjs';
test('Oni uses bespoke visual names for normal shot and burst, without changing other hero profiles',()=>{
 const p=motionProfile(3);
 assert.equal(p.strikes[0],'Bow_Shoot');
 assert.equal(impactDelay({team:0,i:3,period:.68,sequence:1}),null);
 assert.equal(presentationClip(3,'Bow_Shoot'),'Oni_Resonator_Shot');
 assert.equal(presentationClip(3,'OverhandThrow'),'Oni_Resonator_Burst');
 assert.equal(presentationClip(2,'OverhandThrow'),'OverhandThrow');
 assert.equal(presentationClip(5,'OverhandThrow'),'Sword_Regular_C');
});
