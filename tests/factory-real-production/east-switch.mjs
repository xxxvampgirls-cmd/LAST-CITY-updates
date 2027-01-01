// QA-only patch writes use exactly the same existing direct-update mechanism
// and float offsets as the cover fireflies, never touching animated suffix.
export function createEastLanternSwitch(B,scene,mesh,ranges,cover,indices){
 const deny=reason=>({ok:false,reason});
 if(!cover||ranges.length!==4||!Number.isInteger(cover.positionOffset)||!Number.isInteger(cover.colorOffset))return deny('existing animated shared batch unavailable');
 const g=mesh.geometry,P=B.VertexBuffer.PositionKind,C=B.VertexBuffer.ColorKind,p=g?.getVertexBuffer(P),c=g?.getVertexBuffer(C),gp=p?.getBuffer(),gc=c?.getBuffer();
 if(!p?.isUpdatable()||!c?.isUpdatable()||!gp||!gc||typeof g.updateVerticesDataDirectly!=='function')return deny('not a proven writable existing batch');
 const rows=ranges.slice().sort((a,b)=>a.po-b.po),bounds=mesh.getBoundingInfo()?.boundingBox;
 if(!bounds)return deny('missing native bounds');
 const lo=[bounds.minimum.x,bounds.minimum.y,bounds.minimum.z],hi=[bounds.maximum.x,bounds.maximum.y,bounds.maximum.z];
 for(let n=0;n<rows.length;n++){
  const q=rows[n];if(q.po<0||q.co<0||q.po%3||q.co%4||q.po/3!==q.co/4||q.po+192>cover.positionOffset||q.co+256>cover.colorOffset||n&&rows[n-1].po+192>q.po||n&&rows[n-1].co+256>q.co)return deny('static range overlap or animated suffix');
  for(const [kind,a] of [['p',q.beforeP],['p',q.afterP],['c',q.beforeC],['c',q.afterC]]){
   if(!(a instanceof Float32Array)||a.length!==(kind==='p'?192:256)||!a.every(Number.isFinite))return deny('invalid range payload');
   if(kind==='p'&&a.some((x,i)=>x<lo[i%3]-.001||x>hi[i%3]+.001))return deny('outside current native bounds');
  }
 }
 let enabled=true;
 function state(){return {enabled,vertices:mesh.getTotalVertices(),indices:mesh.getTotalIndices(),sameBuffers:mesh.geometry===g&&g.getVertexBuffer(P)===p&&g.getVertexBuffer(C)===c&&p.getBuffer()===gp&&c.getBuffer()===gc,meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length,staticRanges:rows.map(q=>({positionOffset:q.po,colorOffset:q.co})),animatedOffset:{position:cover.positionOffset,color:cover.colorOffset},coverUploads:cover.uploads};}
 function apply(on){for(const q of rows){g.updateVerticesDataDirectly(P,on?q.afterP:q.beforeP,q.po,false);g.updateVerticesDataDirectly(C,on?q.afterC:q.beforeC,q.co,false);}}
 return {ok:true,state,switch(on){if(typeof on!=='boolean')throw Error('boolean required');const before=state(),prior=enabled;if(!before.sameBuffers||before.indices!==indices.length)throw Error('native index/buffer drift');try{apply(on);enabled=on;const after=state();if(!after.sameBuffers||['vertices','indices','meshes','materials','textures','coverUploads'].some(k=>after[k]!==before[k]))throw Error('range change leaked resources');return after;}catch(e){try{apply(prior);enabled=prior;}catch{}throw e;}}};
}
