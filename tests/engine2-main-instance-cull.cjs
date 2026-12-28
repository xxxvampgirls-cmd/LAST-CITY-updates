// Test only: same index/material and original shadow caster matrices. A main
// camera-only clone compacts already-selected non-visible instances.
module.exports=function installMainCull(clipSource){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,clip=Function('return ('+clipSource+')')();
 const entries=new Map(),stats={calls:0,source:0,kept:0,removedTriangles:0,batches:[],cpuMs:0};
 const wanted=/^classic \/ (sakura|maple|pine|bamboo|cedar|vermilion|flower|grass)$/;let active=false;
 function localBounds(mesh){const p=mesh.getVerticesData(B.VertexBuffer.PositionKind);if(!p?.length)return null;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k=0;k<p.length;k+=3)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[k+a]);hi[a]=Math.max(hi[a],p[k+a])}return {cx:(lo[0]+hi[0])/2,cy:(lo[1]+hi[1])/2,cz:(lo[2]+hi[2])/2,ex:(hi[0]-lo[0])/2,ey:(hi[1]-lo[1])/2,ez:(hi[2]-lo[2])/2}}
 function create(m,data){const proxy=new B.Mesh('E2 visible / '+m.name,s);m.geometry.applyToMesh(proxy);proxy.material=m.material;proxy.layerMask=m.layerMask;proxy.isPickable=false;proxy.receiveShadows=m.receiveShadows;proxy.useVertexColors=m.useVertexColors;proxy.hasVertexAlpha=m.hasVertexAlpha;proxy.renderingGroupId=m.renderingGroupId;proxy.alphaIndex=m.alphaIndex;proxy.alwaysSelectAsActiveMesh=true;proxy.freezeWorldMatrix();const buf=new Float32Array(data.length);proxy.thinInstanceSetBuffer('matrix',buf,16,false);proxy.thinInstanceCount=0;proxy.setEnabled(false);const q={proxy,buf,bounds:localBounds(m),mask:m.layerMask};entries.set(m,q);return q}
 const sources=s.meshes.filter(m=>wanted.test(m.name));
 function restore(){for(const [m,q] of entries){m.layerMask=q.mask;q.proxy.thinInstanceCount=0;q.proxy.setEnabled(false)}}
 const obs=s.onBeforeRenderObservable.add(()=>{
  if(!active||s.activeCamera?.mode!==B.Camera.PERSPECTIVE_CAMERA){restore();return}
  const start=performance.now(),cam=s.activeCamera,planes=B.Frustum.GetPlanes(cam.getViewMatrix().multiply(cam.getProjectionMatrix())).map(p=>[p.normal.x,p.normal.y,p.normal.z,p.d]);
  stats.calls++;stats.source=0;stats.kept=0;stats.removedTriangles=0;stats.batches=[];
  for(const m of sources){const n=m.thinInstanceCount||0,data=m._thinInstanceDataStorage?.matrixData;let q=entries.get(m);
    if(!m.isEnabled()||!n||!data||data.length<n*16||!m.getWorldMatrix().isIdentity()){if(q){m.layerMask=q.mask;q.proxy.setEnabled(false)}continue}
    q=q||create(m,data);if(!q.bounds)continue;
    if(q.buf.length<data.length){q.buf=new Float32Array(data.length);q.proxy.thinInstanceSetBuffer('matrix',q.buf,16,false)}
    let kept=0;for(let j=0;j<n;j++){const k=j*16;if(clip(planes,q.bounds,data,9,k))continue;for(let z=0;z<16;z++)q.buf[kept*16+z]=data[k+z];kept++}
    stats.source+=n;stats.kept+=kept;stats.removedTriangles+=(n-kept)*m.getTotalIndices()/3;stats.batches.push({name:m.name,n,kept,tris:m.getTotalIndices()/3});
    if(kept===n){m.layerMask=q.mask;q.proxy.setEnabled(false);continue}
    m.layerMask=0;q.proxy.thinInstanceCount=kept;q.proxy.setEnabled(kept>0);if(kept)q.proxy.thinInstanceBufferUpdated('matrix');
  }
  stats.cpuMs=performance.now()-start;
 });
 window.mainInstanceCull={enable(){active=true},disable(){active=false;restore()},stats(){return {...stats,batches:stats.batches.slice()}},dispose(){active=false;restore();s.onBeforeRenderObservable.remove(obs);for(const q of entries.values())q.proxy.dispose();entries.clear()}};
 return {sources:sources.length,names:sources.map(m=>m.name)};
}
