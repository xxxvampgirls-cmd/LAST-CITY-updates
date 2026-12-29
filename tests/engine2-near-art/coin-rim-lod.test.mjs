import test from 'node:test';
import assert from 'node:assert/strict';
import B from './babylon-9.39.cjs';
import {compactRimIndices,makeMintLod} from './coin-rim-lod.mjs';

test('original torus surface positions and normals reused; 24 major by 8 minor closed quads',()=>{
 const e=new B.NullEngine(),s=new B.Scene(e),m=B.MeshBuilder.CreateTorus('rim',{diameter:1.76,thickness:.14,tessellation:24},s);
 const i=compactRimIndices(m.getTotalVertices(),m.getIndices(),24,8);
 assert.equal(i.length,24*8*6);assert.ok(i.every(x=>x>=0&&x<625));assert.equal(new Set(i).size,25*9);
 const old=m.getIndices();assert.equal(old.length,3750);
 const p=m.getVerticesData(B.VertexBuffer.PositionKind);
 for(let j=0;j<i.length;j+=3){const [a,b,c]=[i[j],i[j+1],i[j+2]].map(x=>B.Vector3.FromArray(p,x*3));assert.ok(B.Vector3.Cross(b.subtract(a),c.subtract(a)).lengthSquared()>1e-9);}
 assert.deepEqual(Array.from(m.getIndices()),Array.from(old));e.dispose();
});
test('merge-index layout validated; blank and stamp indices exact, unexpected source fails open',()=>{
 const e=new B.NullEngine(),s=new B.Scene(e),blank=B.MeshBuilder.CreateCylinder('blank',{diameter:2,height:.25,tessellation:24},s),r1=B.MeshBuilder.CreateTorus('rim',{diameter:1.76,thickness:.14,tessellation:24},s),box=B.MeshBuilder.CreateBox('stamp',{},s),r2=B.MeshBuilder.CreateTorus('rim',{diameter:1.76,thickness:.14,tessellation:24},s),parts=[blank,r1,box,r2];
 const blankCount=blank.getTotalIndices();const plan=makeMintLod(parts);assert.ok(plan);const merged=B.Mesh.MergeMeshes(parts,true,false);
 assert.deepEqual(Array.from(merged.getIndices()),Array.from(plan.original));assert.equal(plan.original.length-plan.compact.length,2*(3750-1152));
 assert.deepEqual(Array.from(plan.compact.slice(0,blankCount)),Array.from(plan.original.slice(0,blankCount))); // original index prefix
 assert.equal(compactRimIndices(12,[0,1,2],24,8),null);
 e.dispose();
});
test('thin area energy ring retains 32 circular segments, reduces minor curvature only',()=>{
 const e=new B.NullEngine(),s=new B.Scene(e),m=B.MeshBuilder.CreateTorus('area-energy',{diameter:2,thickness:.025,tessellation:32},s);
 const i=compactRimIndices(m.getTotalVertices(),m.getIndices(),32,8);assert.ok(i);assert.equal(m.getTotalIndices()/3,2178);assert.equal(i.length/3,512);
 const p=m.getVerticesData(B.VertexBuffer.PositionKind);
 for(let j=0;j<i.length;j+=3){const [a,b,c]=[i[j],i[j+1],i[j+2]].map(x=>B.Vector3.FromArray(p,x*3));assert.ok(B.Vector3.Cross(b.subtract(a),c.subtract(a)).lengthSquared()>1e-12);}
 e.dispose();
});
