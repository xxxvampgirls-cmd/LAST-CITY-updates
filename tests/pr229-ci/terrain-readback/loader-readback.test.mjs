import test from 'node:test';import assert from 'node:assert/strict';import {webcrypto} from 'node:crypto';
import {prepareNatureGround as old} from './nature-ground-loader.original.mjs';
import {prepareNatureGround as candidate} from './nature-ground-loader.candidate.mjs';
test('default unchanged, explicit CPU hint at first tile context only; same RGBA, Float32 and worker result',async()=>{
 globalThis.crypto??=webcrypto;const contexts=[],posts=[];const prior={document:globalThis.document,Worker:globalThis.Worker};
 function canvas(size,cpu=false){const c={width:size,height:size};let hint=cpu;const ctx={drawImage(){},getContextAttributes(){return {willReadFrequently:hint}},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4).map((_,i)=>(i*13+7)%256)}},putImageData(){}};c.getContext=(str,opt)=>{contexts.push(opt??null);if(opt)hint=!!opt.willReadFrequently;return ctx};return c}
 globalThis.document={createElement:()=>canvas(1)};
 globalThis.Worker=class{postMessage(data){posts.push({rgba:new Uint8Array(data.rgba).slice(),tiles:data.tiles.map(t=>t.slice()),periods:data.periods});queueMicrotask(()=>this.onmessage({data:{ok:true,rgba:data.rgba,workerMs:1}}))}terminate(){}};
 const imageData=globalThis.ImageData;globalThis.ImageData=class{constructor(data){this.data=data}};
 try{
 const options={S:3000,meanLuma:[.4,.3,.5,.55,.36,.65],trace:true};
 const a=await old(canvas(64),{},options),A=contexts.splice(0);
 const b=await candidate(canvas(64),{},options),B=contexts.splice(0);
 assert.ok(a.applied&&b.applied);assert.deepEqual(A,B);assert.deepEqual(posts[0],posts[1]);
 const c=await candidate(canvas(64,true),{},{...options,readbackCPU:true,auditPixels:true}),C=contexts.splice(0);
 assert.ok(c.applied,c.reason);assert.equal(c.audit.sourceContext,true);assert.deepEqual(c.audit.tiles,Array(6).fill(true));assert.deepEqual(C.slice(1),Array(6).fill({willReadFrequently:true}));assert.deepEqual(posts[1],posts[2]);assert.equal(c.audit.tileFloat32.length,6);assert.equal(c.audit.workerRGBA,c.audit.sourceRGBA);
 }finally{globalThis.document=prior.document;globalThis.Worker=prior.Worker;globalThis.ImageData=imageData}
});
