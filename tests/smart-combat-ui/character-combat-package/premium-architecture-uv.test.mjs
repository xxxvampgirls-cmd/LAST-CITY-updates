import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import * as M from './premium-architecture.mjs';
const require=createRequire(import.meta.url),vendor=process.env.QA_BABYLON_PATH||'./babylon.js';assert.equal(createHash('sha256').update(readFileSync(vendor)).digest('hex'),'afd5c5f989c527555213580fbd3b0fd8b8884b4a3adab8008d7d146e728866ea');const B=require(vendor);
test('Babylon 9.39 same real source VertexData has no UV after copied closure, explicit mesh UV preserves all geometry',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);try{
 const data=new B.VertexData();data.positions=[0,0,0,1,0,0,0,1,0,0,0,1];data.normals=[0,0,1,0,0,1,0,0,1,0,0,1];data.colors=[.5,.25,.15,1,.5,.25,.15,1,.5,.25,.15,1,.5,.25,.15,1];data.indices=[0,1,2];const plan=M.planArchitectureUV(data);assert.equal(plan.ok,true);
 const bad=new B.Mesh('old',scene);Object.assign(new B.VertexData(),data,{uvs:plan.uvs}).applyToMesh(bad);assert.equal(bad.isVerticesDataPresent(B.VertexBuffer.UVKind),false);
 const good=new B.Mesh('new',scene);data.applyToMesh(good);assert.equal(typeof M.applyArchitectureUV,'function');M.applyArchitectureUV(B,good,plan);assert.deepEqual([...good.getVerticesData(B.VertexBuffer.UVKind)],[...plan.uvs]);assert.deepEqual([...good.getVerticesData(B.VertexBuffer.PositionKind)],data.positions);assert.deepEqual([...good.getIndices()],data.indices);assert.equal(data.uvs,undefined);
 }finally{scene.dispose();engine.dispose();}
});
