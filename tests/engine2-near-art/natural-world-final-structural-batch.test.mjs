import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import {decodeNaturePack} from './nature-pack.mjs';import {buildRockFootingBatch} from './natural-world-final-structural-batch.mjs';import {createNativeTerrainHeight,focalStructuralNativeProbe} from './natural-world-final-structural-probe.mjs';
const source=decodeNaturePack(zlib.gunzipSync(fs.readFileSync(new URL('./classic-nature-hybrid-pack.bin.gz',import.meta.url)))).basalt,rows=JSON.parse(fs.readFileSync(new URL('./rendered-natural-world-final/baseline/native-probes.json',import.meta.url))).rows.filter(a=>a.key==='basalt');
const B={VertexData:class{},VertexBuffer:{PositionKind:'positions',NormalKind:'normals',UVKind:'uvs',ColorKind:'colors'}},identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const fakeMesh=(d,name='test',material={id:'original'})=>({name,material,getVerticesData:k=>d[k],getIndices:()=>d.indices,getTotalIndices:()=>d.indices.length,freezeWorldMatrix(){},refreshBoundingInfo(){},computeWorldMatrix(){},getWorldMatrix:()=>({m:identity})});
test('actual eight source matrices injected into one merged batch with one existing material and exact source count',()=>{
 const items=rows.map(q=>({x:q.x,y:q.z,r:q.authoredRadius,height:source.bounds[1][1]*q.matrix[5],matrix:q.matrix.slice()})),far={x:500,y:500,r:20,height:20,matrix:identity.slice()},owner={key:'basalt',items:[...items,far],lods:source.levels,mesh:fakeMesh({...source,indices:source.levels[0]})},batches=[owner],original=JSON.stringify(items.map(a=>a.matrix)),created=[];
 const result=buildRockFootingBatch(B,batches,()=>40,(name,data,mat)=>{const m=fakeMesh(data,name,mat);created.push(m);return m});
 assert.ok(result.ok);assert.equal(created.length,1);assert.equal(batches.length,2);assert.deepEqual(owner.items,[far]);assert.deepEqual(result.batch.items,items);assert.equal(JSON.stringify(items.map(a=>a.matrix)),original);assert.equal(result.batch.mesh.material,owner.mesh.material);assert.equal(result.batch.mergedFooting.ranges.size,8);
 assert.equal(result.batch.mesh.getVerticesData('positions').length,source.positions.length*8);assert.deepEqual(result.batch.lods.map(l=>l.length),source.levels.map(l=>l.length*8));assert.ok(result.records.every(r=>r.ok&&r.maxGapAfter<=.65));
 const terrain=fakeMesh({positions:[2300,40,550,2600,40,550,2300,40,900,2600,40,900],indices:[0,2,1,1,2,3]},'garden sector synthetic');
 const q=focalStructuralNativeProbe(B,{meshes:[terrain]},batches,{x:2465,z:725,radius:150});assert.equal(q.rows.length,8);assert.ok(q.rows.every(r=>r.adaptedFooting&&r.missing===0&&r.maxGap<=.65&&r.sourceVertices===source.positions.length/3));
 // Failure before mesh creation is all-or-nothing.
 const badOwner={...owner,items:[...items,far]},bad=[badOwner];let calls=0;const fail=buildRockFootingBatch(B,bad,()=>-100,()=>calls++);assert.equal(fail.ok,false);assert.equal(calls,0);assert.equal(badOwner.items.length,9);assert.equal(bad.length,1);
});
test('rendered triangle sampler exact barycentric interpolation and outside missing',()=>{
 const terrain=fakeMesh({positions:[0,0,0,20,10,0,0,20,20,20,30,20],indices:[0,2,1,1,2,3]},'garden sector 0:0');
 const t=createNativeTerrainHeight(B,{meshes:[terrain]},{x:10,z:10,radius:30});assert.equal(t.height(10,10),15);assert.equal(t.height(2,4),5);assert.equal(t.height(25,25),null);assert.equal(t.terrainMeshes.length,1);
});
