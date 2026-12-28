module.exports=async function petalMaterial(url){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,m=s.getMeshByName('classic / sakura'),ghost=s.getMeshByName('canopy fade sakura');
 if(modernWorld?.index!==0||!m||!ghost||m.geometry!==ghost.geometry||!m.isVerticesDataPresent(B.VertexBuffer.UVKind))throw Error('sculpted sakura UV data absent');
 const t=new B.Texture(url,s,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.name='E2 painted blossom atlas';t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
 await new Promise((res,rej)=>{if(t.isReady())res();else{t.onLoadObservable.addOnce(res);setTimeout(()=>t.isReady()?res():rej(Error('atlas not ready')),12000)}});
 const originals=[m,ghost].map(mesh=>({mesh,material:mesh.material}));
 for(const {mesh,material} of originals){const clone=material.clone('E2 painted '+material.name);clone.diffuseTexture=t;mesh.material=clone;}
 await m.material.forceCompilationAsync(m,{useInstances:true});
 window.engine2Petals={restore(){for(const {mesh,material} of originals){let clone=mesh.material;mesh.material=material;clone.dispose(false,false)}t.dispose();}};
 return {texture:t.getSize(),uv:m.getVerticesData(B.VertexBuffer.UVKind).length/2,vertices:m.getTotalVertices(),triangles:m.getTotalIndices()/3,material:m.material.name,ghostMaterial:ghost.material.name,instances:m.thinInstanceCount};
}
