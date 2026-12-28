import {test} from 'node:test';import assert from 'node:assert/strict';
import {isPerspectiveFoliageEffect,retainPbrEffects} from './classic-shader-retention-perspective.mjs';
const define=(alpha='ALPHABLEND')=>['MAINUV1','UV1','DIFFUSE','DIFFUSEDIRECTUV 1','NORMAL','VERTEXCOLOR','NUM_BONE_INFLUENCERS 0','INSTANCES','THIN_INSTANCES','SHADOWS','CAMERA_PERSPECTIVE','MAXLIGHTCOUNT 3',alpha].map(x=>'#define '+x).join('\n');
test('target is only observed textured, shadowed, thin-instanced Standard perspective families',()=>{
 assert.ok(isPerspectiveFoliageEffect('default',{defines:define()}));
 assert.ok(isPerspectiveFoliageEffect({vertex:'default',fragment:'default'},{defines:define('ALPHATEST')}));
 assert.ok(!isPerspectiveFoliageEffect('pbr',{defines:define()}));
 assert.ok(!isPerspectiveFoliageEffect('default',{defines:define().replace('CAMERA_PERSPECTIVE','CAMERA_ORTHOGRAPHIC')}));
 assert.ok(!isPerspectiveFoliageEffect('default',{defines:define().replace('THIN_INSTANCES','')}));
 assert.ok(!isPerspectiveFoliageEffect('default',{defines:define()+'\n#define DETAIL'}));
});
test('opt-in pins observed family once and releases extra reference on dispose',()=>{
 let calls=0,refs=0;const effect={dispose(){refs--}},engine={createEffect(){calls++;refs++;return effect}};
 const h=retainPbrEffects(engine,64,{retainPerspectiveFoliage:true});engine.createEffect('default',{defines:define()});assert.equal(calls,2);assert.equal(h.info().perspectiveAcquired,1);
 engine.createEffect('default',{defines:define()});assert.equal(calls,3);assert.equal(h.info().retained,1);h.dispose();assert.equal(refs,2);
});
test('default off keeps original Standard behavior and unrelated variants unpinned',()=>{
 let calls=0;const effect={dispose(){}},engine={createEffect(){calls++;return effect}};
 const h=retainPbrEffects(engine);engine.createEffect('default',{defines:define()});assert.equal(calls,1);assert.equal(h.info().retained,0);h.dispose();
});
