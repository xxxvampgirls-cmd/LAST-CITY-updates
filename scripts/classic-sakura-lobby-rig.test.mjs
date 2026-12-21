import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDance,BEAT,OFFSET} from '../arena/classic-lobby-dance.mjs';
class Q {
 constructor(p=[0,0,0]){this.p=p}
 static FromEulerAngles(...p){return new Q(p)}
 clone(){return new Q([...this.p])}
 multiply(other){return new Q(this.p.map((v,i)=>v+other.p[i]))}
 static Slerp(a,b,t){return new Q(a.p.map((n,i)=>n+(b.p[i]-n)*t))}
}
test('the 22-joint Sakura rig binds sixteen dance tracks without touching fingers or shoulder bases',()=>{
 const names='Hips Spine Chest UpperChest Neck Head LeftShoulder LeftUpperArm LeftLowerArm LeftHand RightShoulder RightUpperArm RightLowerArm RightHand LeftUpperLeg LeftLowerLeg LeftFoot LeftToes RightUpperLeg RightLowerLeg RightFoot RightToes'.split(' ');
 const bones=names.map(name=>({name,rotationQuaternion:new Q()}));
 const dance=createDance({Quaternion:Q},[{bones}],0);
 assert.equal(dance.tracks,16);
 dance.apply(OFFSET+BEAT*2.4,1);
 assert.notDeepEqual(bones.find(b=>b.name==='LeftUpperArm').rotationQuaternion.p,[0,0,0]);
 assert.notDeepEqual(bones.find(b=>b.name==='RightUpperLeg').rotationQuaternion.p,[0,0,0]);
 assert.deepEqual(bones.find(b=>b.name==='LeftShoulder').rotationQuaternion.p,[0,0,0]);
 assert.ok(Math.abs(dance.phase-2.4)<1e-10);
});
