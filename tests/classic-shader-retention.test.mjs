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
test('warmup compiles the four observed untextured PBR forms without rendering gameplay meshes',async()=>{
 const calls=[],scene={getMeshByName:()=>null};
 class M{constructor(name,s){this.name=name;this.scene=s}async forceCompilationAsync(mesh,opt){assert.equal(mesh.enabled,false);if(mesh.useVertexColors){assert.equal(this.twoSidedLighting,false);assert.equal(this.enableSpecularAntiAliasing,false);}calls.push({instanced:opt.useInstances,blend:this.transparencyMode===2,color:mesh.useVertexColors})}dispose(){calls.push('materialDisposed')}}
 const mesh={enabled:true,setEnabled(v){this.enabled=v},getTotalVertices(){return 4},setVerticesData(k,v){assert.equal(v.length,16)},dispose(){calls.push('meshDisposed')}};
 const B={PBRMaterial:M,VertexBuffer:{ColorKind:'color'},MeshBuilder:{CreateBox:()=>mesh},Material:{MATERIAL_OPAQUE:0,MATERIAL_ALPHABLEND:2}};
 await api.warmPbrVariants(B,scene);
 assert.deepEqual(calls,[{instanced:false,blend:false,color:false},{instanced:true,blend:false,color:false},{instanced:true,blend:true,color:false},{instanced:false,blend:true,color:true},'meshDisposed','materialDisposed']);
});

test('explicit Standard preflight retains only the warmed default programs and releases scope on failure',async()=>{
 const f=engineFixture(),cache=api.retainPbrEffects(f.engine,4);
 const before=f.engine.createEffect('default',{defines:'unrelated'});assert.equal(before.refs,1);before.dispose();
 await assert.rejects(cache.withStandard(async()=>{const a=f.engine.createEffect('default',{defines:'debris'});assert.equal(a.refs,2);a.dispose();throw Error('probe failure') }),/probe failure/);
 const after=f.engine.createEffect('default',{defines:'unrelated-after'});assert.equal(after.refs,1);after.dispose();
 const a=f.engine.createEffect('default',{defines:'debris'});assert.equal(a.refs,2);a.dispose();assert.equal(cache.info().retained,1);
 cache.dispose();assert.equal(f.cache.size,0);
});
test('tower warmup never changes or disposes the shared atlas and compiles both shadow variants',async()=>{
 const calls=[],texture={hasAlpha:false},scene={getTextureByName:n=>n==='garden atlas'?texture:null};
 const mesh={enabled:true,visibility:1,setEnabled(v){this.enabled=v},dispose(){calls.push('meshDisposed')}};
 class M{constructor(){}async forceCompilationAsync(m,o){assert.equal(this.diffuseTexture,texture);assert.equal(m.enabled,false);assert.equal(m.visibility,.5);assert.equal(o.useInstances,false);calls.push(m.receiveShadows)}dispose(){assert.equal(this.diffuseTexture,null);calls.push('materialDisposed')}}
 const B={StandardMaterial:M,MeshBuilder:{CreateBox:()=>mesh},Color3:class{constructor(){}}};
 await api.warmTowerShardVariants(B,scene);assert.deepEqual(calls,[false,true,'meshDisposed','materialDisposed']);
});

