// Babylon VertexData.ExtractFromMesh returns enumerable bound _applyTo.
// Never spread it into a new VertexData: that copies the old apply closure.
import {removeFallWaterWall,toggleNativeFallWall} from './fall-wall-repair.mjs';
const same=(a,b,eps=0)=>a==null&&b==null||!!a&&!!b&&a.length===b.length&&Array.prototype.every.call(a,(v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=eps);
export function createOutletVertexData(B,d){
 if(!d?.positions?.length||!d.normals?.length||!d.indices?.length)throw Error('missing exact outlet fields');
 const clean=new B.VertexData();
 // Only actual authored/rendered public fields; no private closures or metadata.
 clean.positions=d.positions;clean.normals=d.normals;clean.indices=d.indices;
 if(d.colors!=null)clean.colors=d.colors;if(d.uvs!=null)clean.uvs=d.uvs;
 return clean;
}
function verify(B,m,d){const V=B.VertexBuffer;return same(m.getVerticesData(V.PositionKind),d.positions,2e-6)&&same(m.getVerticesData(V.NormalKind),d.normals,2e-6)&&same(m.getVerticesData(V.ColorKind),d.colors,2e-6)&&same(m.getVerticesData(V.UVKind),d.uvs,2e-6)&&same(m.getIndices(),d.indices)&&m.subMeshes?.length===1&&m.subMeshes[0].indexStart===0&&m.subMeshes[0].indexCount===d.indices.length;}
export function ensureOutletMesh(B,scene,mesh,key,expected,source){
 if(verify(B,mesh,expected))return {ok:true,repaired:false,indices:mesh.getTotalIndices()};
 const fail=reason=>({ok:false,reason,indices:mesh.getTotalIndices()});
 if(key!=='fall'||scene.meshes.filter(m=>m.name==='classic / fall').length!==1||mesh.name!=='classic / fall'||mesh.material?.name!=='painted basalt'||!verify(B,mesh,source))return fail('not exact original native body');
 const removal=removeFallWaterWall(source);if(!removal.ok||!same(removal.indices,expected.indices)||!same(source.normals,expected.normals,2e-6)||!same(source.colors,expected.colors,2e-6)||!same(source.uvs,expected.uvs,2e-6))return fail('wall or nonposition source mismatch');
 const pool=new Set(Array.from(source.indices.slice(0,36)));let changed=0;
 if(pool.size!==24||source.positions.length!==expected.positions.length)return fail('pool identity mismatch');
 for(let i=0;i<source.positions.length;i++)if(Math.abs(source.positions[i]-expected.positions[i])>2e-6){if(i%3!==1||!pool.has(Math.floor(i/3)))return fail('non-pool vertex changed');changed++;}
 if(changed!==24)return fail('pool vertex count mismatch');
 const original=Array.from(mesh.getVerticesData(B.VertexBuffer.PositionKind));
 try{const repaired=toggleNativeFallWall(B,scene,true);if(repaired.length!==1||!repaired[0].ok||!same(mesh.getIndices(),expected.indices))throw Error('known wall toggle failed');
  mesh.setVerticesData(B.VertexBuffer.PositionKind,Float32Array.from(expected.positions),false);
  if(!verify(B,mesh,expected))throw Error('corrected native body differs');
  return {ok:true,repaired:true,indices:mesh.getTotalIndices(),poolVerticesMoved:changed};
 }catch(e){try{mesh.setVerticesData(B.VertexBuffer.PositionKind,original,false);const r=toggleNativeFallWall(B,scene,false);if(!r[0]?.ok||!verify(B,mesh,source))throw Error('restore differs');}catch(rollback){throw Error('Outlet runtime repair rollback failed '+String(rollback.message||rollback));}return fail(String(e.message||e));}
}
