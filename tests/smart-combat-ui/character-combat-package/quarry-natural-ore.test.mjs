import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMineralOutcrop} from '../../../arena/mineral-outcrop.mjs';
import {quarryLandmarkPlan,buildQuarryLandmark} from '../../../arena/quarry-landmark-kit.mjs';
import {buildEnergyQuarry} from '../../../arena/classic-energy-quarry.mjs';
const raw=fs.readFileSync(new URL('../../../arena/assets/world/Resources/Amethyst.glb',import.meta.url));
const n=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+n)),bin=raw.subarray(28+n),p=j.meshes[0].primitives[0];
const get=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],off=(v.byteOffset||0)+(a.byteOffset||0),ch={SCALAR:1,VEC3:3,VEC4:4}[a.type],f=a.componentType===5126?'readFloatLE':a.componentType===5123?'readUInt16LE':'readUInt32LE',bytes=a.componentType===5123?2:4;return Array.from({length:a.count*ch},(_,q)=>bin[f](off+q*bytes))};
const source={positions:get(p.attributes.POSITION),normals:get(p.attributes.NORMAL),colors:get(p.attributes.COLOR_0),indices:get(p.indices)};
const H=(x,z)=>2*Math.sin(x*.023)+1.2*Math.cos(z*.017),actor={kind:'camp',name:'Энергоголем',home:{x:120,y:130}},anchor={x:252,y:130,r:34};
test('new amber quarry formation has three different five-facet shoots, grounded rock and exact old budget',()=>{
 const before=JSON.stringify(source),r=buildMineralOutcrop('quarry',source);
 assert.equal(r.ok,true,r.reason);assert.equal(JSON.stringify(source),before);
 assert.equal(r.report.rocks,3);assert.equal(r.report.shards,3);assert.equal(r.report.flatPedestals,0);assert.equal(r.report.facets,5);
 assert.ok(r.report.groundContacts>=9&&r.report.mossVertices>=6);
 assert.ok(r.data.indices.length<=source.indices.length&&r.data.positions.length<=source.positions.length);
 assert.ok(r.data.colors.slice(r.emission.rockVertices*4).filter((x,i)=>i%4===0).some((x,i)=>x>.6));
 for(let i=r.emission.rockVertices*4;i<r.data.colors.length;i+=4)assert.ok(r.data.colors[i]>r.data.colors[i+2],'amber facets must not return the old blue tint');
 for(let i=0;i<r.data.normals.length;i+=3)assert.ok(Math.abs(Math.hypot(...r.data.normals.slice(i,i+3))-1)<1e-5);
});
test('two quarry mineral sites are terrainless plinth-free accents rooted at actual uneven terrain; lamp and stock path unchanged',()=>{
 const stock=quarryLandmarkPlan(actor,anchor,H),q=quarryLandmarkPlan(actor,anchor,H,{naturalOre:true});
 assert.deepEqual(q[0],stock[0]);
 for(const o of q.slice(1)){
  assert.equal(o.kind,'ore');assert.ok(Math.abs(o.y-(H(o.x,o.z)-.6))<1e-8);
  assert.ok(Math.hypot(o.x-anchor.x,o.z-anchor.y)+o.radius<=anchor.r);
  assert.ok(o.height<stock[1].height);
 }
 assert.notDeepEqual(q,stock);assert.deepEqual(quarryLandmarkPlan(actor,anchor,H),stock);
});
test('landmark candidate removes both old ore props without additional triangles and retains same lamp, rocks, terrain trim',()=>{
 const data={...source,uvs:Array.from({length:source.positions.length/3*2},(_,i)=>i%2?.25:.875)},a={data,lods:[data.indices]},kit={art:{crag:a,limestone:a,basalt:a,lamp:a,ore:a}};
 const opts={height:H,entryAngle:0,clip:(x,z)=>[x,z]},full=buildEnergyQuarry(actor,{...opts,anchor}).details,base=buildEnergyQuarry(actor,{...opts,anchor:null}).details;
 const A=buildQuarryLandmark(full,base,actor,anchor,H,kit),B=buildQuarryLandmark(full,base,actor,anchor,H,kit,{naturalOre:true});
 assert.equal(B.naturalOre.active,true);assert.equal(B.naturalOre.report.shards,3);assert.equal(B.retainedTriangles,A.retainedTriangles);assert.equal(B.rockTriangles,A.rockTriangles);
 assert.deepEqual(B.landmarkPlan[0],A.landmarkPlan[0]);assert.ok(B.geometry.indices.length<A.geometry.indices.length);
 assert.equal(B.geometry.uvs.length,B.geometry.positions.length/3*2);
 assert.deepEqual(buildQuarryLandmark(full,base,actor,anchor,H,kit).geometry,A.geometry);
});
