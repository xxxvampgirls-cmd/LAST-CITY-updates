import test from 'node:test';
import assert from 'node:assert/strict';
const api=await import('../arena/classic-shader-retention.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return null;throw e});
function engineFixture(){
 const cache=new Map();let compiles=0,callbacks=0;
 const engine={
  createEffect(name,options={},a,b,c,d,onCompiled){const key=(typeof name==='string'?name:name.vertex)+'@'+(options.defines||'');let x=cache.get(key);
   if(!x){compiles++;let refs=1;x={key,get refs(){return refs},dispose(){if(!--refs)cache.delete(key)},acquire(){refs++}};cache.set(key,x)}else x.acquire();
   if(onCompiled){callbacks++;onCompiled(x)}if(options.onCompiled){callbacks++;options.onCompiled(x)}return x;}
 };
 return{engine,cache,get compiles(){return compiles},get callbacks(){return callbacks}};
}
test('effect cache holds one bounded PBR reference through caller disposal and recompilation',()=>{
 assert.ok(api,'retention module missing');const f=engineFixture();const original=f.engine.createEffect;
 const cache=api.retainPbrEffects(f.engine,2);
 const args=['pbr',{defines:'A',onCompiled:()=>{}},null,null,null,null,()=>{}];
 let a=f.engine.createEffect(...args);assert.equal(a.refs,2);a.dispose();
 assert.equal(f.compiles,1);assert.equal(a.refs,1);
 const b=f.engine.createEffect(...args);assert.equal(b,a);assert.equal(f.compiles,1);assert.equal(f.callbacks,4,'callback runs once per original invocation');b.dispose();
 const c=f.engine.createEffect('pbr',{defines:'B'});c.dispose();const d=f.engine.createEffect('pbr',{defines:'C'});d.dispose();
 assert.equal(cache.info().retained,2);assert.ok(!f.cache.has('pbr@A'),'oldest cache hold released');
 cache.dispose();assert.equal(f.engine.createEffect,original);assert.equal(f.cache.size,0);
});
test('ordinary shaders keep original lifetime and repeated invocation never acquires extra holds',()=>{
 const f=engineFixture(),cache=api.retainPbrEffects(f.engine,3);const a=f.engine.createEffect('default',{defines:'A'});assert.equal(a.refs,1);a.dispose();assert.equal(f.cache.size,0);
 const b=f.engine.createEffect({vertex:'pbr',fragment:'pbr'},{defines:'B'});for(let i=0;i<7;i++){const e=f.engine.createEffect({vertex:'pbr',fragment:'pbr'},{defines:'B'});e.dispose()}assert.equal(b.refs,2);assert.equal(cache.info().retained,1);b.dispose();cache.dispose();cache.dispose();assert.equal(f.cache.size,0);
});
test('warmup compiles the three observed untextured PBR forms without rendering gameplay meshes',async()=>{
 const calls=[],scene={};
 class M{constructor(name,s){this.name=name;this.scene=s}async forceCompilationAsync(mesh,opt){assert.equal(mesh.enabled,false);calls.push({instanced:opt.useInstances,blend:this.transparencyMode===2,color:mesh.useVertexColors})}dispose(){calls.push('materialDisposed')}}
 const mesh={enabled:true,setEnabled(v){this.enabled=v},dispose(){calls.push('meshDisposed')}};
 const B={PBRMaterial:M,MeshBuilder:{CreateBox:()=>mesh},Material:{MATERIAL_OPAQUE:0,MATERIAL_ALPHABLEND:2}};
 await api.warmPbrVariants(B,scene);
 assert.deepEqual(calls,[{instanced:false,blend:false,color:false},{instanced:true,blend:false,color:false},{instanced:true,blend:true,color:false},'meshDisposed','materialDisposed']);
});
