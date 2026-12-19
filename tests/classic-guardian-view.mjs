import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guardianCastVisual, guardianLabelHeight, GUARDIAN_RELEASE_POSE} from '../arena/classic-guardian-view.mjs';

test('skeletal preparation reaches exact original warning deadline; release completes once',()=>{
 const w={at:12,radius:87,damage:20}, unit={warning:w,hp:540};let v;
 v=guardianCastVisual(v,unit,10.76);
 assert.deepEqual([v.action,v.frame],['Warning',0]);
 v=guardianCastVisual(v,unit,11.8);
 assert.ok(v.frame>0&&v.frame<GUARDIAN_RELEASE_POSE);
 v=guardianCastVisual(v,{...unit,warning:null},12);
 assert.deepEqual([v.action,v.frame],['Release',GUARDIAN_RELEASE_POSE]);
 assert.ok(guardianCastVisual(v,{...unit,warning:null},12.1).frame>v.frame);
 assert.equal(guardianCastVisual(v,{...unit,warning:null},12.55),null);
 assert.deepEqual(w,{at:12,radius:87,damage:20});
});
test('death, early warning cancellation and expired unobserved casts do not invent a strike',()=>{
 const tracked=guardianCastVisual(null,{hp:540,warning:{at:5}},4);
 assert.equal(guardianCastVisual(tracked,{hp:540},4.1),null);
 assert.equal(guardianCastVisual(tracked,{hp:0},5),null);
 assert.equal(guardianCastVisual(null,{hp:540},5),null);
 const early=guardianCastVisual(null,{hp:540,warning:{at:5}},4.99);
 assert.ok(early.frame>GUARDIAN_RELEASE_POSE*.8);
});
test('high HUD anchor only applies to the Guardian legacy rig already present',()=>{
 assert.equal(guardianLabelHeight({kind:'guardian'}, {type:'lord2',visualHeight:139}, 60),150);
 assert.equal(guardianLabelHeight({kind:'guardian'},null,60),60);
 assert.equal(guardianLabelHeight({kind:'hero'}, {type:'lord2',visualHeight:139}, 57),57);
 assert.equal(guardianLabelHeight({kind:'guardian'}, {type:'lord2',visualHeight:NaN},60),60);
});
test('enraged countdown ramps across its own shorter game warning',()=>{
 const z={hp:140,max:540,warning:{at:6,damage:34}};
 assert.equal(guardianCastVisual(null,z,6-.87).frame,0);
 assert.ok(guardianCastVisual(null,z,6-.3).frame>.3);
 assert.equal(guardianCastVisual(null,z,6).frame,GUARDIAN_RELEASE_POSE);
});
