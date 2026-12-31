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
