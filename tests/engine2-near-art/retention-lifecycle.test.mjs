import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {retainPbrEffects} from './classic-shader-retention-perspective.mjs';
test('renderer teardown releases its cache ownership before scene disposal and has no stale pose alias',()=>{
 const s=readFileSync(new URL('./babylon-engine-perspective-lifecycle.mjs',import.meta.url),'utf8');
 assert.ok(!/\bactivePoses\b/.test(s),'undefined legacy alias prevents actual disposal');
 const part=s.slice(s.lastIndexOf('rawTriangles}},dispose(){'));
 assert.ok(part.indexOf('shaderRetention?.dispose()')>=0 && part.indexOf('shaderRetention?.dispose()')<part.indexOf('scene.dispose()'),'release pins before disposing scene');
});
test('bounded ownership evicts oldest hold, resets original method once, and repeated disposal is safe',()=>{
 let refs=new Map();const effects=new Map();
 const original=function(name,opts){let key=opts.defines;let e=effects.get(key);if(!e){e={dispose(){refs.set(key,refs.get(key)-1)}};effects.set(key,e);refs.set(key,0)}refs.set(key,refs.get(key)+1);return e;};
 const engine={createEffect:original};
 const hold=retainPbrEffects(engine,2,{retainPerspectiveFoliage:true});
 const defs=['MAINUV1','UV1','DIFFUSE','DIFFUSEDIRECTUV 1','NORMAL','VERTEXCOLOR','NUM_BONE_INFLUENCERS 0','INSTANCES','THIN_INSTANCES','SHADOWS','CAMERA_PERSPECTIVE','MAXLIGHTCOUNT 3','ALPHATEST'].map(s=>'#define '+s).join('\n');
 for(let i=0;i<3;i++)engine.createEffect('default',{defines:defs+'\n#define TEST'+i});
 assert.equal(hold.info().retained,2);assert.equal(hold.info().perspectiveEvicted,1);
 hold.dispose();hold.dispose();assert.equal(engine.createEffect,original);
 assert.deepEqual([...refs.values()],[1,1,1]);assert.equal(hold.info().retained,0);
});
