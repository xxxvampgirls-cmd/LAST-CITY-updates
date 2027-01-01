// PR228 House4 original design remains unchanged; preserve all authored
// window/lamp faces, reject gilded roof corners from the existing emission overlay.
const MODEL_BLOB='3899dcb3323df7a702b1573d3e2840a69d8c1e87';
function signature(d){
 if(d?.positions?.length!==13735*3||d.indices?.length!==6700*3||d.normals?.length!==d.positions.length||d.colors?.length!==13735*4)return false;
 let sum=0,squares=0;for(let i=0;i<d.positions.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const v=d.positions[i+k];if(!Number.isFinite(v))return false;h=Math.imul(h^Math.round((k===1?v:Math.abs(v))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}
 return sum===605957680&&squares===366054890;
}
export function prepareVillaRoofGlow(info,isPanel){
 const d=info?.data;if(!signature(d)||typeof isPanel!=='function')return {ok:false,reason:'House4 exact source geometry mismatch'};
 const P=d.positions,I=d.indices,roof=new Set(),selected=[],retained=[];
 const roofCorner=i=>Math.abs(P[i*3])>1.8&&Math.abs(P[i*3+2])>1.4&&P[i*3+1]>3&&P[i*3+1]<3.5;
 for(let j=0;j<I.length;j+=3){const ids=Array.from(I.slice(j,j+3));if(ids.some(i=>!Number.isInteger(i)||i<0||i>=13735))return {ok:false,reason:'invalid indices'};if(!ids.every(isPanel))continue;selected.push(j);if(ids.every(roofCorner))roof.add(j);else retained.push(j)}
 if(selected.length!==105||roof.size!==96||retained.length!==9||retained.some(j=>Array.from(I.slice(j,j+3)).some(i=>P[i*3+1]<2||P[i*3+1]>2.5)))return {ok:false,reason:'House4 panel selection mismatch',selected:selected.length,roof:roof.size,retained:retained.length};
 return {ok:true,exclude:j=>roof.has(j),roofOrdinals:selected.map((j,i)=>roof.has(j)?i:null).filter(i=>i!==null),report:{sourceBlob:MODEL_BLOB,originalTriangles:105,excludedOrnamentalRoofTriangles:96,retainedLampTriangles:9,bodyTriangles:6700,sourceUnchanged:true,newMaterials:0,newObjects:0,newTextures:0,newDraws:0}};
}
export function bindVillaRoofGlow(mesh,guard,body,items){
 if(!guard?.ok||mesh?.getTotalIndices()!==315||body?.getTotalIndices()!==20100)return null;
 const raw=mesh.getIndices(),A=Array.from(raw),exclude=new Set(guard.roofOrdinals),B=A.filter((_,i)=>!exclude.has(Math.floor(i/3)));
 if(B.length!==27)return null;
 const material=mesh.material,geometry=mesh.geometry,bodyGeometry=body.geometry,bodyMaterial=body.material;let active=false;
 return {set(enabled){
  if(mesh.isDisposed?.()||body.isDisposed?.()||mesh.geometry!==geometry||mesh.material!==material||body.geometry!==bodyGeometry||body.material!==bodyMaterial)return false;
  mesh.setIndices(enabled?B:A,null,false);
  active=!!enabled;return mesh.getTotalIndices()===(active?27:315);
 },report(){return {...guard.report,active,overlayTriangles:mesh.getTotalIndices()/3,bodyTriangles:body.getTotalIndices()/3,materialSame:mesh.material===material,geometrySame:mesh.geometry===geometry,bodyGeometrySame:body.geometry===bodyGeometry,bodyMaterialSame:body.material===bodyMaterial,sites:items.map(a=>({x:a.x,z:a.y,matrix:Array.from(a.matrix||[])}))}}};
}
