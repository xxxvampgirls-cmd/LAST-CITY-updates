// QA-only color-buffer switch. Never allocate or replace GPU geometry.
export function createPineColorSwitch(B,mesh,ghost,{before,after,scene}){
 const kind=B.VertexBuffer.ColorKind,buf=mesh?.getVertexBuffer(kind),alias=ghost?.getVertexBuffer(kind),gpu=buf?.getBuffer(),wrapper=buf?.getWrapperBuffer();
 const deny=reason=>({ok:false,reason,switch:null});
 if(!buf?.isUpdatable()||!gpu||!wrapper||!alias||alias.getBuffer()!==gpu||alias.getWrapperBuffer()!==wrapper)return deny('pine fade buffer is not proven shared/updatable');
 if(before?.length!==3763*4||after?.length!==before.length||buf.getData()?.length!==before.length||![...before,...after].every(Number.isFinite))return deny('pine color array drift');
 const same=(a,b)=>a?.length===b.length&&b.every((x,i)=>Object.is(x,a[i]));
 if(!same(buf.getData(),after))return deny('initial candidate colors mismatch');
 let enabled=true;
 function state(){return {enabled,vertices:mesh.getTotalVertices(),indices:mesh.getTotalIndices(),meshes:scene.meshes.length,materials:scene.materials.length,textures:scene.textures.length,sameGPU:buf.getBuffer()===gpu&&alias.getBuffer()===gpu&&mesh.getVertexBuffer(kind)===buf&&ghost.getVertexBuffer(kind)===alias,sourceMatches:same(buf.getData(),enabled?after:before),aliasMatches:same(alias.getData(),enabled?after:before)};}
 return {ok:true,switch(on){if(typeof on!=='boolean')throw Error('boolean switch required');const initial=state();if(!initial.sameGPU)throw Error('pine buffer changed');const rollback=enabled?after:before,v=on?after:before;try{buf.update(v);enabled=on;const s=state();if(!s.sameGPU||!s.sourceMatches||!s.aliasMatches||s.vertices!==initial.vertices||s.indices!==initial.indices||s.meshes!==initial.meshes||s.materials!==initial.materials||s.textures!==initial.textures)throw Error('pine color switch integrity failure');return s;}catch(e){try{buf.update(rollback);enabled=rollback===after;}catch{}throw e;}},state};
}
