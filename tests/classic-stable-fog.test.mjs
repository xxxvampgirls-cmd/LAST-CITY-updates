import test from 'node:test';import assert from 'node:assert/strict';
import {createStableFarFog,neutralFogRange,stableFogScope} from '../arena/stable-fog.mjs';
const camera={maxZ:13000,orthoLeft:-2500,orthoRight:2500,orthoTop:1500,orthoBottom:-1500};
function fixture(){let changes=0,mode=0;const scene={fogStart:0,fogEnd:0,fogColor:{set(...v){this.value=v}},get fogMode(){return mode},set fogMode(v){if(mode!==v){changes++;mode=v}}};return {scene,changes:()=>changes,policy:createStableFarFog(scene,{none:0,linear:3})}}
test('scope only opted-in Sakura, farview, third enabled, fortress and valid map size',()=>{
 const a={optIn:true,map:0,farview:true,thirdPersonEnabled:true,fortress:true,size:3000};
 assert.equal(stableFogScope(a),true);
 for(const k of ['optIn','farview','thirdPersonEnabled','fortress'])assert.equal(stableFogScope({...a,[k]:false}),false);
 assert.equal(stableFogScope({...a,map:1}),false);assert.equal(stableFogScope({...a,size:0}),false);
});
test('warm mode before first frame; no per-switch invalidation; exact perspective values',()=>{
 const f=fixture();f.policy.prepare(true);assert.equal(f.scene.fogMode,3);assert.equal(f.changes(),1);
 for(let i=0;i<8;i++){const enabled=i%2===1;
  assert.equal(f.policy.apply({enabled,fog:{start:650,end:5200}},[.2,.4,.7],camera),true);
  if(enabled){assert.equal(f.scene.fogStart,650);assert.equal(f.scene.fogEnd,5200);assert.deepEqual(f.scene.fogColor.value,[.2,.4,.7]);}
  else{assert.ok(f.scene.fogStart>14000);assert.ok(f.scene.fogEnd>f.scene.fogStart);}
 }
 assert.equal(f.changes(),1);
});
test('bound encloses entire ortho frustum including off-axis/extreme zoom; 1 at corners',()=>{
 for(const c of [camera,{...camera,orthoLeft:-150000,orthoRight:200000,orthoTop:90000,orthoBottom:-80000}]){
  const r=neutralFogRange(c);const corner=Math.hypot(c.maxZ,Math.max(Math.abs(c.orthoLeft),Math.abs(c.orthoRight)),Math.max(Math.abs(c.orthoTop),Math.abs(c.orthoBottom)));
  assert.ok(r.start>corner);assert.equal(Math.min(1,(r.end-corner)/(r.end-r.start)),1);
 }
 assert.ok(neutralFogRange().start>=100000);
 assert.equal(neutralFogRange({...camera,orthoTop:Infinity}),null);
});
test('same map reprepare neutral without dirty, leaving/dispose release owned mode once; inactive untouched',()=>{
 const f=fixture();f.policy.prepare(true);f.policy.apply({enabled:true,fog:{start:650,end:5200}},[.2,.4,.7],camera);
 f.policy.prepare(true);assert.equal(f.changes(),1);assert.ok(f.scene.fogStart>=100000);
 f.policy.prepare(false);assert.equal(f.changes(),2);assert.equal(f.scene.fogMode,0);
 f.scene.fogMode=3;const n=f.changes();f.policy.prepare(false);f.policy.release();assert.equal(f.changes(),n);assert.equal(f.policy.apply({enabled:false},[],camera),false);
});
test('invalid camera falls back without retaining non-neutral fog; valid frame restores owned mode',()=>{
 const f=fixture();f.policy.prepare(true);assert.equal(f.policy.apply({enabled:false},[],{...camera,maxZ:Infinity}),false);assert.equal(f.scene.fogMode,0);
 assert.equal(f.policy.apply({enabled:false},[],camera),true);assert.equal(f.scene.fogMode,3);
});
test('source invokes neutral owned mode before any prepare await or shader warm, and scopes reset/disposal',async()=>{
 const {readFile}=await import('node:fs/promises'),s=await readFile(new URL('../arena/babylon-engine.mjs',import.meta.url),'utf8');
 assert.ok(s.includes("settings.get('stableFog')==='1'?createStableFarFog"));
 assert.ok(s.includes("function setup(w,readyGround=null){clearWorld();stableFog?.prepare(stableFogFor(w));"));
 assert.ok(s.includes("async function prepare(w,templates,progress,specs,timing){\n  const markStartup=createStartupStageTrace(timing);\n  stableFog?.prepare(stableFogFor(w));\n  const tick"));
 assert.ok(s.includes("if(!stableFog?.apply(view,sky?.sky||[.58,.68,.71],camera))"));
 assert.ok(s.includes("dispose(){stableFog?.release();"));
});
