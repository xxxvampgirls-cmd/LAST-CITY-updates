// Reuse prior R6 stepped support algorithm and authenticated current game
// collapsed-hall donor, never recreate a freestanding prop or move a site.
import {createRuinContactR6,ruinContactSite,supportPiers} from './mirror-support-piers.mjs';
const reject=(reason)=>({ok:false,reason});
const sig=p=>{let sum=0,squares=0;for(let i=0;i<p.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const q=p[i+k];if(!Number.isFinite(q))return null;h=Math.imul(h^Math.round((k===1?q:Math.abs(q))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}return [sum,squares]};
export const donorSignature=sig;
export function buildLegacyRuin({terrain,site,source,donor,matrix,uvHelper}){
 const S=ruinContactSite(site);if(!S)return reject('scope');
 // R6 exact original runtime source signature, transform and terrain check.
 const old=createRuinContactR6(terrain,site,source,matrix,uvHelper);if(!old.ok)return reject('source R6 guard: '+old.reason);
 if(!donor||donor.positions?.length!==3207*3||donor.indices?.length!==4707||donor.normals?.length!==3207*3||donor.colors?.length!==3207*4||donor.uvs?.length!==3207*2||String(sig(donor.positions))!=='2821925059,1080142001')return reject('donor asset signature');
 const P=donor.positions,I=donor.indices;
 const top=[],floorWitness=[],floor=.42,eps=2e-5;
 for(let j=0;j<I.length;j+=3){
  const ids=Array.from(I.slice(j,j+3));if(ids.some(i=>!Number.isInteger(i)||i<0||i>=3207))return reject('donor index');
  const ys=ids.map(i=>P[i*3+1]);
  // Old donor foundation (indices first108 triangles), entire module floor
  // under .42; R6 coping is its sole substrate. Keep all authored upper
  // components untouched, including authentic collapsed roof and wall fragments.
  if(j<108*3){if(Math.max(...ys)>floor+eps)return reject('donor plinth changed');if(ys.every(y=>Math.abs(y-floor)<eps))floorWitness.push(...ids);continue}
  if(Math.min(...ys)<floor-eps)return reject('donor upper below original floor');
  if(ids.some(i=>Math.abs(P[i*3])>S.halfX+eps||Math.abs(P[i*3+2])>S.halfZ+eps||P[i*3+1]>2.4454))return reject('donor exceeds original bounds');
  top.push(...ids);
 }
 const proxy={positions:P,indices:Uint32Array.from([...Array(36).fill(0),...floorWitness,...top])};
 const base=supportPiers(terrain,matrix,S,proxy,uvHelper,{fitDonor:true});if(!base.ok)return reject('donor footing '+base.reason);
 const fd=base.data,p=[],n=[],c=[],u=[],indices=[],map=new Map();
 for(const i of top){if(!map.has(i)){map.set(i,p.length/3);p.push(...P.slice(i*3,i*3+3));n.push(...donor.normals.slice(i*3,i*3+3));c.push(...donor.colors.slice(i*4,i*4+4));u.push(...donor.uvs.slice(i*2,i*2+2))}indices.push(map.get(i))}
 const off=p.length/3;p.push(...fd.positions);n.push(...fd.normals);c.push(...fd.colors);u.push(...fd.uvs);indices.push(...Array.from(fd.indices,i=>i+off));
 if(indices.length/3>old.report.triangles||[...p,...n,...c,...u].some(x=>!Number.isFinite(x))||u.some(x=>x<0||x>1))return reject('combined budget/attributes');
 return {ok:true,matrix:Array.from(matrix),data:{positions:Float32Array.from(p),normals:Float32Array.from(n),colors:Float32Array.from(c),uvs:Float32Array.from(u),indices:Uint32Array.from(indices)},report:{site:S.id,originalTriangles:1572,oldR6Triangles:old.report.triangles,donorUpperTriangles:top.length/3,foundationTriangles:fd.indices.length/3,totalTriangles:indices.length/3,donorFoundationRemoved:108,foundation:base.report,oldContact:old.report.maxBottomGap,datumShift:0,material:'existing Smart Ruin neutral fortress trim',newMaterials:0,newTextures:0,newObjects:0}};
}

// Private native evidence only; call after a legal close rendered frame.
export function captureLegacyRuin({B,scene,batches,createTerrain,siteId}){
 const group=(batches||[]).filter(b=>b.legacyRuinContact?.report?.site===siteId);
 if(group.length!==1)return reject('active candidate absent or ambiguous');
 const b=group[0],q=b.legacyRuinContact,m=b.mesh,a=b.items[0],i=b.shown?.indexOf(a),storage=m._thinInstanceDataStorage?.matrixData;
 if(i!==0||m.thinInstanceCount!==1||!m.isEnabled()||!(storage instanceof Float32Array))return reject('candidate not currently visible in opaque batch');
 const matrix=Array.from(storage.subarray(0,16));
 if(matrix.some((v,i)=>v!==Math.fround(q.matrix[i])))return reject('active native matrix mismatch');
 if(Array.from(m.getWorldMatrix().m).some((v,i)=>Math.abs(v-(i%5===0?1:0))>1e-6))return reject('native parent transform mismatch');
 const vertexKinds={positions:B.VertexBuffer.PositionKind,normals:B.VertexBuffer.NormalKind,colors:B.VertexBuffer.ColorKind,uvs:B.VertexBuffer.UVKind};
 for(const [k,expected] of Object.entries(q.data)){const actual=k==='indices'?m.getIndices():m.getVerticesData(vertexKinds[k]);if(actual?.length!==expected.length||Array.from(actual).some((v,i)=>Math.abs(v-expected[i])>1e-6||!Number.isFinite(v)))return reject('native candidate geometry drift '+k);}
 const native=createTerrain(B,scene,{x:a.x,z:a.y,radius:130}),witnesses=q.report.foundation.support['masonry-bottom'].witnesses;
 if(!native.terrainMeshes?.length||!witnesses?.length)return reject('native actual terrain missing');
 let maxGap=-Infinity;
 for(const p of witnesses){const h=native.height(p.x,p.z);if(!Number.isFinite(h))return reject('native support sample missing');maxGap=Math.max(maxGap,p.surfaceY-h);}
 return {ok:maxGap<-.30,reason:maxGap<-.30?null:'live pier contact changed',siteId,matrix,sourceMatrix:q.matrix,triangles:q.data.indices.length/3,vertices:q.data.positions.length/3,foundationPiers:q.report.foundation.piers.length,activeThinInstances:m.thinInstanceCount,maxGap,sampleCount:witnesses.length,terrainMeshes:native.terrainMeshes,frameId:scene.getFrameId?.()};
}
