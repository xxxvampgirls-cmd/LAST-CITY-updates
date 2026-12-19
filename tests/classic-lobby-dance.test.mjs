import test from 'node:test';
import assert from 'node:assert/strict';
import { BEAT, OFFSET, phaseAt, profileFor, createDance } from '../arena/classic-lobby-dance.mjs';
test('song clock maps eight beats to a seamless, deterministic phrase',()=>{
 assert.equal(phaseAt(0),0);
 assert.equal(phaseAt(OFFSET),0);
 assert.ok(Math.abs(phaseAt(OFFSET + 4.25*BEAT)-4.25)<1e-9);
 assert.ok(phaseAt(OFFSET + 8*BEAT)<1e-9);
 assert.ok(phaseAt(103)<8);
 assert.equal(phaseAt(NaN),0);
});
test('all ten heroes have different full-body choreography',()=>{
 const profiles=Array.from({length:10},(_,id)=>profileFor(id));
 assert.equal(new Set(profiles.map(JSON.stringify)).size,10);
 for(const clip of profiles) {
  assert.equal(clip.length,8);
  assert.equal(new Set(clip.map(JSON.stringify)).size,8);
  for(const frame of clip) for(const bone of ['pelvis','chest','head','shoulder-1','shoulder1','hip-1','hip1','knee-1','knee1']) assert.equal(frame[bone].length,3,bone);
 }
});
test('skeletal driver seeks the true track, restores the resting pose, and clips remain distinct',()=>{
 class Q {
  constructor(x=0,y=0,z=0,w=1){Object.assign(this,{x,y,z,w});}
  clone(){return new Q(this.x,this.y,this.z,this.w)}
  multiply(q){return new Q(this.x+q.x,this.y+q.y,this.z+q.z)}
  static FromEulerAngles(x,y,z){return new Q(x,y,z);}
  static Slerp(a,b,x){return new Q(a.x+(b.x-a.x)*x,a.y+(b.y-a.y)*x,a.z+(b.z-a.z)*x);}
 }
 const names=Object.keys(profileFor(0)[0]);
 const rigs=()=>[...names.map(name=>({name,rotationQuaternion:new Q()})), {name:'weapon',rotationQuaternion:new Q(1,2,3)}];
 const a=rigs(),b=rigs();
 const p=createDance({Quaternion:Q},[{bones:a}],0);
 const q=createDance({Quaternion:Q},[{bones:b}],1);
 assert.equal(p.tracks,names.length);
 p.apply(OFFSET+BEAT*2.5,1);q.apply(OFFSET+BEAT*2.5,1);
 assert.notDeepEqual(a.map(x=>x.rotationQuaternion),b.map(x=>x.rotationQuaternion));
 assert.deepEqual(a.at(-1).rotationQuaternion,new Q(1,2,3));
 p.apply(0,0);
 assert.ok(a.slice(0,-1).every(x=>x.rotationQuaternion.x===0&&x.rotationQuaternion.y===0&&x.rotationQuaternion.z===0));
});
