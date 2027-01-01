// Apply after the preexisting localContact native height/inventory gate. The
// ridge geometry must not be visible to that source verification beforehand.
import {mergeHorizonCaps,CAP_SITES} from './cap-integration.mjs';
export function applyHorizonAfterContact(B,scene,batches,layout,source,{localContactRequested=false,localContactOK=false}={}){
 let guard=null;const hold=reason=>({ok:false,applied:false,reason,...(guard?{guard}:{})});
 if(localContactRequested&&!localContactOK)return hold('existing localContact guard not accepted');
 if(!source?.raw)return hold(source?.reason||'missing exact basalt pack');
 const ridges=scene.meshes.filter(m=>m.name==='cedar ridges'),bs=batches.filter(b=>b.key==='basalt'&&b.mesh.name==='classic / basalt');
 if(ridges.length!==1||bs.length!==1)return hold('exclusive ridge/basalt batch not found');
 const ridge=ridges[0],b=bs[0],mb=b.mesh,material=ridge.material,geometry=ridge.geometry;
 let old,plan,previousItems,previousMatrices,previousCount,newItems,newMatrices;
 try{
  // Exact populate creates a disabled canopy-fade companion for base crag
  // including basalt variants. It has no active geometry at setup; keep it
  // intact and let normal update fill only the retained items.
  const ghost=b.ghost,ghostEnabled=ghost?.isEnabled?.(),fadeBuffer=b.faded;
  guard={ridgeMaterial:material?.name??null,ridgeThinCount:ridge.thinInstanceCount??0,ridgeGeometryOwners:ridge.geometry?.meshes?.length??null,ghostName:ghost?.name??null,ghostEnabled:ghostEnabled??null,ghostThinCount:ghost?.thinInstanceCount??null,fadeLength:fadeBuffer?.length??null,fadeNonzero:fadeBuffer?Array.from(fadeBuffer).filter(v=>v!==0).length:null,hasGhostLink:!!b.ghostLink,hasLight:!!b.light,hasFar:!!b.far,shownCount:b.shown?.length??null,itemsCount:b.items?.length??null,meshThinCount:mb.thinInstanceCount??null,matrixLength:b.matrices?.length??null};
  if(!material||ridge.thinInstanceCount||ridge.geometry?.meshes?.length!==1||!ghost||ghost.name!=='canopy fade basalt'||ghostEnabled!==false||!(fadeBuffer instanceof Float32Array)||fadeBuffer.length!==16*b.items.length||guard.fadeNonzero!==0||b.light||b.far||b.shown.length||mb.thinInstanceCount!==b.items.length||b.matrices.length!==16*b.items.length)throw Error('unexpected native batch state');
  const streams=ridge.getVerticesDataKinds().slice().sort().join(',');if(streams!=='color,normal,position')throw Error('unexpected ridge vertex streams');
  old={positions:Array.from(ridge.getVerticesData(B.VertexBuffer.PositionKind)),colors:Array.from(ridge.getVerticesData(B.VertexBuffer.ColorKind)),normals:Array.from(ridge.getVerticesData(B.VertexBuffer.NormalKind)),indices:Array.from(ridge.getIndices())};
  // populate adds only these four render metadata fields to shared authored
  // rows. Strip precisely them for the immutable row signature; actual rendered
  // matrices and original datum are verified below before any write.
  const sites=new Set(CAP_SITES.map(q=>q.join(':'))),authored=layout.map(a=>{
    if(a.asset!=='crag'||!sites.has(a.x+':'+a.y))return a;
    const {renderHeight,renderRadius,renderGround,matrix,...original}=a;return original;
  });
  plan=mergeHorizonCaps(old,authored,source.raw,{enabled:true});if(!plan.ok||!plan.applied)return hold(plan.reason||'native ridge source rejected');
  const targets=new Map(plan.report.map(q=>[q.site.join(':'),q.matrix]));
  previousItems=b.items.slice();previousMatrices=b.matrices.slice();previousCount=mb.thinInstanceCount;
  const removed=previousItems.filter(a=>targets.has(a.x+':'+a.y));if(removed.length!==3)throw Error('three actual basalt owners required');
  for(const a of removed){const m=targets.get(a.x+':'+a.y);if(a.asset!=='crag'||a.base!==-4||a.renderGround!==-4||a.matrix.length!==16||m.some((v,i)=>v!==Math.fround(a.matrix[i])))throw Error('actual rendered matrix mismatch');}
  newItems=previousItems.filter(a=>!targets.has(a.x+':'+a.y));newMatrices=new Float32Array(previousMatrices.length);
  newItems.forEach((a,i)=>newMatrices.set(a.matrix,i*16));
 }catch(e){return hold(String(e.message||e));}
 const exact=(actual,expected,integer=false)=>actual?.length===expected.length&&Array.from(actual).every((v,i)=>integer?v===expected[i]:Math.fround(v)===Math.fround(expected[i]));
 const verifyRidge=g=>exact(ridge.getVerticesData(B.VertexBuffer.PositionKind),g.positions)&&exact(ridge.getVerticesData(B.VertexBuffer.ColorKind),g.colors)&&exact(ridge.getVerticesData(B.VertexBuffer.NormalKind),g.normals)&&exact(ridge.getIndices(),g.indices,true);
 const writeRidge=({positions,colors,normals,indices})=>{const d=new B.VertexData();Object.assign(d,{positions,colors,normals,indices});d.applyToMesh(ridge);ridge.refreshBoundingInfo(true);};
 let ridgeTouched=false,batchTouched=false;
 try{
  const replacement={...plan,normals:old.normals.concat(plan.capNormals)};ridgeTouched=true;writeRidge(replacement);
  if(ridge.material!==material||ridge.getTotalIndices()!==old.indices.length+936||!verifyRidge(replacement))throw Error('ridge apply identity/count failed');
  batchTouched=true;b.items.splice(0,b.items.length,...newItems);b.matrices.set(newMatrices);mb.thinInstanceCount=newItems.length;mb.thinInstanceBufferUpdated('matrix');mb.thinInstanceRefreshBoundingInfo(true);
  if(mb.thinInstanceCount!==previousCount-3)throw Error('native cap suppression failed');
  return {ok:true,applied:true,report:plan.report,addedRidgeTriangles:plan.addedRidgeTriangles,addedRidgeVertices:plan.addedRidgeVertices,removedVisibleBasaltTriangles:plan.removedVisibleBasaltTriangles,beforeCount:previousCount,afterCount:newItems.length,guard};
 }catch(e){
  const errors=[];
  if(batchTouched)try{b.items.splice(0,b.items.length,...previousItems);b.matrices.set(previousMatrices);mb.thinInstanceCount=previousCount;mb.thinInstanceBufferUpdated('matrix');mb.thinInstanceRefreshBoundingInfo(true);}catch(x){errors.push(String(x.message||x));}
  if(ridgeTouched)try{writeRidge(old);ridge.material=material;if(ridge.getTotalIndices()!==old.indices.length||!verifyRidge(old))throw Error('ridge restoration mismatch');}catch(x){errors.push(String(x.message||x));}
  if(errors.length)throw Error('horizon cap rollback failed: '+errors.join('; '));
  return hold(String(e.message||e));
 }
}
