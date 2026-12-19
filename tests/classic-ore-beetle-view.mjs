import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isOreBeetle, oreDeathPose, ORE_DEATH_JOINTS, makeOreBeetleDeath} from '../arena/classic-ore-beetle-view.mjs';
test('only the Ore Beetle uses the articulated finish, never Scarab',()=>{
 assert.equal(isOreBeetle({name:'Рудный жук',kind:'camp'}),true);
 assert.equal(isOreBeetle({name:'Скарабей',kind:'camp'}),false);
 assert.equal(isOreBeetle({name:'Рудный жук',kind:'hero'}),false);
});
test('ore beetle collapse starts in the old rest pose and ends face down with bent legs, not an 80° roll',()=>{
 const start=oreDeathPose(0),end=oreDeathPose(1);
 assert.equal(Object.keys(start.joints).length,24);
 assert.equal(ORE_DEATH_JOINTS.length,24);
 assert.ok(Object.values(start.joints).flat().every(x=>x===0));
 assert.ok(start.y===0&&end.y<-.35&&end.y>-.7);
 assert.ok(Math.abs(end.joints.Root[2])<Math.PI/12);
 assert.ok(end.joints.L_Leg0_Knee[2]<-.2&&end.joints.R_Leg0_Knee[2]>.2);
 assert.deepEqual(end,oreDeathPose(2));
});
test('incompatible rig leaves the shipped visual fallback rather than creating a partial pose',()=>{
 assert.equal(makeOreBeetleDeath(null,null,null),null);
 assert.equal(makeOreBeetleDeath(null,null,{bones:[{getTransformNode:()=>({name:'Root'})}]}),null);
});
