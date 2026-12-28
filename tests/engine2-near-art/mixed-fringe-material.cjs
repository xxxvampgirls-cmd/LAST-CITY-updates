module.exports=async function fringeMaterial(url){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;
 if(modernWorld?.index!==0)throw Error('Sakura only');
 const meshes=s.meshes.filter(m=>/^(classic \/ |canopy fade )(sakura|maple)(-rich)?$/.test(m.name));if(meshes.length!==8)throw Error('eight native crown meshes expected');
 const t=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 botanical alpha atlas';t.hasAlpha=true;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
 await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('alpha atlas not ready')),12000)}});
 const originals=meshes.map(mesh=>({mesh,material:mesh.material})),clones=[];
 for(const {mesh,material} of originals){if(!mesh.isVerticesDataPresent(B.VertexBuffer.UVKind))throw Error('leaf UV missing '+mesh.name);
  const clone=material.clone('E2 botanical '+mesh.name);clone.diffuseTexture=t;clone.useAlphaFromDiffuseTexture=true;clone.alphaCutOff=.44;clone.backFaceCulling=false;clone.transparencyMode=mesh.name.startsWith('canopy fade')?B.Material.MATERIAL_ALPHATESTANDBLEND:B.Material.MATERIAL_ALPHATEST;
  clones.push(clone);mesh.material=clone;
 }
 await Promise.all(meshes.filter(m=>m.isEnabled()&&m.thinInstanceCount).map(m=>m.material.forceCompilationAsync(m,{useInstances:true})));
 window.engine2Fringe={restore(){for(const {mesh,material} of originals)mesh.material=material;for(const m of clones)m.dispose(false,false);t.dispose()}};
 return {texture:t.getSize(),meshes:meshes.map(m=>({name:m.name,alphaTest:m.material.needAlphaTesting(),alphaBlend:m.material.needAlphaBlending(),instances:m.thinInstanceCount,vertices:m.getTotalVertices(),triangles:m.getTotalIndices()/3}))}
};
