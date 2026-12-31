import test from 'node:test';import assert from 'node:assert/strict';
import {warmExactPerspectiveOwners} from './shader-owner-warmup.mjs';
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')};
const P='CAMERA_PERSPECTIVE',O='CAMERA_ORTHOGRAPHIC';
const makeRow=(mode,extra={})=>{const defines='#define '+mode;return{mesh:'test-world-static',material:'test-real-mat',materialClass:'StandardMaterial',submesh:0,materialIndex:0,receiveShadows:true,visibility:1,useInstances:false,thinInstances:false,family:'default',keyHash:hash('default+default@'+defines),definesHash:hash(defines),cameraDefine:mode,observed:true,group:'static',passName:'Camera MOBA camera',...extra};};
function fixture(){
 const B={Engine:{Version:'9.39.0'},Camera:{PERSPECTIVE_CAMERA:0,ORTHOGRAPHIC_CAMERA:1},SubMesh:class{constructor(){this._drawWrappers=[];}resetDrawCache(){for(const x of this._drawWrappers)x.effect.dispose();}}};
 const camera={mode:1,renderPassId:2,getProjectionMatrix(){}},calls=[],pins=new Map();
 const engine={_getGlobalDefines:()=>'',currentRenderPassId:7,getRenderPassNames:()=>['','','Camera MOBA camera'],createEffect(n,o){const e={key:n+'+'+n+'@'+o.defines,defines:o.defines,isReady:()=>true,getCompilationError:()=>null,dispose(){}};calls.push({mode:camera.mode,opts:o,key:e.key});return e;}};
 const mat={name:'test-real-mat',getClassName:()=> 'StandardMaterial',allowShaderHotSwapping:true,isReadyForSubMesh(mesh,temp){const defines='#define '+(camera.mode===0?P:O);const e=engine.createEffect('default',{attributes:[],defines,fallbacks:{}});temp._drawWrappers=[{effect:e}];return true;}};
 const sub={_id:0,materialIndex:0},mesh={name:'test-world-static',material:mat,subMeshes:[sub],receiveShadows:true,visibility:1,thinInstanceCount:0,hasThinInstances:false,isEnabled:()=>true,isDisposed:()=>false,getTotalVertices:()=>10};
 const scene={activeCamera:camera,meshes:[mesh],getEngine:()=>engine};
 const retention={info:()=>({evicted:0}),withExactAttempt:fn=>fn(),canPinExact:k=>typeof k==='string',pinExact(e,args,family,k){if(e.key!==k)return false;pins.set(k,e);return true;},dropExact:e=>pins.delete(e.key)};
 return{B,scene,camera,engine,mat,mesh,retention,calls,pins};
}
async function run(f,manifest,options={}){return warmExactPerspectiveOwners(f.B,f.scene,f.camera,f.retention,{enabled:true,manifest,...options});}
test('observed exact runtime key and matched two device hashes prewarm, pin exact full key, both camera modes, restore state',async()=>{const f=fixture(),r=await run(f,[makeRow(P),makeRow(O)],{allowObservedDeviceHashes:true});assert.equal(r.ready,2);assert.deepEqual(f.calls.map(x=>x.mode),[0,1]);assert.ok(f.calls.every(x=>x.opts.fallbacks===null));assert.equal(f.pins.size,2);assert.equal(f.camera.mode,1);assert.equal(f.engine.currentRenderPassId,7);assert.equal(f.mat.allowShaderHotSwapping,true);assert.equal(f.mesh.subMeshes.length,1);});
test('wrong observed hash or defines hash rejects before createEffect',async()=>{const f=fixture(),r=await run(f,[makeRow(P,{keyHash:'00000000'}),makeRow(P,{definesHash:'00000000'})],{allowObservedDeviceHashes:true});assert.equal(r.ready,0);assert.equal(f.calls.length,0);assert.equal(f.pins.size,0);});
test('observed hashes disabled by default and dynamic group rejected',async()=>{const f=fixture();assert.equal((await run(f,[makeRow(P)])).ready,0);assert.equal((await run(f,[makeRow(P,{group:'dynamic'})],{allowObservedDeviceHashes:true})).ready,0);assert.equal(f.calls.length,0);});
test('old exact manifest full key path unchanged',async()=>{const f=fixture(),defs='#define '+P,row={...makeRow(P),observed:false,key:'default+default@'+defs,defines:defs};const r=await run(f,[row]);assert.equal(r.ready,1);assert.equal(f.calls.length,1);});
