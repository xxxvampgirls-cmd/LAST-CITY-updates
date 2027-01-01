import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as manifests from '../../../arena/mayk-camera-manifest.mjs';
import {cameraExpected,fadeExpected} from '../../../arena/hero-camera-binding.mjs';
import {retainPbrEffects} from '../../../arena/classic-shader-retention.mjs';

test('actual Oni manifest is exact owner and four canonical camera/alpha keys',()=>{
 const m=manifests.ONI_CAMERA_MANIFEST;
 assert.ok(m,'native owner manifest absent');
 assert.deepEqual([m.hero,m.mesh,m.material,m.indices,m.bones,m.influencers,m.gpuSkin,m.morphs],[3,'node0','material0',90000,17,8,true,0]);
 assert.ok(m.defines.includes('#define VERTEX_PULLING_INDEX_BUFFER_32BITS\n'));
 const expected=[];
 for(const perspective of [false,true]){
  const base=cameraExpected(m,perspective),fade=fadeExpected(base);
  assert.ok(base&&fade);
  assert.equal(base.key,'pbr+pbr@'+base.defines);
  assert.equal(fade.defines,base.defines.replace('#define ALPHATESTVALUE 0.4\n','#define ALPHABLEND\n#define ALPHATESTVALUE 0.4\n'));
  expected.push(base.key,fade.key);
 }
 assert.equal(new Set(expected).size,4);
 assert.notEqual(m.key,manifests.MAYK_CAMERA_MANIFEST.key);
});

test('explicit detached owner-local attempt does not enable global exact pool or retain ordinary extra reference',()=>{
 let calls=0;const effect={dispose(){}};
 const engine={createEffect(){calls++;return effect}};
 const r=retainPbrEffects(engine,64);
 assert.throws(()=>r.withExactAttempt(()=>{}),/disabled/);
 assert.equal(r.canPinExact('any','pbr'),false);
 assert.equal(r.withExactAttempt(()=>engine.createEffect('pbr'),{ownerLocal:true}),effect);
 assert.equal(calls,1);assert.equal(r.info().retained,0);
 assert.throws(()=>r.withExactAttempt(()=>{}),/disabled/);
 assert.throws(()=>r.withExactAttempt(()=>{throw Error('probe')},{ownerLocal:true}),/probe/);
 engine.createEffect('pbr');assert.equal(calls,3);assert.equal(r.info().retained,1);
 r.dispose();assert.throws(()=>r.withExactAttempt(()=>{},{ownerLocal:true}),/disabled/);
});

test('Oni uses the existing binding only with explicit preview flag, prepared before ready, reset and disposed',async()=>{
 const engine=await readFile(new URL('../../../arena/babylon-engine.mjs',import.meta.url),'utf8');
 assert.match(engine,/const oniCoverBinding=settings\.get\('productionPreview'\)==='1'&&settings\.get\('oniCoverAlpha'\)==='1'\?createHeroCameraBinding\(B,scene,camera,\{manifest:ONI_CAMERA_MANIFEST,retention:\(\)=>shaderRetention,coverAlpha:true,ownerLocal:true\}\):null/);
 assert.ok(engine.includes("if(h.id===3)oniCoverBinding?.syncCoverAlpha(h);"));
 assert.ok(engine.includes("oniCoverBinding?.syncCameraMode();"));
 assert.ok(engine.includes("oniCoverBinding?.reset();"));
 assert.ok(engine.includes("oniCoverBinding?.dispose();"));
 const prepare=engine.indexOf('await oniCoverBinding.prepare(customHeroes,scope)'),ready=engine.indexOf("markStartup('hero-lighting-preflight')");
 assert.ok(prepare>=0&&prepare<ready);
 assert.match(engine,/heroCoverAlpha&&h\.id===1\)heroCameraBinding\?\.syncCoverAlpha\(h\)/);
});
