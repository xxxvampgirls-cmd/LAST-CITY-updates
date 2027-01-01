import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash,webcrypto} from 'node:crypto';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),B=require(process.env.BABYLON_CJS||'/tmp/babylon.cjs');require(process.env.BABYLON_LOADERS_CJS||'/tmp/babylon-loaders.cjs');
const bytes=new Uint8Array(fs.readFileSync(new URL('../../../arena/classic/companions/buran.glb',import.meta.url)));
assert.equal(createHash('sha256').update(bytes).digest('hex'),'5553e8b8ced276e1ab4adc787daee9e742563920224a72f4df635e02269e284c');
function actors(r){return r.root.getChildMeshes(false).filter(m=>m.getTotalVertices())}
function pose(r){return actors(r).map(m=>({name:m.name,positions:Array.from(m.getVerticesData('position')),indices:Array.from(m.getIndices()),weights:Array.from(m.getVerticesData('matricesWeights')),morph:Array.from({length:m.morphTargetManager?.numTargets||0},(_,i)=>m.morphTargetManager.getTarget(i).influence),matrices:Array.from(m.skeleton.getTransformMatrices(m)),bounds:[...m.getBoundingInfo().boundingBox.minimumWorld.asArray(),...m.getBoundingInfo().boundingBox.maximumWorld.asArray()]}))}
function update(r,clip,t){r.update({x:20,y:30,angle:.4,scale:1,speed:0,testClip:clip},t,()=>0,false);r.root.computeWorldMatrix(true);for(const m of actors(r)){m.computeWorldMatrix(true);m.skeleton.prepare(true);}}
test('one actual parsed Buran produces five independent rigs whose pose and mesh data equal stock',async()=>{
 const E=new B.NullEngine(),s=new B.Scene(E);let parses=0;
 const engine={...B,SceneLoader:{LoadAssetContainerAsync:async(_root,_file,scene)=>{parses++;return B.LoadAssetContainerAsync(bytes,scene,{pluginExtension:'.glb',name:'buran.glb'})}}};
 const oldLocation=globalThis.location,oldFetch=globalThis.fetch;
 globalThis.fetch=async()=>new Response(bytes);globalThis.location={search:'?companionByteCache=1&companionParsedCache=1'};
 globalThis.ClassicCompanionSpecies=require('../../../arena/classic-companion-species.js');const {loadCompanionRig}=await import('../../../arena/classic-companion-rig.mjs?parsed-test');
 let rigs=[],stock;
 try{
  rigs=await Promise.all(Array.from({length:5},()=>loadCompanionRig(engine,s,'buran')));
  assert.equal(parses,1,'one verified source parse, not five');
  globalThis.location={search:''};stock=await loadCompanionRig(engine,s,'buran');
  assert.equal(parses,2);assert.equal(rigs[0].triangles,stock.triangles);
  const sets=rigs.map(r=>new Set([...r.clips.values()].flatMap(g=>g.targetedAnimations.map(a=>a.target))));
  for(let i=0;i<5;i++){assert.equal(rigs[i].clips.size,35);assert.equal(sets[i].size,54);for(let j=i+1;j<5;j++)assert.ok([...sets[i]].every(t=>!sets[j].has(t)));}
  const ms=rigs.map(actors);for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)for(let k=0;k<ms[i].length;k++){assert.notEqual(ms[i][k].skeleton,ms[j][k].skeleton);assert.notEqual(ms[i][k].morphTargetManager,ms[j][k].morphTargetManager);assert.notEqual(ms[i][k].material,ms[j][k].material);assert.equal(ms[i][k].geometry,ms[j][k].geometry);const ta=ms[i][k].material.getActiveTextures(),tb=ms[j][k].material.getActiveTextures();assert.equal(ta.length,tb.length);for(let z=0;z<ta.length;z++){assert.notEqual(ta[z],tb[z]);assert.equal(ta[z].getInternalTexture(),tb[z].getInternalTexture());}}
  for(const clip of ['idle','walk','run','attack','death','howl']){for(const r of rigs)update(r,clip,1);update(stock,clip,1);for(const r of rigs)update(r,clip,1.1);update(stock,clip,1.1);const expected=pose(stock);for(const r of rigs)assert.deepEqual(pose(r),expected,clip);}
  const textureCount=s.textures.length;const before=pose(rigs[1]);update(rigs[0],'walk',2);update(rigs[0],'walk',2.1);assert.deepEqual(pose(rigs[1]),before,'independent animation');rigs[0].dispose();assert.equal(s.textures.length,textureCount-2,'two clone-owned texture wrappers released without touching siblings');assert.deepEqual(pose(rigs[1]),before,'independent disposal');rigs.shift();
 }finally{rigs.forEach(r=>r.dispose());stock?.dispose();E.dispose();globalThis.location=oldLocation;globalThis.fetch=oldFetch;}
});
