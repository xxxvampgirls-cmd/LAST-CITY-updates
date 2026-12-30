import test from 'node:test';
import assert from 'node:assert/strict';
import {EffectFactory} from './effect-factory.mjs';
const kinds=['impact','trail','zone','wave','shield','dash','slow','respawn'];
test('all 8 types, stable independent deterministic state and progress',()=>{
 const a=new EffectFactory(),b=new EffectFactory();
 for(const f of [a,b]){kinds.forEach((kind,i)=>assert.ok(f.emit(kind,{x:i,y:1,z:-2,team:i%2,seed:i,rotation:.5,variant:i===7?'death':'base',duration:2})));f.step(.5)}
 assert.deepEqual(a.snapshot(),b.snapshot());
 for(const e of a.snapshot().effects){assert.equal(e.progress,.25);assert.equal(e.age,.5);assert.equal(e.duration,2)}
 assert.equal(a.snapshot().effects.at(-1).variant,'death');
 a.step(1.5);assert.equal(a.snapshot().effects.length,0);
});
test('cap effects and particles and preserve telegraph lifetime across adaptive changes',()=>{
 const f=new EffectFactory({maxEffects:2,maxParticles:8});
 const id=f.emit('zone',{duration:2,distance:99999});
 f.emit('impact');f.emit('wave',{duration:1});
 assert.equal(f.snapshot().effects.length,2);
 f.step(.25);f.setQuality('low');
 let e=f.snapshot().effects.find(x=>x.id===id);assert.equal(e.duration,2);assert.equal(e.age,.25);
 assert.ok(f.snapshot().stats.particles<=8);
 f.step(1.75);assert.equal(f.snapshot().effects.length,0);
});
test('far decorations suppressed; invalid values rejected; snapshots isolated; reset reuses slots',()=>{
 const f=new EffectFactory({quality:'low',maxEffects:1,maxParticles:0});
 assert.equal(f.emit('trail',{distance:99999}),null);
 assert.equal(f.emit('unknown'),null);
 assert.equal(f.emit('impact',{x:NaN}),null);
 assert.equal(f.emit('impact',{duration:-1}),null);
 f.emit('shield',{x:1});const s=f.snapshot();s.effects[0].position[0]=999;
 assert.equal(f.snapshot().effects[0].position[0],1);
 assert.throws(()=>f.step(-1));f.reset();assert.equal(f.snapshot().effects.length,0);
 assert.equal(f.emit('respawn',{variant:'death'}),1);
 assert.equal(f.snapshot().stats.poolCapacity,1);
});
test('full critical pool declines new event without changing existing lifetime',()=>{
 const f=new EffectFactory({maxEffects:1,maxParticles:2});
 const id=f.emit('wave',{duration:.7});
 assert.equal(f.emit('zone'),null);
 f.setAdaptiveScale(0);
 assert.deepEqual(f.snapshot().effects.map(x=>[x.id,x.duration,x.particleBudget]),[[id,.7,0]]);
 f.step(.7);assert.equal(f.snapshot().stats.expired,1);
});
test('synthetic 5x5 burst cannot exceed caps, deterministic replay',()=>{
 const run=()=>{
  const f=new EffectFactory({maxEffects:48,maxParticles:256});
  for(let t=0;t<1800;t++){
   const q=['low','high','ultra'][Math.floor(t/600)];if(t%600===0)f.setQuality(q);
   for(let hero=0;hero<10;hero++)if((t+hero)%7===0)f.emit(kinds[(t+hero)%8],{seed:t*10+hero,team:hero<5?0:1,distance:(hero*99+t)%900});
   f.step(1/60);const s=f.snapshot();
   assert.ok(s.effects.length<=48&&s.stats.particles<=256);
   assert.equal(s.stats.particles,s.effects.reduce((n,e)=>n+e.particleBudget,0));
  }
  f.step(60);assert.equal(f.snapshot().stats.active,0);return f.snapshot();
 };
 assert.deepEqual(run(),run());
});
