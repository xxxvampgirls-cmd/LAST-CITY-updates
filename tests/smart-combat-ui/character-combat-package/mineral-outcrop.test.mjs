import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMineralOutcrop} from '../../../arena/mineral-outcrop.mjs';
function asset(kind){
 const b=fs.readFileSync(new URL('../../../arena/assets/world/Resources/'+(kind==='jade'?'Jade':'Amethyst')+'.glb',import.meta.url));
 const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n),p=j.meshes[0].primitives[0];
 const get=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0),channels={SCALAR:1,VEC3:3,VEC4:4}[a.type],f=a.componentType===5126?'readFloatLE':a.componentType===5123?'readUInt16LE':'readUInt32LE',bytes=a.componentType===5123?2:4;return Array.from({length:a.count*channels},(_,q)=>bin[f](offset+q*bytes))};
 return {positions:get(p.attributes.POSITION),normals:get(p.attributes.NORMAL),colors:get(p.attributes.COLOR_0),indices:get(p.indices)};
}
const bounds=a=>[0,1,2].map(k=>{const q=a.filter((_,i)=>i%3===k);return [Math.min(...q),Math.max(...q)]});
test('two existing decorative mineral models become distinct grounded organic clusters under their original budget',()=>{
 const out=[];
 for(const kind of ['jade','amethyst']){
  const src=asset(kind),old=JSON.stringify(src),r=buildMineralOutcrop(kind,src);
  assert.equal(r.ok,true,r.reason);assert.equal(JSON.stringify(src),old);
  const g=r.data;assert.ok(g.indices.length<=src.indices.length);assert.ok(g.positions.length<=src.positions.length);
  assert.ok(g.indices.length>0&&g.indices.length%3===0&&g.indices.every(i=>Number.isInteger(i)&&i>=0&&i<g.positions.length/3));
  assert.equal(g.normals.length,g.positions.length);assert.equal(g.colors.length,g.positions.length/3*4);
  for(let i=0;i<g.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...g.normals.slice(i,i+3))-1)<1e-5);
  const a=bounds(src.positions),b=bounds(g.positions);for(let i=0;i<3;i++){assert.ok(b[i][0]>=a[i][0]-1e-6);assert.ok(b[i][1]<=a[i][1]+1e-6)}
  assert.equal(r.report.rocks,3);assert.equal(r.report.shards,4);assert.equal(r.report.flatPedestals,0);
  assert.ok(r.report.groundContacts>=9);assert.ok(r.report.mossVertices>=6);out.push(g.positions);
 }
 assert.notDeepEqual(out[0],out[1]);
});
test('invalid or unexpected source fails closed instead of replacing unrelated meshes',()=>{
 assert.equal(buildMineralOutcrop('unknown',asset('jade')).ok,false);
 assert.equal(buildMineralOutcrop('jade',{positions:[0,0,0],indices:[0,0,0]}).ok,false);
});

test('selective glowing ore UVs never illuminate the stone and preserve distinct mineral palettes',async()=>{
 const {mineralGlowPixels,mineralGlowLevel,appendMineralGlowPools}=await import('../../../arena/mineral-outcrop.mjs');
 for(const [kind,row] of [['jade',0],['amethyst',1]]){
  const r=buildMineralOutcrop(kind,asset(kind));
  const e=r.emission;assert.equal(e.uvs.length,r.data.positions.length/3*2);
  assert.equal(e.rockVertices,60);assert.equal(e.oreVertices,132);
  assert.ok(e.uvs.every(Number.isFinite));
  for(let i=0;i<e.rockVertices;i++)assert.deepEqual(e.uvs.slice(i*2,i*2+2),[.5/16,(row+.5)/2]);
  const u=e.uvs.filter((_,i)=>i%2===0).slice(e.rockVertices);
  assert.ok(u.some(q=>q>.90)&&u.some(q=>q<.15));
 }
 const pixels=mineralGlowPixels();assert.equal(pixels.length,16*2*4);
 for(const i of [0,64])assert.deepEqual(Array.from(pixels.slice(i,i+4)),[0,0,0,255]);
 assert.ok(pixels[61]>pixels[125]&&pixels[126]>pixels[62],'jade gold vs rose');
 assert.equal(mineralGlowLevel({moonStrength:0}),0);assert.ok(mineralGlowLevel({moonStrength:.5})<mineralGlowLevel({moonStrength:1}));assert.ok(mineralGlowLevel({moonStrength:1})<=1);
 const P=[],C=[],N=[],I=[],layout=[{asset:'jade',x:100,y:150,r:11},{asset:'amethyst',x:200,y:250,r:11},{asset:'house',x:300,y:350,r:11}];
 const o=appendMineralGlowPools(layout,{S:3000,land:(x,z)=>x*.001+z*.001},P,C,N,I);
 assert.equal(o.count,2);assert.equal(I.length/3,64);assert.equal(P.length/3,48);assert.ok(I.every(i=>i<P.length/3));assert.ok(C.every(Number.isFinite));assert.ok(C.filter((_,i)=>i%4===3).every(v=>v>=0&&v<=.2));assert.ok(C[3]>0&&C[4*16+3]===0);
});
