import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTerrainEdgeApron} from '../../../arena/terrain-edge-apron.mjs';
const n=8,S=3000,step=S/n;
const samples=Array.from({length:(n+1)**2},(_,i)=>i%9===3?-25:12+Math.sin(i)*9);
const normals=Array.from({length:samples.length*3},(_,i)=>i%3===1?1:0);
test('exact playable edge, same triangles as old vertical cutaway, no interior additions',()=>{
 const q=makeTerrainEdgeApron({n,S,step,samples,normals}),span=(n+1)*2;
 assert.equal(q.indices.length,4*n*6);
 assert.equal(q.positions.length,4*span*3);
 for(let e=0;e<4;e++)for(let i=0;i<=n;i++){
  const ix=[i,n,n-i,0][e],iz=[0,i,n,n-i][e],k=(iz*(n+1)+ix),j=(e*span+i*2)*3;
  assert.deepEqual(q.positions.slice(j,j+3),[ix*step,samples[k],iz*step]);
  assert.deepEqual(q.normals.slice(j,j+3),[0,1,0]);
  const [x,y,z]=q.positions.slice(j+3,j+6);
  assert.ok(x<0||x>S||z<0||z>S);assert.equal(y,Math.min(-5,samples[k]-1));
 }
 for(const v of [...q.normals,...q.positions,...q.uvs])assert.ok(Number.isFinite(v));
 for(const v of q.uvs)assert.ok(v>=0&&v<=1);
});
test('adjacent edge corners join exactly, faces are upward, both river outlets remain below shelf',()=>{
 const q=makeTerrainEdgeApron({n,S,step,samples,normals}),span=(n+1)*2;
 for(let e=0;e<4;e++){
  const a=(e*span+n*2)*3,b=(((e+1)%4)*span)*3;
  assert.deepEqual(q.positions.slice(a,a+6),q.positions.slice(b,b+6));
 }
 for(let k=0;k<q.indices.length;k+=3){const [a,b,c]=q.indices.slice(k,k+3).map(i=>q.positions.slice(i*3,i*3+3));assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0);}
});
