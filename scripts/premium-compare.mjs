import fs from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {PNG}=createRequire(import.meta.url)('playwright-core/lib/utilsBundle')
const [before,after]=process.argv.slice(2)
const read=(dir,name)=>fs.readFileSync(dir+'/'+name)
const [a,b]=[before,after].map(d=>JSON.parse(read(d,'metrics.json')))
assert.deepEqual(b.sources,a.sources)
assert.equal(a.fullUpload,true)
assert.equal(b.fullUpload,false)
assert.equal(b.afterWarmup.newCompiles,0)
assert.deepEqual(b.frames.map(f=>f.name),['day','sunset','night','guard','slash','dawn'].map(n=>n+'.png'))
let total=0,baseline=0
const frames=b.frames.map((f,i)=>{
 const old=a.frames[i]
 assert.equal(f.fxHashes.length,3)
 assert.deepEqual(f.fxHashes,old.fxHashes)
 assert.equal(old.fxUploadBytes,f.triangles?4096*36:0)
 for(const key of ['name','triangles','drawCalls','compiled','activeIndices','blade'])assert.deepEqual(f[key],old[key])
 assert.equal(f.fxUploadBytes,72*f.triangles)
 total+=f.fxUploadBytes
 baseline+=f.triangles?4096*36:0
 const [x,y]=[before,after].map((dir,j)=>{
   const raw=read(dir,f.name)
   assert.equal(createHash('sha256').update(raw).digest('hex'),(j?f:old).sha256)
   return PNG.sync.read(raw)
 })
 assert.equal(x.width,y.width);assert.equal(x.height,y.height)
 let pixels=0,maxDelta=0
 for(let p=0;p<x.data.length;p+=4){
   let delta=0
   for(let k=p;k<p+4;k++)delta=Math.max(delta,Math.abs(x.data[k]-y.data[k]))
   if(delta)pixels++
   maxDelta=Math.max(maxDelta,delta)
 }
 return {name:f.name,pixels,maxDelta,bytes:f.fxUploadBytes}
})
console.log(JSON.stringify({baseline,total,frames},null,2))
assert.ok(total<baseline)
if(frames.some(f=>f.pixels))process.exitCode=2
