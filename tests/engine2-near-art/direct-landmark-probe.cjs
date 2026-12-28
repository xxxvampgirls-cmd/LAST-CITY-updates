module.exports=async function directLandmark(){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,src=s.getMeshByName('classic / sakura-landmark');
 if(!src||src.thinInstanceCount!==1)throw Error('native landmark not visible');
 const data=B.VertexData.ExtractFromMesh(src,true,true),matrix=src._thinInstanceDataStorage?.matrixData?.slice(0,16);
 if(!matrix||matrix.length!==16)throw Error('no exact native matrix');
 const m=new B.Mesh('E2 direct single landmark inspection',s);data.applyToMesh(m);m.material=src.material;m.useVertexColors=true;m.isPickable=false;m.receiveShadows=true;
 const mat=B.Matrix.FromArray(matrix);const scale=new B.Vector3(),rot=new B.Quaternion(),pos=new B.Vector3();mat.decompose(scale,rot,pos);m.scaling.copyFrom(scale);m.rotationQuaternion=rot;m.position.copyFrom(pos);m.computeWorldMatrix(true);m.refreshBoundingInfo();src.setEnabled(false);
 const light=s.lights.find(l=>l.getShadowGenerator?.());const sg=light?.getShadowGenerator();sg?.addShadowCaster(m,false);
 window.e2Direct={mesh:m,restore(){sg?.removeShadowCaster(m,false);m.dispose(false,false);src.setEnabled(true)}};
 return {matrix:Array.from(matrix),position:pos.asArray(),scale:scale.asArray(),bounds:[m.getBoundingInfo().boundingBox.minimumWorld.asArray(),m.getBoundingInfo().boundingBox.maximumWorld.asArray()],vertices:m.getTotalVertices(),triangles:m.getTotalIndices()/3,shadow:!!sg};
}
