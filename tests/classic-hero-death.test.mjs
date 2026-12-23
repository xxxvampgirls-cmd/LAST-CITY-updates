import {test} from 'node:test';import assert from 'node:assert/strict';
let D;try{D=await import('../arena/classic-hero-death.mjs')}catch{}
test('death remains solid during fall then gently fades within existing 1.5 second visual window',()=>{
 assert.ok(D,'missing hero death visual module');
 assert.equal(D.deathVisual(0).alpha,1);assert.equal(D.deathVisual(.65).alpha,1);
 assert.ok(D.deathVisual(1.05).alpha<1&&D.deathVisual(1.05).alpha>0);
 assert.equal(D.deathVisual(1.5).alpha,0);assert.equal(D.deathVisual(2).alpha,0);
 assert.ok(D.deathVisual(1.25).alpha<D.deathVisual(.95).alpha);
 assert.equal(D.deathVisual(.4).particleAlpha,0);assert.ok(D.deathVisual(1).particleAlpha>0);
});
test('corpse ground correction lifts sinking body and never sinks early fall into terrain',()=>{
 assert.ok(D,'missing hero death visual module');
 assert.equal(D.corpseLift(-8,.25),8.6);
 assert.equal(D.corpseLift(3,.25),0);
 assert.ok(D.corpseLift(5,1.4)<0);
 assert.equal(D.corpseLift(NaN,1),0);
});
test('skin probes include upper body and all eight weights, sample terrain at transformed XZ',()=>{
 assert.ok(D,'missing hero death visual module');
 const p=new Float32Array([0,0,0,0,3,0,1,2,0]);
 const ids=new Float32Array([0,0,0,0,0,0,0,0,0,0,0,0]),w=new Float32Array([1,0,0,0,.5,0,0,0,1,0,0,0]);
 const extraIds=new Float32Array([0,0,0,0,1,0,0,0,0,0,0,0]),extraW=new Float32Array([0,0,0,0,.5,0,0,0,0,0,0,0]);
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],second=identity.slice();second[13]=-10;
 const probes=D.selectCorpseProbes(p,ids,w);
 assert.ok(probes.includes(3),'upper body must be included, not only soles');
 const gap=D.corpseGap({p,idx:ids,weights:w,extraIdx:extraIds,extraWeights:extraW,probes,matrices:[...identity,...second],world:identity,height:(x,z)=>x+1});
 assert.equal(gap,-3);
});
test('dissolve motes are deterministic and bounded, no simulation RNG',()=>{
 assert.ok(D,'missing hero death visual module');
 const a=D.deathMote(4,3,.9),b=D.deathMote(4,3,.9);
 assert.deepEqual(a,b);assert.notDeepEqual(a,D.deathMote(4,4,.9));
 assert.ok(Math.abs(a.x)<=48&&Math.abs(a.z)<=48&&a.y>=0&&a.y<=68);
 assert.equal(D.deathVisual(1.5).particleAlpha,0);
});
