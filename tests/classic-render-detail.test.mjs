import test from 'node:test';import assert from 'node:assert/strict';
import {summarizeRenderDetail,observeShaderCompile} from '../arena/classic-render-detail.mjs';
import {createStallTrace} from '../arena/classic-frame-bench.mjs';
const detail={engineBegin:110,setupEnd:111,resizeEnd:111,cameraEnd:112,distanceEnd:113,worldEnd:114,actorEnd:115,sceneEnd:145,engineEnd:146,resized:false,shaderCompiles:2,shaderCompileMs:4};
test('exclusive stages add to draw exactly; compile nested not double-counted',()=>{
 const r=summarizeRenderDetail({simEnd:100,drawEnd:150,renderDetail:detail});
 assert.equal(r.sceneRenderMs,30);assert.equal(r.resizeMs,0);assert.equal(r.drawBeforeEngineMs,10);assert.equal(r.drawAfterEngineMs,4);
 assert.equal(['drawBeforeEngineMs','engineSetupMs','resizeMs','cameraMs','distanceHorizonMs','worldPrepMs','actorPrepMs','sceneRenderMs','engineTailMs','drawAfterEngineMs'].reduce((n,k)=>n+r[k],0),50);
 assert.equal(r.shaderCompileMs,4);assert.equal(r.shaderCompiles,2);
});
test('reject malformed or stale stages; no detail if absent',()=>{
 assert.equal(summarizeRenderDetail({simEnd:100,drawEnd:150,renderDetail:{...detail,sceneEnd:114}}),null);
 assert.equal(summarizeRenderDetail({simEnd:100,drawEnd:150}),null);
});
function observable(){let fns=new Set();return {add(fn){fns.add(fn);return fn},remove(fn){fns.delete(fn)},fire(){for(const fn of fns)fn()},size(){return fns.size}}}
test('paired observed shader callbacks only; detach even after unpaired',()=>{
 const before=observable(),after=observable(),obs={onBeforeShaderCompilationObservable:before,onAfterShaderCompilationObservable:after};let now=0;
 const done=observeShaderCompile(obs,()=>now);
 before.fire();now=4;after.fire();before.fire();now=7;after.fire();
 assert.deepEqual(done(),{shaderCompiles:2,shaderCompileMs:7});
 assert.equal(before.size(),0);assert.equal(after.size(),0);
 const bad=observeShaderCompile(obs,()=>now);before.fire();assert.deepEqual(bad(),{shaderCompiles:null,shaderCompileMs:null});
 assert.equal(before.size(),0);
 assert.deepEqual(observeShaderCompile({},()=>now)(),{shaderCompiles:null,shaderCompileMs:null});
});
test('top12 stays bounded, details omitted when off, missing traced detail null',()=>{
 const old=createStallTrace();old.frame(100,{});old.frame(200,{begin:101,preEnd:102,simEnd:103,drawEnd:199,end:200});
 assert.equal('renderStages' in old.report().worstFrames[0],false);
 const t=createStallTrace({renderDetail:true});t.frame(100,{});
 for(let i=1;i<=20;i++){const prev=100+(i-1)*100,now=prev+100;t.frame(now,{begin:prev+1,preEnd:prev+2,simEnd:prev+3,drawEnd:now-1,end:now});}
 assert.equal(t.report().worstFrames.length,12);assert.equal(t.report().worstFrames[0].renderStages,null);
});
test('serialize a synthetic 836.7ms stall and camera switch with bounded measured render-stage fields',()=>{
 const t=createStallTrace({renderDetail:true});t.frame(0,{context:{mode:'overhead'}});
 t.frame(836.7,{begin:4,preEnd:5,simEnd:7.4,drawEnd:834,end:836.7,
  context:{mode:'third-person'},renderDetail:{engineBegin:10,setupEnd:10.8,resizeEnd:11,cameraEnd:14,distanceEnd:16,worldEnd:18,actorEnd:20,sceneEnd:830,engineEnd:831,resized:false,shaderCompiles:2,shaderCompileMs:91}});
 const q=t.report().worstFrames[0];assert.equal(q.previousContext.mode,'overhead');assert.equal(q.context.mode,'third-person');
 assert.equal(q.drawMs,826.6);assert.equal(q.renderStages.sceneRenderMs,810);assert.equal(q.renderStages.shaderCompileMs,91);
 assert.equal(q.renderStages.resized,false);
});
test('source wiring is opt-in and trace-only; no new frame clock calls on inactive detail path',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('../arena/index.html',import.meta.url),'utf8'),engine=await readFile(new URL('../arena/babylon-engine.mjs',import.meta.url),'utf8');
 for(const token of ["get('stallDetail')==='1'","drawFrame(phase&&classicFrameBench?.tracingDetail?.()?(phase.renderDetail={}):null)","try{draw(detail)}finally{","renderWorld3D(detail)","renderModern3D(detail)","combatFx,effects,towerDust,...(livingCombatScars?{battleScars,battleScarRevision,battleScarSerial:modernSerial}:{})},v,detail)"])assert.ok(html.includes(token),token);
 for(const token of ['if(detail)detail.engineBegin=now','if(detail)detail.setupEnd=performance.now()','if(detail)detail.resizeEnd=performance.now()','if(detail)detail.cameraEnd=performance.now()','if(detail)detail.distanceEnd=performance.now()','if(detail)detail.worldEnd=performance.now()','detail?observeShaderCompile(engine):null','if(detail)detail.actorEnd=performance.now()','if(detail){detail.sceneEnd=performance.now()','if(detail)detail.engineEnd=performance.now()'])assert.ok(engine.includes(token),token);
});
