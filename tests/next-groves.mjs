import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {groveWake,groveWings,createAtmosphere} from '../arena/atmosphere.mjs';
const B=createRequire(import.meta.url)('babylonjs'),engine=new B.NullEngine(),scene=new B.Scene(engine);
const a={x:20,z:0,y:0,seed:1,pink:true,height:30},f={mode:'ultimate',life:.5,max:1,windup:.25,a:{x:0,y:0},reach:100,angle:0,cone:true};
assert.equal(groveWake(a,{combatFx:[f]}),.8);
assert.equal(groveWake({...a,x:-20},{combatFx:[f]}),0);
assert.equal(groveWake(a,{combatFx:[{...f,life:.9}]}),0);
assert.equal(groveWake(a,{player:{x:20,y:0,hp:1}}),1);
assert.equal(groveWings(assert.fail,{n:17,max:18},a,0,1,1),false);
assert.equal(groveWings(assert.fail,{n:0,max:18},a,0,1,0),false);
globalThis.location={search:'?nextControls=1'};
const art=createAtmosphere(B,scene,true,false),w={index:0,groves:Array(16).fill(a)},v={cam:{x:0,y:0},player:{hp:1,x:0,y:0},time:1,cw:640,ch:320,scale:1,combatFx:[]};
const mesh=scene.getMeshByName('sakura flakes');
for(let i=0;i<240;i++){
 v.time=i/120;art.update(v,w,()=>0,{firefly:i<120?0:1});
 assert.equal(mesh.thinInstanceCount,18);
 assert(mesh.thinInstanceGetWorldMatrices().every(m=>m.m.every(Number.isFinite)));
}
v.scale=.1;art.update(v,w,()=>0);assert(!mesh.isEnabled());
console.log('240 day/night frames, 18 mobile slots, overview off');art.dispose();engine.dispose();