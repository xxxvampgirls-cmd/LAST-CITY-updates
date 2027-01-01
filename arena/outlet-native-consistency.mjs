// Private, at creation / explicit after-render capture only. No per-frame scans.
import {removeFallWaterWall,toggleNativeFallWall} from './fall-wall-repair.mjs';
const keys=['fall','Falls_flow0','Falls_flow1'];
const same=(a,b,eps=0)=>a==null&&b==null||!!a&&!!b&&a.length===b.length&&Array.prototype.every.call(a,(v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=eps);
const expectedKind={fall:'painted basalt',Falls_flow0:'cascade foam',Falls_flow1:'cascade foam'};
function wallProjection(B,scene,positions,colors,matrices){
 const c=scene.activeCamera,e=scene.getEngine?.();
 if(!c||!e||!B.Vector3?.Project||!B.Matrix?.FromArray||!c.viewport?.toGlobal)return null;
 const viewport=c.viewport.toGlobal(e.getRenderWidth(),e.getRenderHeight()),transform=scene.getTransformMatrix(),out=[];
 const caps=[[-2,2],[-.04,3.96],[-2.96,-2.44]],ids=[];
 for(let i=0;i<positions.length/3;i++)if(caps.every((cap,k)=>cap.some(v=>Math.abs(v-positions[3*i+k])<2e-5))&&colors?.[4*i]<.72*colors[4*i+1]&&colors[4*i]<.78*colors[4*i+2])ids.push(i);
 for(const matrix of matrices){
  const m=B.Matrix.FromArray(matrix),lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];let n=0;
  for(const i of ids){const p=B.Vector3.Project(new B.Vector3(...positions.slice(i*3,i*3+3)),m,transform,viewport);if(!Number.isFinite(p.x+p.y+p.z)||p.z<0||p.z>1)continue;n++;lo[0]=Math.min(lo[0],p.x);lo[1]=Math.min(lo[1],p.y);hi[0]=Math.max(hi[0],p.x);hi[1]=Math.max(hi[1],p.y);}
  out.push({projectedRemovedVertices:n,rect:n?{min:lo,max:hi}:null});
 }
 return out;
}
export function auditOutletNative(B,scene,plan,{allowRepair=false,stage='capture'}={}){
 if(!plan?.ok||!scene?.meshes||!B?.VertexBuffer)return {ok:false,stage,reason:'no validated creation plan'};
 const rows=[],named=scene.meshes.filter(m=>/Falls_body|Falls_flow|classic \/ fall$/.test(m.name)),active=scene.getActiveMeshes?.(),activeSet=new Set(active?.data?.slice(0,active.length)||[]);
 for(const key of keys){
  const name='classic / '+key,matches=scene.meshes.filter(m=>m.name===name),expected=plan.data[key];
  if(matches.length!==1||!expected){rows.push({name,ok:false,reason:'missing or duplicate exact named owner',matches:matches.length});continue;}
  const mesh=matches[0],V=B.VertexBuffer,p=mesh.getVerticesData(V.PositionKind),n=mesh.getVerticesData(V.NormalKind),c=mesh.getVerticesData(V.ColorKind),uv=mesh.getVerticesData(V.UVKind),matrices=plan.matrices[key];
  const vertexMatch=same(p,expected.positions,2e-6)&&same(n,expected.normals,2e-6)&&same(c,expected.colors,2e-6)&&same(uv,expected.uvs,2e-6);
  const count=mesh.thinInstanceCount,buf=mesh._thinInstanceDataStorage?.matrixData,slots=[];
  let matrixOK=Number.isInteger(count)&&count>=0&&count<=2&&buf?.length>=count*16;
  if(matrixOK)for(let i=0;i<count;i++){const slot=matrices.findIndex(m=>same(buf.subarray(i*16,(i+1)*16),m,.0005));if(slot<0||slots.includes(slot))matrixOK=false;slots.push(slot);}
  const materialOK=mesh.material?.name===expectedKind[key];let indexMatch=same(mesh.getIndices(),expected.indices),repairable=false,repaired=false;
  if(key==='fall'&&!indexMatch&&vertexMatch&&matrixOK&&materialOK&&named.length===3){
   const removal=removeFallWaterWall({positions:p,colors:c,indices:mesh.getIndices()});repairable=removal.ok&&same(removal.indices,expected.indices);
   if(repairable&&allowRepair){const attempt=toggleNativeFallWall(B,scene,true);repaired=attempt.length===1&&attempt[0].ok&&same(mesh.getIndices(),expected.indices);indexMatch=same(mesh.getIndices(),expected.indices);}
  }
  const submeshes=mesh.subMeshes?.map(s=>({start:s.indexStart,count:s.indexCount}))||[];
  const rangeOK=submeshes.length===1&&submeshes[0].start===0&&submeshes[0].count===expected.indices.length;
  const bounds=mesh.getBoundingInfo?.()?.boundingBox;
  rows.push({name,meshId:mesh.uniqueId,ok:vertexMatch&&indexMatch&&matrixOK&&materialOK&&rangeOK,vertexMatch,indexMatch,matrixOK,materialOK,rangeOK,repairable,repaired,indices:mesh.getTotalIndices(),vertices:mesh.getTotalVertices(),submeshes,enabled:mesh.isEnabled?.(),active:activeSet.has(mesh),visible:mesh.isVisible,count,activeSlots:slots,material:mesh.material?.name,geometryId:mesh.geometry?.id??null,indexBufferCapacity:mesh.geometry?.getIndexBuffer?.()?.capacity??null,bounds:bounds?{min:bounds.minimumWorld.asArray(),max:bounds.maximumWorld.asArray()}:null,removedWallScreen:stage!=='creation'&&key==='fall'&&vertexMatch&&matrixOK?wallProjection(B,scene,p,c,slots.map(i=>matrices[i])):null});
 }
 return {ok:rows.length===3&&rows.every(r=>r.ok)&&named.length===3,stage,rows,named:named.map(m=>({name:m.name,id:m.uniqueId,active:activeSet.has(m)})),note:'CPU indices/submesh range/active-slot evidence only; no GPU draw proof. Removed wall projection is reference, not visibility of a surviving triangle.'};
}
