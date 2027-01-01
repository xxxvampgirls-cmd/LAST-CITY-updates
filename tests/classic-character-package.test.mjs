import test from 'node:test';import assert from 'node:assert/strict';
import {reverseNeutralBlend} from '../arena/classic-motion-transition.mjs';
import {identify,weightsOf,compatible,frameAt} from '../arena/character-rig.mjs';
const smooth=x=>x*x*(3-2*x);
const a={name:'Walk_Fwd_Loop'},b={name:'Jog_Fwd_Loop'};
const state=fade=>({premiumMotion:true,active:b,previous:a,fade,loop:true,previousLoop:true,serial:'neutral',previousSerial:'neutral'});
test('reversal keeps both existing groups and exactly their current weights',()=>{for(const x of [0,.1,.35,.5,.9,.999]){const u=state(x);assert.equal(reverseNeutralBlend(u,a,true,'neutral',false,10),true);assert.equal(u.active,a);assert.equal(u.previous,b);assert.ok(Math.abs(smooth(u.fade)-(1-smooth(x)))<1e-12);assert.equal(u.began,10)}});
test('attack, cast, death, forced preview and legacy paths never reuse a stale animation',()=>{for(const change of [{serial:'cast'},{previousSerial:'strike:4'},{previousLoop:false},{premiumMotion:false},{fade:1},{loop:false}]){const u={...state(.4),...change};assert.equal(reverseNeutralBlend(u,a,true,'neutral',false,10),false);assert.equal(u.active,b)}assert.equal(reverseNeutralBlend(state(.4),a,true,'neutral',true,10),false)});
test('Codex rig profiles distinguish quadrupeds, humanoids and unknown assets without mutating bones',()=>{const asset=names=>({skeletons:[{bones:names.map(name=>({name}))}]});assert.deepEqual(identify(asset(['FrontLowerLeg_L','FrontLowerLeg_R','BackLowerLeg_L','BackLowerLeg_R','Tail_1'])),{id:'fox',family:'quadruped'});assert.equal(identify(asset(['Hips','LeftFoot','RightFoot','LeftHand','RightHand'])).id,'sakura');const unknown=asset(['Hips']);assert.equal(compatible(unknown,unknown),false);assert.equal(frameAt({from:30,to:75},2),75);const m={skeleton:unknown.skeletons[0],getTotalVertices:()=>1,getVerticesData:n=>({matricesWeights:[1,0,0,0],matricesIndices:[9,0,0,0]})[n]};assert.equal(weightsOf({meshes:[m]}).bad,1)});

import {floorContact} from '../arena/classic-feet.mjs';
function contactFixture({count=4,weights=[.6,.4,0,0],extra=[0,0,0,0],missing=false}={}){
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const palette=Float64Array.from(Array.from({length:9},(_,i)=>{const m=identity.slice();m[13]=i*.2;return m}).flat());
 const data={position:[0,0,0],matricesIndices:[1,2,3,4],matricesWeights:weights,...(missing?{}:{matricesIndicesExtra:[5,6,7,8],matricesWeightsExtra:extra})};
 const root={position:{y:0}},mesh={numBoneInfluencers:count,getVerticesData:k=>data[k],getBoundingInfo:()=>({boundingBox:{minimum:{x:0,y:0,z:0},maximum:{x:1,y:1,z:1}}}),skeleton:{prepare(){},getTransformMatrices:()=>palette},computeWorldMatrix:()=>({m:identity})};
 return {root,mesh};
}
test('sole probes preserve four-influence result and account for eight GPU influences',()=>{
 const correction=(config,height=0,limit=10)=>{const {root,mesh}=contactFixture(config);floorContact(mesh,root,()=>height,limit)();return root.position.y};
 const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-12);
 near(correction({}),-.28);
 near(correction({count:8}),-.28);
 near(correction({count:8,weights:Array(4).fill(.125),extra:Array(4).fill(.125)}),-.9);
 near(correction({},.5),.22);
 near(correction({},0,.1),-.1);
 near(correction({count:8,missing:true}),0);
});
