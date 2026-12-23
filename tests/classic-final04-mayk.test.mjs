import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
let R;try{R=await import('../arena/classic-final04-mayk.mjs')}catch{}
import {ninjaScarfMask} from '../arena/classic-motion.mjs';
function read(name){
 const b=fs.readFileSync(new URL('../arena/classic-final04/'+name,import.meta.url)),len=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+len)),buf=b.subarray(28+len),attrs=g.meshes[0].primitives[0].attributes;
 function attr(k){const a=g.accessors[attrs[k]],v=g.bufferViews[a.bufferView],n={VEC3:3,VEC4:4,VEC2:2}[a.type],off=(v.byteOffset||0)+(a.byteOffset||0),t={5126:[4,'readFloatLE'],5123:[2,'readUInt16LE'],5121:[1,'readUInt8']}[a.componentType];assert.ok(!v.byteStride);return Array.from({length:a.count*n},(_,i)=>buf[t[1]](off+i*t[0]))}
 return {bones:g.skins[0].joints.map((i,index)=>({name:g.nodes[i].name,index})),joint:attr('JOINTS_0'),weight:attr('WEIGHTS_0'),positions:attr('POSITION')};
}
test('actual Final04 MAYK maps 28 authored joints into 17 existing animated channels, normalized weights',()=>{
 assert.ok(R,'missing MAYK adapter');
 for(const name of ['mayk-desktop.glb','mayk-mobile.glb']){
  const a=read(name);assert.equal(a.bones.length,28);
  assert.equal(a.positions.length,24253*3);
  for(const sides of [['R','L'],['L','R']]){
   const m=R.channelMap(a.bones,sides);assert.equal(m.names.length,17);assert.equal(m.table.size,28);
   const {ids,weights}=R.mapWeights(m.table,a.joint,a.weight);assert.equal(ids.length,24253*4);assert.ok(ids.every(i=>i>=0&&i<17));
   for(let i=0;i<weights.length;i+=4)assert.ok(Math.abs(weights[i]+weights[i+1]+weights[i+2]+weights[i+3]-1)<.001);
  }
  const scarf=a.positions.filter((_,i)=>i%3===0&&a.positions[i]>.32&&a.positions[i+1]>=.75&&a.positions[i+1]<=1.22&&a.positions[i+2]<.08).length;
  assert.equal(scarf,894,'original approved geometry preserved');
  const masks=[];for(let i=0;i<a.positions.length;i+=3){const m=ninjaScarfMask(...a.positions.slice(i,i+3));if(m)masks.push(m)}
  assert.equal(masks.length,981,'all scarf surface including 87 distal lower-strip vertices');
  assert.equal(masks.filter(m=>m.strip===0).length,491);assert.equal(masks.filter(m=>m.strip===1).length,490);
  assert.ok(masks.every(m=>m.blend>=0&&m.blend<=1&&m.tip>=0&&m.tip<=1));
 }
});
test('invalid weights or unknown joint do not silently deform the model',()=>{
 assert.ok(R,'missing MAYK adapter');
 assert.throws(()=>R.channelMap([{name:'root',index:0}],['R','L']));
 assert.throws(()=>R.mapWeights(new Map([[0,0]]),[0,1,0,0],[.5,.5,0,0]));
 assert.throws(()=>R.mapWeights(new Map([[0,0]]),[0,0,0,0],[.4,0,0,0]));
});
