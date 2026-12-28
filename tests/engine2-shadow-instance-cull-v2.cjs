// Private diagnostic: keep main foliage draw and original index LOD intact.
// Only explicit shadow casters outside the orthographic light clip are dropped.
module.exports=function installShadowInstanceCull(clipSource){
 const B=BABYLON,s=B.EngineStore.LastCreatedScene,clip=Function('return ('+clipSource+')')();
 const g=s.lights.map(l=>l.getShadowGenerator?.()).find(g=>g?.getShadowMap?.()),target=g?.getShadowMap();
 if(!target||!target.renderList)throw Error('actual shadow render target unavailable');
 const old=target.getCustomRenderList,entries=new Map(),out=[],stats={calls:0,proxies:0,skips:0,source:0,kept:0,removedTriangles:0,batches:[],cpuMs:0};
 const wanted=/^classic \/ (sakura|maple|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|lantern)$/;
 let active=false;
 function localBounds(mesh){const p=mesh.getVerticesData(B.VertexBuffer.PositionKind);if(!p?.length)return null;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let k=0;k<p.length;k+=3)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],p[k+a]);hi[a]=Math.max(hi[a],p[k+a])}return {cx:(lo[0]+hi[0])/2,cy:(lo[1]+hi[1])/2,cz:(lo[2]+hi[2])/2,ex:(hi[0]-lo[0])/2,ey:(hi[1]-lo[1])/2,ez:(hi[2]-lo[2])/2}}
 function create(mesh,data){let proxy=new B.Mesh('E2 shadow-only / '+mesh.name,s);mesh.geometry.applyToMesh(proxy);proxy.material=mesh.material;proxy.layerMask=0;proxy.isPickable=false;proxy.receiveShadows=false;proxy.alwaysSelectAsActiveMesh=true;proxy.freezeWorldMatrix();
  const buf=new Float32Array(data.length);proxy.thinInstanceSetBuffer('matrix',buf,16,false);proxy.thinInstanceCount=0;
  const q={proxy,buf,bounds:localBounds(mesh)};entries.set(mesh,q);return q;
 }
 const warm=[];for(const m of target.renderList){const data=m?._thinInstanceDataStorage?.matrixData;if(wanted.test(m?.name||'')&&data?.length&&m.geometry&&m.getWorldMatrix().isIdentity()){create(m,data);warm.push(m.name)}}
 target.getCustomRenderList=function(face,list,count){
  const original=old?.call(this,face,list,count)??null;
  if(!active||s.activeCamera?.mode!==B.Camera.PERSPECTIVE_CAMERA)return original;
  const base=original||list,limit=base===list?count:base.length,start=performance.now();
  const light=g.getTransformMatrix().m;
  if(light[3]||light[7]||light[11]||light[15]!==1)return base;
  out.length=0;stats.calls++;stats.source=0;stats.kept=0;stats.removedTriangles=0;stats.batches=[];
  for(let i=0;i<limit;i++){
   const m=base[i],n=m?.thinInstanceCount||0,data=m?._thinInstanceDataStorage?.matrixData;
   if(!m||!wanted.test(m.name)||!n||!data||data.length<n*16||!m.getWorldMatrix().isIdentity()){out.push(m);continue}
   let q=entries.get(m)||create(m,data);
   if(!q.bounds){out.push(m);continue}
   if(q.buf.length<data.length){q.buf=new Float32Array(data.length);q.proxy.thinInstanceSetBuffer('matrix',q.buf,16,false);}
   let kept=0;
   for(let j=0;j<n;j++){const k=j*16;if(clip(light,q.bounds,data,30,k))continue;
     for(let a=0;a<16;a++)q.buf[kept*16+a]=data[k+a];kept++;
   }
   stats.source+=n;stats.kept+=kept;stats.removedTriangles+=(n-kept)*m.getTotalIndices()/3;stats.batches.push({name:m.name,n,kept,tris:m.getTotalIndices()/3});
   q.proxy.thinInstanceCount=kept;
   if(kept===n){out.push(m);continue}
   if(kept){q.proxy.thinInstanceBufferUpdated('matrix');out.push(q.proxy)}
  }
  stats.proxies=entries.size;stats.cpuMs=performance.now()-start;return out;
 };
 window.shadowInstanceCull={enable(){active=true;target.resetRefreshCounter?.()},disable(){active=false;for(const q of entries.values())q.proxy.thinInstanceCount=0;target.resetRefreshCounter?.()},stats(){return {...stats,batches:stats.batches.slice()}},dispose(){active=false;target.getCustomRenderList=old;for(const q of entries.values())q.proxy.dispose();entries.clear();target.resetRefreshCounter?.()}};
 return {name:target.name,renderList:target.renderList.length,generator:g.constructor.name,size:target.getSize(),cameraMask:s.activeCamera.layerMask,shadowMode:s.shadowsEnabled,warm};
}
