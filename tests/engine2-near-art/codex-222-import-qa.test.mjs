// Exact artifact tests use reproducible source snapshot from PR222, not a substitute mesh.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import crypto from 'node:crypto';import vm from 'node:vm';import {pathToFileURL} from 'node:url';import path from 'node:path';
import {decodeReviewArchitectureGLB,auditArchitectureMesh,auditReviewScale,auditReviewEaves,planSharedArchitectureAtlas,validateModularArchitecture,inspectBabylonReviewGLB,inspectBabylonModularArchitecture,diffArchitectureTextureInventory} from './codex-222-import-qa.mjs';
const src=process.env.PR222_AUDIT_SOURCE||'/tmp/lc-pr222-engine-audit',dataDir=path.join(src,'generated');
const names=['house-0.glb','temple-1.glb','ruin-2.glb'],hashes=['90b5a0ec9ac207ccd6d866851a89f6965341a8d13cf57f6a54d178f429a62d62','2588d5860c98691dd2fb8f036aa2ca4aa9471b0d35e6dad33b775b78c82286b2','57dfe85d80d8fea9cd1cb2957d3e6fe5a7dfaac4ac62c7d145facd00fc85e051'];
const raw=names.map(name=>fs.readFileSync(path.join(dataDir,name))),decoded=raw.map(decodeReviewArchitectureGLB);
const browser={};vm.runInNewContext(fs.readFileSync(path.join(src,'classic-river.js'),'utf8'),browser);globalThis.window=browser;
const {makeValley}=await import(pathToFileURL(path.join(src,'classic-terrain.mjs')));
const xy=([x,y])=>({x:x*3000,y:y*3000}),top=[[.055,.945],[.1,.9],[.1,.48],[.14,.18],[.24,.1],[.9,.1],[.945,.055]].map(xy),paths=[top,[[.055,.945],[.1,.9],[.32,.68],[.5,.5],[.68,.32],[.9,.1],[.945,.055]].map(xy),top.map(p=>({x:3000-p.x,y:3000-p.y})).reverse()];
const v=makeValley({size:3000,index:0,paths,cross:[],rocks:[],camps:[],bosses:[],towers:[],bases:[]},true,'full');
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test('exact regenerated PR source GLBs match hashes, packed UV/normal/index and actual scale/depth diagnostics',()=>{
 const reports=[];
 for(let i=0;i<decoded.length;i++){assert.equal(crypto.createHash('sha256').update(raw[i]).digest('hex'),hashes[i]);const d=decoded[i],mesh=auditArchitectureMesh(d),scale=auditReviewScale(d,v.height),eaves=auditReviewEaves(d);
  assert.ok(mesh.valid);assert.equal(mesh.triangles,[2892,6392,3107][i]);assert.equal(mesh.edgeLeak,0);assert.equal(mesh.mixedTile,0);assert.equal(mesh.normalOutliers,0);
  assert.ok(scale.radius<=scale.declaredRadius);assert.ok(scale.rise>0&&scale.rise<=9);assert.ok(scale.stepSamples.every(x=>x.matchedVertices>0));
  assert.equal(scale.doorReadable,i!==2);assert.ok(eaves.sampled>0&&eaves.supported>0&&eaves.missing>0);reports.push({file:names[i],sha256:hashes[i],mesh,scale,eaves});
 }
 fs.writeFileSync(new URL('./codex-222-import-qa-actual.json',import.meta.url),JSON.stringify({reports,atlas:planSharedArchitectureAtlas(decoded)},null,2));
});
test('different authored embedded atlases cannot share silently; exact duplicate may reuse',()=>{
 const a=planSharedArchitectureAtlas(decoded);assert.equal(a.valid,false);assert.equal(a.newTexturesIfAllImported,3);assert.equal(a.groups.length,3);
 assert.equal(planSharedArchitectureAtlas([decoded[0],decoded[0]],decoded[0].atlas).newTexturesIfAllImported,0);
 assert.equal(planSharedArchitectureAtlas([decoded[0]],decoded[1].atlas).valid,false);
});
test('full world-baked review geometry cannot fit existing 044 anchors; strict modular contract rejects footprint and transform/collision drift',()=>{
 const anchor={x:decoded[0].accepted.x,z:decoded[0].accepted.z,radius:28.5},opts={matrix:I,anchor,collisionBefore:{r:28.5},collisionAfter:{r:28.5},allowVisual:()=>true};
 assert.equal(validateModularArchitecture(decoded[0],decoded[0],opts).valid,false);
 const d={positions:new Float32Array([0,0,0,1,0,0,0,1,0]),normals:new Float32Array([0,0,1,0,0,1,0,0,1]),indices:new Uint16Array([0,1,2]),uvs:new Float32Array([.1,.1,.4,.1,.1,.4]),colors:new Float32Array(12).fill(.8)};
 const o={...opts,anchor:{x:0,z:0,radius:2},collisionBefore:{r:2},collisionAfter:{r:2}};assert.ok(validateModularArchitecture(d,d,o).valid);
 assert.equal(validateModularArchitecture(d,d,{...o,allowVisual:()=>false}).valid,false);
 assert.throws(()=>validateModularArchitecture(d,d,{...o,collisionAfter:{r:3}}),/unchanged/);
 assert.throws(()=>validateModularArchitecture(d,d,{...o,candidateMatrix:I.map((x,i)=>i===12?1:x)}),/unchanged/);
 const e={...d,positions:new Float32Array([0,0,0,2,0,0,0,1,0])};assert.equal(validateModularArchitecture(d,e,o).valid,false);
});
test('decoder rejects corrupt GLB and audit rejects bad index',()=>{
 const corrupt=Buffer.from(raw[0]);corrupt.writeUInt32LE(1,8);assert.throws(()=>decodeReviewArchitectureGLB(corrupt),/header/);
 const d={...decoded[0],indices:decoded[0].indices.slice()};d.indices[0]=65535;assert.throws(()=>auditArchitectureMesh(d),/index range/);
});
test('native review cleanup and modular shared material contracts (mock Babylon, not native render)',async()=>{
 const d=decoded[0],mat={name:'actualPBR',metallic:0,roughness:.89,getClassName:()=> 'PBRMaterial',albedoTexture:{name:'atlas',getSize:()=>({width:512,height:512})},getActiveTextures:()=>[]};
 const B={VertexBuffer:{PositionKind:'position',NormalKind:'normal',UVKind:'uv',ColorKind:'color'}};
 const mesh={name:'body',material:mat,getTotalVertices:()=>d.positions.length/3,computeWorldMatrix(){},getWorldMatrix:()=>({m:I}),getVerticesData:k=>({position:d.positions,normal:d.normals,uv:d.uvs,color:d.colors})[k],getIndices:()=>d.indices};
 let disposed=0;const scene={textures:[],useRightHandedSystem:true};B.SceneLoader={LoadAssetContainerAsync:async()=>({meshes:[mesh],textures:[mat.albedoTexture],dispose(){disposed++}})};
 assert.ok((await inspectBabylonReviewGLB(B,scene,'mock.glb',d)).valid);assert.equal(disposed,1);
 assert.ok(inspectBabylonModularArchitecture(B,mesh,d,I,mat).valid);const instance=I.slice();instance[12]=12;mesh.thinInstanceCount=1;mesh._thinInstanceDataStorage={matrixData:Float32Array.from(instance)};assert.ok(inspectBabylonModularArchitecture(B,mesh,d,instance,mat,{instanceIndex:0}).valid);assert.throws(()=>inspectBabylonModularArchitecture(B,mesh,d,I,mat,{instanceIndex:1}),/instance target/);
 assert.throws(()=>inspectBabylonModularArchitecture(B,mesh,d,I,{}),/identity/);
});
test('inventory diff tracks wrappers separately from distinct internal resources',()=>{
 const a={wrappers:[{uid:1,name:'atlas',kind:'texture',size:{width:512},owners:[]}],count:1,distinctKnownInternal:1,unknownInternal:0};
 const b={wrappers:[...a.wrappers,{uid:2,name:'atlas clone',kind:'texture',size:{width:512},owners:[]}],count:2,distinctKnownInternal:1,unknownInternal:0};
 const d=diffArchitectureTextureInventory(a,b,{sameScene:true});assert.equal(d.wrappersDelta,1);assert.equal(d.knownInternalDelta,0);assert.equal(d.added[0].name,'atlas clone');
});
