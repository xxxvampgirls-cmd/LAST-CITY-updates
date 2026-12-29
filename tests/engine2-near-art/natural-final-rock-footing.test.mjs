import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import {decodeNaturePack} from './nature-pack.mjs';import {fitNaturalRockFooting} from './natural-final-rock-footing.mjs';
const pack=decodeNaturePack(zlib.gunzipSync(fs.readFileSync(new URL('./classic-nature-hybrid-pack.bin.gz',import.meta.url)))).basalt;
const probe=JSON.parse(fs.readFileSync(new URL('./rendered-natural-world-final/baseline/native-probes.json',import.meta.url))), rocks=probe.rows.filter(r=>r.key==='basalt');
const src={...pack,indices:pack.levels[1]};const minY=Math.min(...src.positions.filter((_,i)=>i%3===1)),maxY=Math.max(...src.positions.filter((_,i)=>i%3===1));
function fixture(a){const w=a.worst,d=a.deepest,dx=d.x-w.x,dz=d.z-w.z;return (x,z)=>{const u=Math.max(0,Math.min(1,((x-w.x)*dx+(z-w.z)*dz)/(dx*dx+dz*dz)));return w.terrainY*(1-u)+d.terrainY*u}}
test('actual exact native matrices and lowest-ring worst/deepest points, explicit synthetic interpolation elsewhere',()=>{
 const saved=src.positions.slice(),uv=src.uvs.slice(),out=[];
 for(const a of rocks){assert.equal(a.sourceVertices,src.positions.length/3);assert.equal(a.triangles,src.indices.length/3);
  const r=fitNaturalRockFooting(src,a.matrix,fixture(a));const s=r.report.samples.filter(q=>Math.hypot(q.x-a.worst.x,q.z-a.worst.z)<1e-3&&Math.abs(q.worldY-a.worst.supportY)<1e-3);assert.ok(s.length,JSON.stringify(a.worst));assert.ok(Math.abs(s[0].before-a.maxGap)<1e-3);assert.ok(s[0].after<=.65);
  assert.equal(r.data.indices,src.indices);assert.equal(r.data.uvs,src.uvs);assert.deepEqual(r.matrix,a.matrix);assert.ok(r.report.maxDrop<=r.report.cap+1e-6);
  for(let i=0;i<saved.length;i++){if(i%3!==1||saved[i]>=minY+(maxY-minY)*.30)assert.equal(r.data.positions[i],saved[i]);if(i%3===1)assert.ok(r.data.positions[i]<=saved[i]+1e-6)}
  out.push([a.x,r.report.ok,r.report.maxGapBefore,r.report.maxGapAfter,r.report.maxDrop,r.report.cap]);
 }
 assert.deepEqual(src.positions,saved);assert.deepEqual(src.uvs,uv);console.log('synthetic between actual measured endpoints',out)
});
test('actual source LOD edge gap is not silently accepted, missing terrain rejects',()=>{
 const a=rocks[0],r=fitNaturalRockFooting(src,a.matrix,()=>null);assert.equal(r.ok,false);assert.ok(r.report.missing>0);
 const severe=fitNaturalRockFooting(src,a.matrix,()=>-100);assert.equal(severe.ok,false);assert.ok(severe.report.maxGapAfter>.65);assert.ok(severe.report.maxDrop<=severe.report.cap);
});
