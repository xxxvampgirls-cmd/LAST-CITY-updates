// Babylon 9.39: thin-instance matrix attributes are installed on Geometry,
// not independently on Mesh. Keep independent Geometry descriptors/indices
// and share vertex GPU buffers by owned references; no duplicate static VBOs.
export function createSeparatedThinGeometry(B,source,dependent){
 const sg=source.geometry,scene=source.getScene(),engine=scene.getEngine();
 if(B.Engine.Version!=='9.39.0'||!sg||dependent.getScene()!==scene||dependent===source)return null;
 let g;try{
  const attributes=sg.getVerticesDataKinds().map(kind=>[kind,sg.getVertexBuffer(kind)]).filter(([,v])=>v&&!v.getIsInstanced());
  if(!attributes.some(([k])=>k===B.VertexBuffer.PositionKind)||!sg.getIndices()?.length)return null;
  g=new B.Geometry(B.Geometry.RandomId(),scene);
  for(const [kind,v] of attributes){const wrapper=v.getWrapperBuffer();if(!wrapper||!v.getBuffer())throw Error('unready static buffer');
   const beforeRefs=v.getBuffer().references;if(!Number.isInteger(beforeRefs)||beforeRefs<1||typeof wrapper._increaseReferences!=='function')throw Error('unverified VBO ownership API');const alias=new B.VertexBuffer(engine,wrapper,kind,{stride:v.byteStride,offset:v.byteOffset,size:v.getSize(),type:v.type,normalized:v.normalized,useBytes:true,takeBufferOwnership:true});
   g.setVerticesBuffer(alias,sg.getTotalVertices());
   // 9.39 Buffer first ownership marker may not increment existing GPU refs.
   if(alias.getBuffer()?.references===beforeRefs)wrapper._increaseReferences?.();
   if(alias.getBuffer()?.references!==beforeRefs+1){if(alias.getBuffer()?.references===beforeRefs)alias._ownsBuffer=false;throw Error('unverified shared VBO lifetime');}
   if(alias.getBuffer()!==v.getBuffer())throw Error('static VBO alias failed');
  }
  const indices=sg.getIndices();g.setIndices(indices.slice(),sg.getTotalVertices());g.applyToMesh(dependent);
  return {source:sg,geometry:g,attributes,sourceIndex:sg.getIndexBuffer(),indices,indexCount:indices.length};
 }catch(e){if(g&&!g.isDisposed())g.dispose();return null;}
}
// Called only where existing LOD selection already runs. Refuse source vertex
// replacement (owner can fall back to original caster rather than stale proxy).
export function syncSeparatedThinGeometry(link,source,dependent){
 if(!link||source.geometry!==link.source||dependent.geometry!==link.geometry)return false;
 const sg=link.source;for(const [kind,v] of link.attributes)if(sg.getVertexBuffer(kind)!==v||v.getBuffer()!==link.geometry.getVertexBuffer(kind)?.getBuffer())return false;
 const ix=sg.getIndices(),ib=sg.getIndexBuffer();if(!ix?.length)return false;
 if(ib!==link.sourceIndex||ix!==link.indices||ix.length!==link.indexCount){dependent.setIndices(ix.slice(),null,false);link.sourceIndex=ib;link.indices=ix;link.indexCount=ix.length;}
 return true;
}
