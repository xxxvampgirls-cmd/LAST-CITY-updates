import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {precinct,approach,vertexData,grain,sakura} from './sakura-recipes.mjs';
const dir=resolve(process.argv[2]||'arena');
const {makeValley}=await import(pathToFileURL(resolve(dir,'classic-terrain.mjs')));
// Classic's browser script declares riverLayout at top level.
import vm from 'node:vm';
const browser={};
vm.runInNewContext(readFileSync(resolve(dir,'classic-river.js'),'utf8'),browser);
globalThis.window=browser;
const xy=([x,y])=>({x:x*3000,y:y*3000});
const top=[[.055,.945],[.1,.9],[.1,.48],[.14,.18],[.24,.1],[.9,.1],[.945,.055]].map(xy);
const paths=[top,[[.055,.945],[.1,.9],[.32,.68],[.5,.5],[.68,.32],[.9,.1],[.945,.055]].map(xy),
  top.map(p=>({x:3000-p.x,y:3000-p.y})).reverse()];
// Reduced fixture: real mobile terrain code and lanes, no live tactical objects.
const w={size:3000,index:0,paths,cross:[],rocks:[],camps:[],bosses:[],towers:[],bases:[]};
const valley=makeValley(w,true,'full');
const anchors=[{x:1090,y:743},{x:1230,y:816},{x:1322,y:915}];
const opts={sites:approach(anchors),height:valley.height,allow:(x,z,r)=>Math.abs(valley.bank(x,z))>95+r};
const result=precinct(opts),{mesh,accepted,rejected}=result;
assert.deepEqual(precinct(opts),result);
assert.notDeepEqual(grain(12),grain(13));
assert.notDeepEqual(precinct({...opts,seed:75}).mesh.positions,mesh.positions);
assert.deepEqual(precinct({...opts,palette:{...sakura,roof:0}}).mesh.positions,mesh.positions);
assert.equal(new Set(accepted.map(s=>s.kind)).size,3);
const N=mesh.positions.length/3;
assert.equal(mesh.colors.length,N*4);
assert.equal(mesh.uvs.length,N*2);
assert(mesh.indices.length/3<=2200);
assert(Object.values(mesh).every(a=>a.every(Number.isFinite)));
assert(mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i<N));
const pos=i=>mesh.positions.slice(3*i,3*i+3);
for(const s of accepted){
  for(let j=s.first;j<s.first+s.count;j+=3){
    const [a,b,c]=mesh.indices.slice(j,j+3).map(pos);
    for(const [x,,z] of [a,b,c])assert(Math.hypot(x-s.x,z-s.y)<=s.r+.0001);
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((v,i)=>v-a[i]);
    assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-6);
  }
}
for(const overrides of [{budget:1},{allow:()=>false},{height:x=>x*20}]){
  const bad=precinct({...opts,...overrides});
  assert.equal(bad.mesh.positions.length,0);
  assert.equal(bad.rejected.length,opts.sites.length);
}
assert.throws(()=>precinct({...opts,height:()=>NaN}),/terrain/);
const flat={...opts,height:()=>0,allow:()=>true};
const doubled=precinct({...flat,hero:96,sites:approach(anchors.map(p=>({x:p.x*2,y:p.y*2})),96)});
assert.deepEqual(doubled.mesh.positions,precinct(flat).mesh.positions.map(x=>2*x));
if(process.argv[3]){
  await import(pathToFileURL(resolve(process.argv[3])));
  const data=vertexData(globalThis.BABYLON,result);
  data._validate();
  assert(data.normals.every(Number.isFinite));
}
console.log({accepted:accepted.map(s=>s.id),rejected,triangles:mesh.indices.length/3,vertices:N});
import {fromGarden} from './sakura-garden-batch.mjs';
import {WEST_GARDEN_DOORS,planWesternPrecinctGarden} from './western-precinct-garden.mjs';
w.rocks=WEST_GARDEN_DOORS.map(d=>({...d.anchor,r:d.radius}));
const v=makeValley(w,true,'full');
const plan=planWesternPrecinctGarden(w,v,w.rocks,{focus:{x:1176,y:864},decor:[]});
const before=JSON.stringify(w);
const garden=fromGarden(w,v,plan,{blocked:()=>false});
assert.equal(JSON.stringify(w),before);
assert.equal(fromGarden(w,v,plan,{blocked:()=>true}).accepted.length,0);
assert(garden.accepted.length);
console.log('044',garden.accepted.map(s=>s.id),garden.rejected.length,garden.mesh.indices.length/3);
export {result,garden};

import {reviewGLB} from './sakura-review-glb.mjs';
import {writeFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
for(const [name,recipe] of [['kit',result],['garden',garden]]){
  const bytes=reviewGLB(recipe);
  assert.deepEqual(bytes,reviewGLB(recipe));
  assert.equal(bytes.length,bytes.readUInt32LE(8));
  const end=20+bytes.readUInt32LE(12);
  const doc=JSON.parse(bytes.toString('utf8',20,end));
  assert.equal(doc.buffers[0].byteLength,bytes.length-end-8);
  const view=i=>{const v=doc.bufferViews[i];return bytes.subarray(end+8+v.byteOffset,end+8+v.byteOffset+v.byteLength)};
  assert.deepEqual(view(0),Buffer.from(Float32Array.from(recipe.mesh.positions).buffer));
  assert.deepEqual(view(4),Buffer.from(Uint16Array.from(recipe.mesh.indices).buffer));
  for(let j=0,n=view(1);j<n.length;j+=12)
    assert(Math.abs(Math.hypot(n.readFloatLE(j),n.readFloatLE(j+4),n.readFloatLE(j+8))-1)<1e-5);
  const png=view(5),raw=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
  for(let i=0;i<64;i++)assert.deepEqual(raw.subarray(i*257+1,i*257+257),Buffer.from(recipe.texture.slice(i*256,i*256+256)));
  if(process.env.LC_REVIEW_DIR)writeFileSync(resolve(process.env.LC_REVIEW_DIR,name+'.glb'),bytes,{flag:'wx'});
}
