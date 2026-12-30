// Exact ordinary Temple1 source-only. Preserve all selected non-roof panels;
// exclude the four ornamental gilded roof/eave corner groups from emissive duplicate.
// No modification to the ordinary shrine's body geometry or lighting material.
const sourceBlob='184ef8bcf2a68681d7a572e5861d47f786a9f2a1';
function signature(d){
 if(d?.positions?.length!==13673*3||d.indices?.length!==6676*3||d.normals?.length!==d.positions.length||d.colors?.length!==13673*4)return false;
 let sum=0,squares=0;for(let i=0;i<d.positions.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const v=d.positions[i+k];if(!Number.isFinite(v))return false;h=Math.imul(h^Math.round((k===1?v:Math.abs(v))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}
 return sum===278406493&&squares===2697266437;
}
export function prepareShrineRoofGlow(info,isPanel){
 const d=info?.data;if(!signature(d)||typeof isPanel!=='function')return {ok:false,reason:'Temple1 exact source geometry mismatch'};
 const P=d.positions,I=d.indices,roof=new Set(),selected=[];
 const roofCorner=i=>{const x=P[i*3],y=P[i*3+1],z=P[i*3+2];return Math.abs(x)>1.8&&Math.abs(z)>1.4&&y>3&&y<3.5};
 for(let j=0;j<I.length;j+=3){const ids=Array.from(I.slice(j,j+3));if(ids.some(i=>!Number.isInteger(i)||i<0||i>=13673))return {ok:false,reason:'invalid indices'};if(!ids.every(isPanel))continue;selected.push(j);if(ids.every(roofCorner))roof.add(j)}
 if(selected.length!==165||roof.size!==96)return {ok:false,reason:'Temple1 emissive selection mismatch',selected:selected.length,roof:roof.size};
 return {ok:true,exclude:j=>roof.has(j),report:{sourceBlob,oldTriangles:165,removedOrnamentalRoofTriangles:96,retainedNonRoofTriangles:69,bodyTriangles:6676,sourceUnchanged:true,newMaterials:0,newObjects:0,newTextures:0,newDraws:0}};
}
