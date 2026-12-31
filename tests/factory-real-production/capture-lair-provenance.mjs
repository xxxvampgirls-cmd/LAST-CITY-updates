import {vertexKinds} from './native-geometry-witness.mjs';
// Read-only actual scene diagnostic for the prior R6/R7 pending package.
// Does not invoke applyLairArtReview or edit the original meshes/scene.
const pins=[{edge:0,z:520,dir:1,home:[85,520]},{edge:3000,z:2480,dir:-1,home:[2915,2480]}];
const hold=(reason,extra={})=>({ok:false,status:'HOLD',reason,...extra});
const hex=a=>{let h=2166136261;for(const x of a){const v=new Float64Array([x]);for(const b of new Uint8Array(v.buffer))h=Math.imul(h^b,16777619);}return (h>>>0).toString(16).padStart(8,'0');};
export function captureLairProvenance(B,scene,inspect){
 try{
  if(!B?.VertexBuffer||!scene||typeof inspect!=='function')return hold('native scene/inspect unavailable');
  const s=inspect()?.status?.localContact??null,r=s?.lairArtReview??null;
  const ms=scene.meshes.filter(m=>m.name==='night hunt connected stone lairs');
  if(ms.length!==1)return hold('exact unique source owner missing',{found:ms.length});
  const m=ms[0],attrs=vertexKinds(m);if(JSON.stringify(attrs)!==JSON.stringify(['color','normal','position']))return hold('unexpected vertex streams',{attrs});
  if(m.thinInstanceCount||!m.material||m.material.name!=='night hunt cave basalt')return hold('unexpected owner/material');
  const P=Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)||[]),N=Array.from(m.getVerticesData(B.VertexBuffer.NormalKind)||[]),C=Array.from(m.getVerticesData(B.VertexBuffer.ColorKind)||[]),I=Array.from(m.getIndices()||[]);
  const count=P.length/3;if(!Number.isInteger(count)||N.length!==P.length||C.length!==count*4||I.length%3||!P.every(Number.isFinite)||!N.every(Number.isFinite)||!C.every(Number.isFinite)||!I.every(i=>Number.isInteger(i)&&i>=0&&i<count))return hold('actual geometry streams invalid');
  const sites=pins.map(({edge,z,dir,home})=>({edge,z,home,dir,vertices:0,triangles:0,bounds:[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]],frontMax:-Infinity}));const sid=p=>P[p*3]>1500?1:0;
  for(let i=0;i<count;i++){const a=sites[sid(i)],p=P.slice(i*3,i*3+3);a.vertices++;for(let k=0;k<3;k++){a.bounds[k][0]=Math.min(a.bounds[k][0],p[k]);a.bounds[k][1]=Math.max(a.bounds[k][1],p[k]);}a.frontMax=Math.max(a.frontMax,(p[0]-a.edge)*a.dir);}
  for(let i=0;i<I.length;i+=3){const q=I.slice(i,i+3).map(sid);if(q.some(x=>x!==q[0]))return hold('cross-site geometry unexpectedly joined');sites[q[0]].triangles++;}
  const shape=sites.every(a=>a.bounds[0][0]>=a.edge-110&&a.bounds[0][1]<=a.edge+110&&a.bounds[2][0]>=a.z-100&&a.bounds[2][1]<=a.z+100);
  const counts={196:[196,98],218:[206,109],326:[489,163]},t=I.length/3,expected=counts[t];
  if(!shape||!expected||sites.some(a=>a.vertices!==expected[0]||a.triangles!==expected[1]))return hold('unrecognized exact known revision geometry',{vertices:count,triangles:t,sites});
  const active=r?.applied===true,contract=r?.report?.architecture;
  const state=t===196?'ORIGINAL_ARCH_ACTIVE':t===218?'R6_RECESS_ACTIVE':'R7_LAYERED_ARCH_ACTIVE';
  const consistent=t===196?s?.ok!==true&&!active:t===218?s?.ok===true&&!active:s?.ok===true&&r?.ok===true&&active&&contract?.oldTriangles===218&&contract?.newTriangles===326&&contract?.sites?.length===2&&contract.sites.every(q=>q.openingContainsOriginal&&q.recessAttachedEdges===13);
  const result={ok:consistent,status:consistent?state:'HOLD',reason:consistent?null:'mesh count and actual stage report disagree',mesh:m.name,material:m.material.name,vertices:count,triangles:t,attributes:attrs,worldMatrix:Array.from(m.getWorldMatrix().m),enabled:m.isEnabled(),visible:m.isVisible,pickable:m.isPickable,collision:m.checkCollisions,hashes:{p:hex(P),n:hex(N),c:hex(C),i:hex(I)},sites,stage:{r6:{ok:s?.ok??null,skipped:s?.skipped??null,reason:s?.reason??null,details:s?.details??null},r7:{ok:r?.ok??null,applied:active,reason:r?.reason??null,details:r?.details??null,contract:contract??null}},previewAvailable:typeof globalThis.applyLairArtReview==='function'};
  return result;
 }catch(e){return hold(String(e.message||e));}
}
