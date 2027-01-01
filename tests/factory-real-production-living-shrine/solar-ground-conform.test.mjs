import test from 'node:test';import assert from 'node:assert/strict';
import {planSolarGroundTrace} from '../../arena/solar-ground-trace.mjs';
const event={a:{x:700,y:600},mode:'surface-reaction',surfaceReaction:'tanuki-solar',contactKind:'cast-origin',style:4,angle:.18,life:1,max:1.25};
const v={player:{team:0},combatFx:[event]},w={index:0,size:3000,river:{blocked:()=>false},rocks:[],bush:[],bases:[],towers:[],camps:[],bosses:[]};
const height=(x,z)=>12+.38*(x-700)-.25*(z-600);
test('existing cast on a steep slope produces bounded contact-following instances not a flying flat plane',()=>{
 const e=planSolarGroundTrace(v,w,height,{enabled:true});assert.ok(e,'steep legal ground must have a trace');assert.ok(e.samples.length>=3&&e.samples.length<=8);
 for(const q of e.samples){assert.equal(q.length,13);const [X,Y,Z,sx,,sz,angle,,,,,dyX,dyZ]=q;for(const u of [-.12,0,.12])for(const t of [-1,0,1]){const x=X+Math.cos(angle)*sx*u+Math.sin(angle)*sz*t,z=Z-Math.sin(angle)*sx*u+Math.cos(angle)*sz*t,delta=Y+dyX*u+dyZ*t-height(x,z);assert.ok(delta>=.08-1e-8&&delta<=.62+1e-8,delta);}}
});
test('water, protected objects, hidden/foreign/expired or unknown events stay rejected',()=>{
 for(const q of [{...w,river:{blocked:()=>true}},{...w,bush:[{x:700,y:600,r:100}]},{...w,towers:[{x:700,y:600,r:100}]}])assert.equal(planSolarGroundTrace(v,q,height,{enabled:true}),null);
 assert.equal(planSolarGroundTrace({...v,player:{team:1}},w,height,{enabled:true}),null);
 assert.equal(planSolarGroundTrace({...v,combatFx:[{...event,life:0}]},w,height,{enabled:true}),null);
 assert.equal(planSolarGroundTrace({...v,combatFx:[{...event,contactKind:'unknown'}]},w,height,{enabled:true}),null);
 assert.equal(planSolarGroundTrace(v,w,height,{enabled:false}),null);
});
test('curved terrain uses only safe sampled patches, fades and never creates a mark over a hard cliff',()=>{
 const curved=(x,z)=>height(x,z)+.004*(x-700)**2;const e=planSolarGroundTrace(v,w,curved,{enabled:true});assert.ok(e?.samples.length);
 const faded=planSolarGroundTrace({...v,combatFx:[{...event,life:.3}]},w,curved,{enabled:true});assert.ok(faded.samples.every(q=>q[7]<.15));
 const cliff=(x,z)=>(Math.floor(x*10)%2===0?100:0)+(Math.floor(z*10)%2===0?60:0);assert.equal(planSolarGroundTrace(v,w,cliff,{enabled:true}),null);
});
test('same immutable cast origin reuses its projected footprints and only fades',()=>{
 let calls=0;const ground=(x,z)=>{calls++;return height(x,z)},cache=new WeakMap();
 const a=planSolarGroundTrace(v,w,ground,{enabled:true,cache});assert.ok(a);const n=calls;
 const b=planSolarGroundTrace({...v,combatFx:[{...event,life:.6}]},w,ground,{enabled:true,cache});assert.ok(b);assert.equal(calls,n+1,'only center height read after initial fit');assert.ok(b.samples.every(q=>q[7]<a.samples[0][7]));
});
test('real Babylon pool uploads projected transforms and releases the mark without extra meshes or materials',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),B=require(process.env.BABYLON_CJS||'/tmp/babylon.cjs');
 const {createEffectVisuals}=await import('../../arena/effect-visuals-catalog.mjs'),{planPremiumFrame}=await import('../../arena/premium-effect-factory.mjs');
 const E=new B.NullEngine(),scene=new B.Scene(E),art=createEffectVisuals(B,scene,{maxEffects:16,maxParticles:0}),initial=[scene.meshes.length,scene.materials.length];
 try{
  const p=planPremiumFrame(v,w,height,{solarGround:true,solarCache:new WeakMap()});
  assert.equal(p.expected,p.solarGroundInstances);assert.ok(p.expected>=3&&p.expected<=8);assert.equal(art.update({effects:p.effects}),true);
  const streak=scene.meshes.find(m=>m.name==='LAST CITY / VFX /streak'),mat=streak._thinInstanceDataStorage.matrixData,col=streak._userThinInstanceBuffersStorage.data.instanceColor;
  assert.equal(streak.thinInstanceCount,p.expected);assert.equal(art.info().drawBatches,1);assert.deepEqual([scene.meshes.length,scene.materials.length],initial);
  for(let i=0;i<p.expected;i++){const q=p.effects[0].samples[i],m=mat.slice(i*16,i*16+16);assert.equal(m[1],Math.fround(q[11]));assert.equal(m[9],Math.fround(q[12]));assert.deepEqual(Array.from(col.slice(i*4,i*4+4)),[...q.slice(8,11),q[7]].map(Math.fround));}
  art.update({effects:[]});assert.equal(streak.thinInstanceCount,0);assert.equal(streak.isEnabled(),false);assert.deepEqual([scene.meshes.length,scene.materials.length],initial);
 }finally{art.dispose();scene.dispose();E.dispose();}
});
