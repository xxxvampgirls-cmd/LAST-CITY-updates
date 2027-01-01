import test from 'node:test';
import assert from 'node:assert/strict';
import {retainPbrEffects} from '../arena/classic-shader-retention.mjs';
function fixture(){
 const refs=new Map();let compiles=0,callbackCount=0;
 const engine={createEffect(name,opts={}){const k=name+'@'+opts.defines;let e=refs.get(k);if(e)e.refs++;else{compiles++;e={refs:1,dispose(){if(!--e.refs)refs.delete(k)}};refs.set(k,e)}opts.onCompiled?.(e);return e}};
 return{engine,refs,get compiles(){return compiles},get callbacks(){return callbackCount},cb(){callbackCount++}};
}
test('world standard preflight reuses exact effects through rebuild, with independent bounded ownership',async()=>{
 const f=fixture(),hold=retainPbrEffects(f.engine,1,{maxWorldStandardEntries:2});
 const p=f.engine.createEffect('pbr',{defines:'p'});p.dispose();
 await hold.withWorldStandard(async()=>{for(const d of ['old','A','B']){const x=f.engine.createEffect('default',{defines:d,onCompiled:f.cb.bind(f)});assert.equal(x.refs,2);x.dispose()}});
 assert.equal(hold.info().retained,1);assert.equal(hold.info().worldRetained,2);assert.ok(f.refs.has('pbr@p'));assert.ok(!f.refs.has('default@old'));
 const compiles=f.compiles;await hold.withWorldStandard(async()=>{for(const d of ['A','B'])f.engine.createEffect('default',{defines:d,onCompiled:f.cb.bind(f)}).dispose()});
 assert.equal(f.compiles,compiles);assert.equal(f.callbacks,5);assert.equal(hold.info().worldHits,2);
 hold.dispose();assert.equal(f.refs.size,0);
});
test('unscoped or disabled world standard stays ordinary; failure restores scope',async()=>{
 const f=fixture(),off=retainPbrEffects(f.engine,1);
 await off.withWorldStandard(async()=>{const e=f.engine.createEffect('default',{defines:'x'});assert.equal(e.refs,1);e.dispose()});off.dispose();
 const on=retainPbrEffects(f.engine,1,{maxWorldStandardEntries:1});
 await assert.rejects(on.withWorldStandard(async()=>{const e=f.engine.createEffect('default',{defines:'y'});e.dispose();throw Error('probe')}),/probe/);
 const e=f.engine.createEffect('default',{defines:'unrelated'});assert.equal(e.refs,1);e.dispose();assert.equal(on.info().worldRetained,1);
 on.dispose();assert.equal(f.refs.size,0);
});
