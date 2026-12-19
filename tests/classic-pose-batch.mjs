import test from 'node:test';
import assert from 'node:assert/strict';
import { createPoseBatches } from '../arena/classic-pose-batch.mjs';

const item=(x,y,rest={})=>({key:'pose',x,y,...rest});
function fixture(size=2) {
  let byteCount=0, terrainOffset=0;
  const mesh={thinInstanceCount:0,enabled:false,uploads:[],allocations:0,
    setEnabled(v){this.enabled=v;},
    thinInstanceSetBuffer(_k,a){this.buffer=a;this.allocations++;},
    thinInstanceBufferUpdated(){this.uploads.push([...this.buffer.subarray(0,this.thinInstanceCount*16)]);}};
  const matrices=new Float32Array(size*16);
  mesh.buffer=matrices;
  const updater=createPoseBatches(new Map([['pose',{mesh,matrices,count:0,triangles:12}]]),
    (x,y)=>x/4-y/8+terrainOffset,n=>byteCount+=n);
  return {mesh,updater,bytes:()=>byteCount,setTerrain:v=>terrainOffset=v};
}

function classicMatrix({x,y,z=0,angle=0,scale=1},offset=0){
  const c=Math.cos(angle||0)*(scale||1),s=Math.sin(angle||0)*(scale||1);
  return Array.from(Float32Array.of(c,0,s,0,0,scale||1,0,0,-s,0,c,0,x,(z||0)+x/4-y/8+offset,y,1));
}

test('first render uploads exact matrices and unchanged float32 values skip redundant transfer',()=>{
  const {mesh,updater}=fixture();
  const entries=[item(902.1220092,-0),item(304.23400343,367.96933,{z:2.9,angle:.3,scale:1.4})];
  for(let i=0;i<6;i++)assert.deepEqual(updater(entries),{count:2,triangles:24});
  assert.equal(mesh.uploads.length,1);
  assert.deepEqual(mesh.uploads[0],entries.flatMap(e=>classicMatrix(e)));
});

test('movement, turn, scale and height can independently trigger new matrices',()=>{
  const {mesh,updater,setTerrain}=fixture();
  let a=item(300,400);
  updater([a]);
  for(const change of [{x:299},{y:388},{angle:2.2},{scale:1.2},{z:10.5}]){
    a={...a,...change};
    updater([a]);
    assert.deepEqual(mesh.uploads.at(-1),classicMatrix(a));
  }
  setTerrain(2);
  updater([a]);
  assert.deepEqual(mesh.uploads.at(-1),classicMatrix(a,2));
  assert.equal(mesh.uploads.length,7);
});

test('removed poses, reorder, count change, reappearance and buffer growth',()=>{
  const {mesh,updater,bytes}=fixture(1);
  const a=item(10,20),b=item(30,40);
  updater([a]);updater([a,b]);
  assert.equal(mesh.allocations,1);assert.equal(bytes(),64);
  assert.equal(mesh.thinInstanceCount,2);
  assert.deepEqual(mesh.uploads.at(-1),[...classicMatrix(a),...classicMatrix(b)]);
  updater([b,a]);assert.deepEqual(mesh.uploads.at(-1),[...classicMatrix(b),...classicMatrix(a)]);
  updater([b]);assert.deepEqual(mesh.uploads.at(-1),classicMatrix(b));
  updater([{key:'destroyed'}]);
  assert.equal(mesh.thinInstanceCount,0);assert.equal(mesh.enabled,false);
  updater([b]);
  assert.equal(mesh.thinInstanceCount,1);assert.equal(mesh.enabled,true);
  assert.equal(mesh.uploads.length,5);
  assert.deepEqual(mesh.uploads.at(-1),classicMatrix(b));
});
