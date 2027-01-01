import test from 'node:test';import assert from 'node:assert/strict';
import {canonical,digest,sourceIdentity,createLocalPrebakeRecord,loadLocalPrebake,saveLocalPrebake} from '../arena/terrain-prebake.mjs';
const W=2048,H=2048,raw=new Uint8Array(W*H*4);raw.fill(255);
const inputs={world:'test exact',profile:'local'},identityCanonical=canonical(inputs),identity={sha256:await digest(identityCanonical),identityCanonical,inputs},paint={values:{meadowPatches:2},foundation:{present:false,value:null}};
test('source closure requests canonical index directory, rejects every redirect',async()=>{
 const seen=[];await assert.rejects(sourceIdentity({base:'https://example.test/arena/classic-world.mjs',fetcher:async url=>{seen.push(String(url));return {ok:true,redirected:true,url:String(url)}}}),/source unavailable index.html/);assert.ok(seen.includes('https://example.test/arena/'));assert.ok(!seen.includes('https://example.test/arena/index.html'));
});
test('one local canonical worker record preserves exact bytes and paint; different profile never reuses',async()=>{
 const record=await createLocalPrebakeRecord(identity,raw,W,H,paint);let slot=null;
 assert.equal(await saveLocalPrebake(record,{write:async v=>{slot=v}}),true);
 const decode=async(r,w,h)=>({canvas:{w,h},rgba:r});const good=await loadLocalPrebake({identity,read:async()=>slot,decoder:decode});
 assert.ok(good.ok);assert.equal(good.identitySHA,identity.sha256);assert.equal(good.rgbaSHA,await digest(raw));assert.deepEqual(good.paint,paint);assert.equal(good.canvas.w,W);
 const wrong=await loadLocalPrebake({identity:{...identity,sha256:'bad'},read:async()=>slot,decoder:()=>{throw Error('must not decode')}});assert.equal(wrong.ok,false);assert.match(wrong.reason,/identity/);
});
test('corrupt bytes, altered paint, invalid dimensions, readback mismatch and quota fail closed',async()=>{
 const record=await createLocalPrebakeRecord(identity,raw,W,H,paint);
 const decode=async(r,w,h)=>({canvas:{w,h},rgba:r});
 for(const [name,patch] of [['bytes',{rgba:raw.subarray(0,4)}],['paint',{paint:{...paint,values:{meadowPatches:5}}}],['dimensions',{W:1024}]]){
  const a=await loadLocalPrebake({identity,read:async()=>({...record,...patch}),decoder:decode});assert.equal(a.ok,false,name)
 }
 const bad=raw.slice();bad[0]=3;
 assert.equal((await loadLocalPrebake({identity,read:async()=>({...record,rgba:bad}),decoder:decode})).ok,false);
 assert.equal((await loadLocalPrebake({identity,read:async()=>record,decoder:async()=>({canvas:{},rgba:bad})})).ok,false);
 assert.equal(await saveLocalPrebake(record,{write:async()=>{throw Error('quota')}}),false);
 assert.equal((await loadLocalPrebake({identity,read:async()=>{throw Error('unavailable')},decoder:decode})).ok,false);
});
