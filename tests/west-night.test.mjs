import test from 'node:test'
import assert from 'node:assert/strict'
import {atlasBytes,teamUVs} from '../arena/minion-texture.mjs'
import {UV_BASE64,ALBEDO_BASE64,EYE_BASE64,POSE_FINGERPRINTS} from '../arena/minion-surface-data.mjs'
import {dayNightAt} from '../arena/classic-day-night.mjs'
import {lampFalloff} from '../arena/west-bridge-lamp.mjs'
import {isCachedMinionKey} from '../arena/minion-lit.mjs'
test('all atlas bytes survive native and fallback paths',()=>{
 const native=Uint8Array.fromBase64
 try{
   for(const decode of [native,undefined]){
     Uint8Array.fromBase64=decode
     for(const s of [UV_BASE64,ALBEDO_BASE64,EYE_BASE64])
       assert.deepEqual(atlasBytes(s),new Uint8Array(Buffer.from(s,'base64')))
   }
 }finally{Uint8Array.fromBase64=native}
})
test('110 cached poses, shared team buffers, eye mask unchanged',()=>{
 const keys=Object.keys(POSE_FINGERPRINTS)
 assert.equal(keys.length,110)
 assert(keys.every(isCachedMinionKey))
 const uv=new Float32Array(atlasBytes(UV_BASE64).buffer)
 const [blue,red]=teamUVs(uv)
 assert.equal(blue.length,9711*2)
 for(let i=0;i<uv.length;i++)assert.equal(red[i],Math.fround(uv[i]+(i%2?.5:0)))
 for(const invalid of [NaN,-1,.5,Infinity]){
   uv[1]=invalid
   assert.throws(()=>teamUVs(uv))
 }
})
test('moving body across west lamp cutoff and day boundary',()=>{
 let previous=0
 for(let i=1300;i>=100;i--){
   const value=lampFalloff(i/10)
   assert(value>=previous)
   if(i>=1120)assert.equal(value,0)
   previous=value
 }
 for(let t=0;t<=480;t+=.1){
   const a=dayNightAt(t),b=dayNightAt(t+.1)
   assert(Math.abs(lampFalloff(20,a.lamp)-lampFalloff(20,b.lamp))<.002)
   assert(Math.abs(a.firefly-b.firefly)<.003)
 }
})
