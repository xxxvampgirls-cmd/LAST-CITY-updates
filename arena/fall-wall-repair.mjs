// Opt-in existing asset correction only. Remove the exact authored cyan water
// cuboid from Falls_body; existing two independently animated cascade foam
// layers and original rock/pool triangles remain byte-identical.
const expectedPositions=5328,expectedIndices=1784*3;
const eps=2e-5;
const eq=(a,b)=>Math.abs(a-b)<=eps;
const cyan=c=>c[0]<.72*c[1]&&c[0]<.78*c[2]&&c[1]>.30&&c[2]>.30;
const caps=[[-2,2],[-.04,3.96],[-2.96,-2.44]];
function corner(p){
 let n=0;for(let k=0;k<3;k++){if(eq(p[k],caps[k][1]))n|=1<<k;else if(!eq(p[k],caps[k][0]))return null;}return n;
}
const sig=a=>a.slice().sort((x,y)=>x-y).join(',');
const EXPECTED=new Set([
 [0,1,5],[0,5,4], // bottom
 [4,5,7],[4,7,6], // z max face
 [5,1,3],[5,3,7], // x max face
 [1,0,2],[1,2,3], // z min face
 [0,4,6],[0,6,2], // x min face
 [6,7,3],[6,3,2]  // top
].map(sig));
export function removeFallWaterWall(data){
 const p=data?.positions,c=data?.colors,ix=data?.indices;
 const fail=reason=>({ok:false,reason,indices:ix});
 if(p?.length!==expectedPositions*3||c?.length!==expectedPositions*4||ix?.length!==expectedIndices)return fail('Unexpected Falls_body full topology (LOD/source drift)');
 const removed=[],keep=[],found=new Set();
 for(let i=0;i<ix.length;i+=3){
  const a=[ix[i],ix[i+1],ix[i+2]];
  if(a.some(j=>!Number.isInteger(j)||j<0||j>=expectedPositions))return fail('Invalid source index');
  const corners=a.map(j=>corner(p.slice(j*3,j*3+3)));
  if(corners.every(k=>k!==null)&&a.every(j=>cyan(c.slice(j*4,j*4+3)))){
   const face=sig(corners);if(!EXPECTED.has(face)||found.has(face))return fail('Unexpected wall face / duplicate');found.add(face);removed.push(i/3);
  }else keep.push(...a);
 }
 if(removed.length!==12||found.size!==EXPECTED.size)return fail('Exact twelve cyan cuboid triangles not found');
 const indices=Array.isArray(ix)?keep:new ix.constructor(keep);
 return {ok:true,indices,removed,trianglesBefore:ix.length/3,trianglesAfter:indices.length/3};
}
const originals=new WeakMap();
// Diagnostic toggle only on exact active full-resolution body mesh. Never
// touches other meshes, materials, flow sheets, transforms or navigation.
export function toggleNativeFallWall(B,scene,enabled){
 const meshes=scene.meshes.filter(m=>m.name==='classic / fall');
 return meshes.map(mesh=>{
  const existing=originals.get(mesh);
  if(!enabled){
   if(!existing)return {mesh:mesh.name,ok:true,restored:false};
   const now=mesh.getIndices();if(now.length!==existing.fixed.length||Array.from(now).some((v,i)=>v!==existing.fixed[i]))return {mesh:mesh.name,ok:false,reason:'Changed indices since toggle; refusing restore'};
   mesh.setIndices(existing.original,null,false);originals.delete(mesh);return {mesh:mesh.name,ok:true,restored:true};
  }
  if(existing)return {mesh:mesh.name,ok:true,already:true};
  const original=mesh.getIndices(),result=removeFallWaterWall({positions:mesh.getVerticesData(B.VertexBuffer.PositionKind),colors:mesh.getVerticesData(B.VertexBuffer.ColorKind),indices:original});
  if(!result.ok)return {mesh:mesh.name,ok:false,reason:result.reason};
  originals.set(mesh,{original:original.slice(),fixed:result.indices.slice()});
  mesh.setIndices(result.indices,null,false);
  return {mesh:mesh.name,ok:true,removed:result.removed,trianglesBefore:result.trianglesBefore,trianglesAfter:result.trianglesAfter};
 });
}
