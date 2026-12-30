// Run with a separate, read-only checkout of PR 223 as argv[2].
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {coalesceRequests,prepareOwners} from './sakura-prepare.mjs';
const lab=process.argv[2];
function read(name,sha){
  const b=fs.readFileSync(join(lab,'arena',name));
  assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,name+' changed');
  return b.toString('utf8');
}
const engine=read('babylon-engine.mjs','1656a9c1b03b82dd8588f3ab5c32011285de5ac1');
const fox=read('classic-fox-render.mjs','dc78750500984af8ab9cc2b1227a7bff7edbe954');
const cache=read('classic-match-hero-cache.mjs','94105cafc7f98b15aed54cd21459920c03291d23');
assert(engine.includes('jungleUnits.set(z,u)')&&engine.includes('!u&&z.hp>0'));
assert(fox.includes('rig.hide();')&&fox.includes('slots.push({rig,species'));
const run=code=>import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
// Only pinned source bytes are evaluated. Use the existing cache loader with local GLB bytes.
const {createVerifiedHeroLoader}=await run(cache.slice(cache.indexOf('export const MAX_CACHE_BYTES'),cache.indexOf('export const loadCachedMatchHero')));
const raw=fs.readFileSync(process.argv[3]),hash=createHash('sha256').update(raw).digest('hex');
const manifest={'hero.glb':[raw.length,hash]};
for(const shared of [false,true]){
  let count=0;
  const request=async()=>{count++;return new Response(raw)};
  const load=createVerifiedHeroLoader({manifest,revision:'test',base:'https://example.invalid/',
    storage:{open:async()=>({match:async()=>null,put:async()=>{}}),keys:async()=>[]},
    request:shared?coalesceRequests(request):request});
  const got=await Promise.all([1,2].map(()=>load('hero.glb',async(url,blob)=>{
    assert(blob);return Buffer.from(await (await fetch(url)).arrayBuffer());
  })));
  assert(got.every(b=>b.equals(raw)));assert.equal(count,shared?1:2);
  console.log({shared,requests:count,bytes:raw.length*count});
}
let attempt=0;
const retry=coalesceRequests(async()=>{if(!attempt++)throw Error('offline');return new Response('ok')});
await assert.rejects(retry('local'));assert.equal(await (await retry('local')).text(),'ok');
const {createFoxRenderer}=await run(fox.replace(/^import .*$/gm,''));
let calls=0;
const scene={onDisposeObservable:{addOnce(){}},activeCamera:'original'};
const mesh=(name,id)=>({uniqueId:id,getScene:()=>scene,getTotalVertices:()=>3,name,
  material:{uniqueId:id,name:'Sunstone',async forceCompilationAsync(){calls++}}});
for(const gpu of [false,true]){
  let loading=true;
  const gate=prepareOwners({scene,engine:{isWebGPU:gpu},loading:()=>loading});
  const a=mesh('jungle-Mesh_0',1),b=mesh('Buran_LOD1',2);
  const root={getChildMeshes:()=>[a,b]};
  const renderer=createFoxRenderer({B:{},scene,source:async()=>({root,hide(){gate.created(root)},dispose(){}}),
    otherSource:null,groundY:()=>0});
  renderer.sync([{id:1,x:0,y:0,lead:true}],{x:0,z:0},.016);
  await new Promise(r=>setImmediate(r));
  gate.created(root);
  assert(gate.offer(b,{signature:'LOD1',lod:1}));
  assert(!gate.offer(b,{signature:'LOD1',lod:1}));
  assert(gate.offer(a,{signature:'shadow',pass:'shadow'}));
  const hold=await gate.drain({compileShadow:()=>true,compileObserved:()=>({vertex:'mismatch'})});
  assert.equal(hold.pending,gpu?0:2);
  const ok=await gate.drain({compileObserved:t=>t.trace});
  assert.equal(ok.prepared,gpu?2:4);
  loading=false;assert(!gate.offer(a,{signature:'late'}));
  assert.equal(scene.activeCamera,'original');
  renderer.dispose();
}
assert.equal(calls,2);
console.log('Pinned cache and companion sources; WebGL/WebGPU lifecycle contracts only. No GPU timing.');

// Execute the exact backend selector with instrumented constructors (no device claims).
const select=engine.slice(engine.indexOf('async function createAsync('),engine.indexOf('window.LCBabylon={'));
const testSelector=await run('export '+select+'\nfunction create(canvas,e){return {canvas,e}}');
globalThis.location={search:''};
let failed=false,disposed=false;
class GPU {
  static IsSupportedAsync=Promise.resolve(true);
  async initAsync(){if(failed)throw Error('fixture failure')}
  dispose(){disposed=true}
}
globalThis.window={BABYLON:{WebGPUEngine:GPU}};
const clone={},canvas={cloneNode:()=>clone,replaceWith:x=>assert.equal(x,clone)};
assert((await testSelector.createAsync(canvas)).e instanceof GPU);
globalThis.location.search='?gpu=0';
assert.equal((await testSelector.createAsync(canvas)).e,undefined);
globalThis.location.search='';
failed=true;
const warn=console.warn;
try{
  console.warn=()=>{};
  assert.equal((await testSelector.createAsync(canvas)).canvas,clone);
  assert(disposed);
}finally{console.warn=warn}
console.log('LAB selector: opt-out, WebGPU init and WebGL fallback contract pass');
