import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {buildMineralOutcrop} from '../../../arena/mineral-outcrop.mjs';
const vendor=process.env.QA_BABYLON_PATH;assert.ok(vendor,'exact Babylon vendor required');
assert.equal(createHash('sha256').update(fs.readFileSync(vendor)).digest('hex'),'afd5c5f989c527555213580fbd3b0fd8b8884b4a3adab8008d7d146e728866ea');
const B=createRequire(import.meta.url)(vendor);
function asset(kind){const b=fs.readFileSync(new URL('../../../arena/assets/world/Resources/'+(kind==='jade'?'Jade':'Amethyst')+'.glb',import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),p=j.meshes[0].primitives[0];const get=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0),ch={SCALAR:1,VEC3:3,VEC4:4}[a.type],f=a.componentType===5126?'readFloatLE':a.componentType===5123?'readUInt16LE':'readUInt32LE',bytes=a.componentType===5123?2:4;return Array.from({length:a.count*ch},(_,q)=>bin[f](offset+q*bytes))};return {positions:get(p.attributes.POSITION),normals:get(p.attributes.NORMAL),colors:get(p.attributes.COLOR_0),indices:get(p.indices)};}
test('actual Babylon UV upload keeps original geometry and exact selective mask for both ore groups',async()=>{
 const {createMineralGlowVertexData}=await import('../../../arena/mineral-outcrop.mjs');
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{for(const kind of ['jade','amethyst']){
  const r=buildMineralOutcrop(kind,asset(kind));assert.ok(r.ok);
  const stock=Object.assign(new B.VertexData(),r.data),bad=new B.Mesh('old clone',scene),good=new B.Mesh('new upload',scene);
  Object.assign(new B.VertexData(),stock,{uvs:r.emission.uvs}).applyToMesh(bad);
  assert.equal(bad.getVerticesData(B.VertexBuffer.UVKind),null,'native reproduction: copied bound closure ignores new UV array');
  createMineralGlowVertexData(B,stock,r.emission).applyToMesh(good);
  const actual=good.getVerticesData(B.VertexBuffer.UVKind);
  assert.deepEqual(Array.from(actual),r.emission.uvs.map(Math.fround));
  assert.deepEqual(Array.from(good.getIndices()),Array.from(bad.getIndices()));
  for(const k of [B.VertexBuffer.PositionKind,B.VertexBuffer.NormalKind,B.VertexBuffer.ColorKind])assert.deepEqual(Array.from(good.getVerticesData(k)),Array.from(bad.getVerticesData(k)));
  assert.equal(stock.uvs,undefined);
  assert.throws(()=>createMineralGlowVertexData(B,stock,{uvs:[0,1]}));
 }}finally{scene.dispose();engine.dispose();}
});
