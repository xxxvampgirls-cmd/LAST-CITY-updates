module.exports=async function rockMaterial(url){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene;if(modernWorld?.index!==0)throw Error('Sakura only');
 const meshes=s.meshes.filter(m=>/^(classic \/ |canopy fade )(crag|peak|limestone|basalt)$/.test(m.name));if(meshes.length<2)throw Error('rocks missing');
 const t=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 layered slate';t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
 await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('atlas not ready')),12000)}});
 const originals=meshes.map(mesh=>({mesh,material:mesh.material})),clones=new Map();
 for(const {mesh,material} of originals){if(!mesh.isVerticesDataPresent(B.VertexBuffer.UVKind))throw Error('rock UV missing '+mesh.name);
  if(!clones.has(material)){const clone=material.clone('E2 slate '+material.name);clone.diffuseTexture=t;clone.specularColor=B.Color3.Black();clones.set(material,clone)}mesh.material=clones.get(material);}
 await Promise.all(meshes.filter(m=>m.isEnabled()&&m.thinInstanceCount).map(m=>m.material.forceCompilationAsync(m,{useInstances:true})));
 window.engine2RockMaterial={restore(){for(const {mesh,material} of originals)mesh.material=material;for(const clone of clones.values())clone.dispose(false,false);t.dispose()}};
 return {texture:t.getSize(),materialCount:clones.size,meshes:meshes.map(m=>({name:m.name,v:m.getTotalVertices(),i:m.getTotalIndices(),instances:m.thinInstanceCount}))};
};
