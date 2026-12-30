// Original-vs-candidate transforms for every animation, sampled without changing clips.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {bindFace,expression} from './retro-personality.mjs'
const require=createRequire(import.meta.url),B=require('babylonjs')
require('babylonjs-loaders')
const [input,output]=process.argv.slice(2)
const raw=fs.readFileSync(input,'utf8').match(/LC_MINION_GLTF\s*=\s*["']([\w+/=]+)["']/)[1]
const engine=new B.NullEngine()
async function read(data){
 const scene=new B.Scene(engine)
 const res=await B.SceneLoader.ImportMeshAsync('','','data:base64,'+data,scene,null,'.glb')
 for(const a of res.animationGroups)a.stop()
 return res
}
const source=await read(raw),candidate=await read(fs.readFileSync(output).toString('base64'))
const nodes=new Map(candidate.meshes.map(m=>[m.name,m]))
const update=bindFace(nodes)
const actions=new Set()
for(const state of [{},{moving:true},{attacking:true},{damaged:true},{hp:1},{hp:0},{victory:true}]){
 const info={hp:10,max:10,...state}
 for(let j=0;j<15;j++)actions.add(update(info,1+j/60,1/60))
 assert(Math.abs(nodes.get('LED1').scaling.z-expression(info,1.2).open)<.01)
}
assert.equal(actions.size,7)
const original=source.meshes.filter(m=>m.name!=='__root__')
const pairs=original.map(m=>{
 const matches=candidate.meshes.filter(n=>n.name===m.name)
 assert.equal(matches.length,1,m.name)
 return [m,matches[0]]
})
assert(pairs.some(([m])=>m.name==='Foot.L')&&pairs.some(([m])=>m.name==='Foot.R'))
let samples=0,maxDelta=0
for(const a of source.animationGroups){
 const b=candidate.animationGroups.find(g=>g.name===a.name)
 assert(b&&b.from===a.from&&b.to===a.to)
 a.start(false);b.start(false)
 for(const t of [0,.25,.5,.75,1]){
   const frame=a.from+(a.to-a.from)*t
   a.goToFrame(frame);b.goToFrame(frame)
   update({hp:10,max:10,attacking:a.name.includes('Punch'),moving:a.name.includes('Walk')},t,.05)
   for(const [old,next] of pairs){
     const x=old.computeWorldMatrix(true).m,y=next.computeWorldMatrix(true).m
     for(let i=0;i<16;i++)maxDelta=Math.max(maxDelta,Math.abs(x[i]-y[i]))
   }
   for(const n of ['LED1','LED-1','Brow1','Brow-1']){
     const mesh=nodes.get(n)
     assert.equal(mesh.parent.name,'Head')
     assert(mesh.computeWorldMatrix(true).m.every(Number.isFinite))
   }
   samples++
 }
 a.stop();b.stop()
}
assert(maxDelta<1e-5)
console.log(JSON.stringify({samples,clips:source.animationGroups.length,parts:pairs.length,maxDelta,actions:[...actions]}))
engine.dispose()
