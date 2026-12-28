module.exports=async function greenMaterial(url){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(modernWorld?.index!==0)throw Error('Sakura only');
 const meshes=s.meshes.filter(m=>/^(classic \/ |canopy fade )(pine|bamboo|bush|cedar|vermilion|grass|flower)$/.test(m.name));
 if(meshes.length<7)throw Error('native greenery meshes absent');
 const t=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 shared green sprig atlas';t.hasAlpha=true;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
 await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('green atlas not ready')),12000)}});
 const originals=meshes.map(mesh=>({mesh,mat:mesh.material}));const clones=new Map();
 for(const {mesh,mat} of originals){
  let c=clones.get(mat);if(!c){c=mat.clone('E2 vegetation '+mat.name);c.diffuseTexture=t;c.useAlphaFromDiffuseTexture=true;c.alphaCutOff=.44;c.backFaceCulling=false;c.transparencyMode=mesh.name.startsWith('canopy fade')?B.Material.MATERIAL_ALPHATESTANDBLEND:B.Material.MATERIAL_ALPHATEST;clones.set(mat,c);}
  if(!mesh.isVerticesDataPresent(B.VertexBuffer.UVKind))throw Error('green UV missing '+mesh.name);mesh.material=c;
 }
 await Promise.all(meshes.filter(m=>m.isEnabled()&&m.thinInstanceCount).map(m=>m.material.forceCompilationAsync(m,{useInstances:true})));
 window.engine2GreenMaterial={restore(){for(const {mesh,mat} of originals)mesh.material=mat;for(const m of clones.values())m.dispose(false,false);t.dispose()}};
 return {size:t.getSize(),meshes:meshes.map(m=>({name:m.name,alphaTest:m.material.needAlphaTesting(),alphaBlend:m.material.needAlphaBlending(),thin:m.thinInstanceCount,triangles:m.getTotalIndices()/3}))};
};
