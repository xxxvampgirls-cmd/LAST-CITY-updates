// Read-only QA for Codex PR222 world-baked review GLB; gameplay uses modular 044 adapter only.
// No loader/material allocation in this module. Browser-safe typed arrays, no imports.
const finite=x=>Number.isFinite(x),eps=1e-7;
const fail=s=>{throw Error('Architecture QA: '+s)};
const arr=x=>Array.isArray(x)||ArrayBuffer.isView(x);
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const asBytes=x=>x instanceof Uint8Array?x:new Uint8Array(x);
export function bytesEqual(a,b){if(!a||!b)return false;a=asBytes(a);b=asBytes(b);return same(a,b)}
export function fingerprint(a){let h=2166136261;for(const x of asBytes(a))h=Math.imul(h^x,16777619);return (h>>>0).toString(16).padStart(8,'0')}
function pngSize(png){if(png.length<24||!same(png.subarray(0,8),[137,80,78,71,13,10,26,10]))fail('embedded PNG');const v=new DataView(png.buffer,png.byteOffset,png.byteLength);if(v.getUint32(12)!==0x49484452)fail('PNG IHDR');return [v.getUint32(16),v.getUint32(20)]}
export function decodeReviewArchitectureGLB(input){
 const bytes=asBytes(input),dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(bytes.length<28||dv.getUint32(0,true)!==0x46546c67||dv.getUint32(4,true)!==2||dv.getUint32(8,true)!==bytes.length)fail('GLB header');
 const jsonLen=dv.getUint32(12,true);if(jsonLen%4||20+jsonLen+8>bytes.length||dv.getUint32(16,true)!==0x4e4f534a)fail('JSON chunk');
 let j;try{j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+jsonLen)))}catch{fail('JSON decode')}
 const binStart=20+jsonLen,binLen=dv.getUint32(binStart,true);if(dv.getUint32(binStart+4,true)!==0x004e4942||binStart+8+binLen!==bytes.length||j.buffers?.length!==1||j.buffers[0].byteLength>binLen||j.buffers[0].uri)fail('BIN chunk');
 const nodes=j.nodes||[],meshes=j.meshes||[],materials=j.materials||[],textures=j.textures||[],images=j.images||[],views=j.bufferViews||[],access=j.accessors||[];
 if(nodes.length!==1||meshes.length!==1||materials.length!==1||textures.length!==1||images.length!==1||meshes[0].primitives?.length!==1||nodes[0].mesh!==0||nodes[0].matrix||nodes[0].translation||nodes[0].rotation||nodes[0].scale||j.skins?.length||j.animations?.length)fail('review schema: one baked primitive, no node transform');
 const p=meshes[0].primitives[0],mat=materials[0].pbrMetallicRoughness;if(p.material!==0||(p.mode??4)!==4||!mat||mat.baseColorTexture?.index!==0||textures[0].source!==0||images[0].mimeType!=='image/png'||images[0].uri)fail('one embedded atlas');
 const bin=bytes.subarray(binStart+8);
 function view(i){const v=views[i];if(!v||v.buffer!==0||!Number.isInteger(v.byteLength)||v.byteLength<0||!Number.isInteger(v.byteOffset??0)||(v.byteOffset??0)+v.byteLength>bin.length||v.byteStride)fail('buffer view');return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)}
 function read(i,type,ct,n){const a=access[i];if(!a||a.type!==type||a.componentType!==ct||a.sparse||a.normalized||!Number.isInteger(a.count)||a.count<1)fail('accessor '+type);const raw=view(a.bufferView),sz=ct===5126?4:2,off=a.byteOffset??0;if(!Number.isInteger(off)||off<0||off+a.count*n*sz>raw.byteLength)fail('accessor range');const d=new DataView(raw.buffer,raw.byteOffset+off,a.count*n*sz),v=ct===5126?new Float32Array(a.count*n):new Uint16Array(a.count*n);for(let k=0;k<v.length;k++)v[k]=ct===5126?d.getFloat32(k*4,true):d.getUint16(k*2,true);return v}
 const A=p.attributes,positions=read(A.POSITION,'VEC3',5126,3),normals=read(A.NORMAL,'VEC3',5126,3),uvs=read(A.TEXCOORD_0,'VEC2',5126,2),colors=read(A.COLOR_0,'VEC4',5126,4),indices=read(p.indices,'SCALAR',5123,1);
 const atlas=view(images[0].bufferView),size=pngSize(atlas),accepted=nodes[0].extras?.accepted?.[0];
 if(!accepted||accepted.hero!==48||!['house','temple','ruin'].includes(accepted.kind)||!finite(accepted.x+accepted.z+accepted.yaw+accepted.radius+accepted.floor+accepted.wall+accepted.bay+accepted.bays+accepted.rows))fail('accepted metadata');
 if(size[0]!==512||size[1]!==512)fail('atlas size');
 return {positions,normals,uvs,colors,indices,atlas,atlasSize:size,atlasFingerprint:fingerprint(atlas),accepted,material:{metallic:mat.metallicFactor??1,roughness:mat.roughnessFactor??1},worldBaked:true};
}
const mul=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function bounds(p,m=I){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i+=3){const q=mul(m,p[i],p[i+1],p[i+2]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}}return {lo,hi,span:hi.map((v,i)=>v-lo[i])}}
function normalTri(p,a,b,c){const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];return [y*w-z*v,z*u-x*w,x*v-y*u]}
function uvTile(u,v){return (u>=.5?1:0)+(v>=.5?2:0)}
export function auditArchitectureMesh(data,{triangleBudget=6500,requireUV=true,requireColor=true,atlasPadding=.007,atlasPolicy="quadrant"}={}){
 const {positions:p,normals:n,uvs:u,colors:c,indices:ix}=data||{};
 if(!arr(p)||!arr(n)||!arr(ix)||p.length%3||p.length<9||n.length!==p.length||ix.length%3||!ix.length||Array.from(p).some(v=>!finite(v))||Array.from(n).some(v=>!finite(v)))fail('mesh buffers');
 const vertices=p.length/3,triangles=ix.length/3;if(vertices>65535||triangles>triangleBudget)fail('mesh budget');
 if(requireUV&&(!arr(u)||u.length!==vertices*2||Array.from(u).some(v=>!finite(v)||v<0||v>1)))fail('UV range');
 if(requireColor&&(!arr(c)||![vertices*3,vertices*4].includes(c.length)||Array.from(c).some(v=>!finite(v)||v<0||v>1)))fail('vertex color range');
 let minNormal=Infinity,maxNormal=0,normalOutliers=0,degenerate=0,inverted=0,mixedTile=0,edgeLeak=0,duplicateTriangles=0;
 const tiles=[0,0,0,0],seen=new Set();
 for(let i=0;i<n.length;i+=3){const l=Math.hypot(n[i],n[i+1],n[i+2]);minNormal=Math.min(minNormal,l);maxNormal=Math.max(maxNormal,l);if(l<.98||l>1.02)normalOutliers++}
 for(let i=0;i<ix.length;i+=3){
  const ids=[ix[i],ix[i+1],ix[i+2]];if(ids.some(v=>!Number.isInteger(v)||v<0||v>=vertices))fail('index range');
  const [a,b,d]=ids.map(v=>v*3),N=normalTri(p,a,b,d),L=Math.hypot(...N);if(L<eps){degenerate++;continue}
  if(N.reduce((s,v,j)=>s+v*(n[a+j]+n[b+j]+n[d+j]),0)<-eps)inverted++;
  const pts=ids.map(k=>[p[k*3],p[k*3+1],p[k*3+2]].map(v=>v.toFixed(4)).join(',')).sort().join('|');if(seen.has(pts))duplicateTriangles++;else seen.add(pts);
  if(u){const ts=ids.map(k=>uvTile(u[k*2],u[k*2+1]));if(!ts.every(v=>v===ts[0]))mixedTile++;else{tiles[ts[0]]++;for(const k of ids){const U=u[k*2]-(ts[0]%2)*.5,V=u[k*2+1]-Math.floor(ts[0]/2)*.5;if(Math.min(U,V,.5-U,.5-V)<atlasPadding-1e-6){edgeLeak++;break}}}}
 }
 return {vertices,triangles,bounds:bounds(p),minNormal,maxNormal,normalOutliers,degenerate,inverted,mixedTile,edgeLeak,duplicateTriangles,tiles,valid:normalOutliers===0&&degenerate===0&&inverted===0&&(atlasPolicy==="range"||mixedTile===0&&edgeLeak===0)};
}
function local(accepted,x,z){const a=x-accepted.x,b=z-accepted.z,C=Math.cos(accepted.yaw),S=Math.sin(accepted.yaw);return [C*a+S*b,-S*a+C*b]}
export function auditReviewScale(data,height){
 const a=data.accepted,p=data.positions,W=a.bays*a.bay/2,D=a.rows*a.bay/2,entry=a.bays%2?0:-a.bay/2,steps=a.kind==='temple'?6:4,doorWidth=a.bay-5,doorHeight=52;
 const world=(x,z)=>[a.x+Math.cos(a.yaw)*x-Math.sin(a.yaw)*z,a.z+Math.sin(a.yaw)*x+Math.cos(a.yaw)*z];
 let radius=0,bottom=Infinity,top=-Infinity,doorBottom=0,doorTop=0,below=0,above=0;const tol=.04;
 for(let i=0;i<p.length;i+=3){const [x,z]=local(a,p[i],p[i+2]);radius=Math.max(radius,Math.hypot(x,z));bottom=Math.min(bottom,p[i+1]);top=Math.max(top,p[i+1]);if(Math.abs(Math.abs(x-entry)-doorWidth/2)<tol&&Math.abs(z-D)<1.1){if(Math.abs(p[i+1]-a.floor)<tol)doorBottom++;if(Math.abs(p[i+1]-(a.floor+doorHeight))<tol)doorTop++}
  if(typeof height==='function'){const h=height(p[i],p[i+2]);if(!finite(h))fail('terrain sample');if(p[i+1]<h-.1)below++;else if(p[i+1]>h+.1)above++}
 }
 let rise=null,toeGap=null,stepSamples=[];
 if(typeof height==='function'){
  const toe=world(entry,D+8+steps*7),ground=height(...toe);rise=(a.floor-ground)/(steps+1);
  for(let j=0;j<steps;j++){const b=D+11.5+j*7,target=a.floor-(j+1)*rise,vertices=[];for(let i=0;i<p.length;i+=3){const [x,z]=local(a,p[i],p[i+2]);if(Math.abs(x-entry)<(a.kind==='temple'?40:26)&&Math.abs(z-b)<3.6&&Math.abs(p[i+1]-target)<.06)vertices.push(p[i+1])}stepSamples.push({index:j,expectedTop:target,matchedVertices:vertices.length})}
  toeGap=a.floor-steps*rise-ground;
 }
 return {radius,declaredRadius:a.radius,height:top-bottom,heroRatio:(top-bottom)/48,doorHeight,doorWidth,doorBottom,doorTop,doorReadable:doorBottom>0&&doorTop>0,entry,steps,rise,toeGap,stepSamples,terrainVerticesBelow:below,terrainVerticesAbove:above,limitations:'Closed decorative door, not a traversable portal. Stair expected top and toe sampled from supplied terrain; no physical collision claim.'};
}
// Samples large tile roof face centroids; seeks a wood underside 0.2–6 world units below.
// Ribs/caps/intentional ventilated openings may produce misses; diagnostic only.
export function auditReviewEaves(data){
 const {positions:p,indices:ix,uvs:u,accepted:a}=data,bins=new Map(),roof=[],size=24,key=(x,z)=>Math.floor(x/size)+','+Math.floor(z/size);
 for(let i=0;i<ix.length;i+=3){const ids=[ix[i],ix[i+1],ix[i+2]],t=ids.map(k=>uvTile(u[k*2],u[k*2+1]));if(!t.every(v=>v===t[0]))continue;const P=ids.map(k=>[p[k*3],p[k*3+1],p[k*3+2]]),[A,B,C]=P,y=(A[1]+B[1]+C[1])/3;if(y<a.floor+a.wall-6)continue;
  const det=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(det)<1e-6)continue;
  if(t[0]===2&&Math.abs(det)>24)roof.push({x:(A[0]+B[0]+C[0])/3,y,z:(A[2]+B[2]+C[2])/3});
  if(t[0]===0){const xs=P.map(p=>p[0]),zs=P.map(p=>p[2]);for(let x=Math.floor(Math.min(...xs)/size);x<=Math.floor(Math.max(...xs)/size);x++)for(let z=Math.floor(Math.min(...zs)/size);z<=Math.floor(Math.max(...zs)/size);z++){const k=x+','+z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push({A,B,C,det})}}
 }
 let supported=0,missing=0,minDepth=Infinity,maxDepth=0;
 for(const r of roof){let best=Infinity;for(const {A,B,C,det} of bins.get(key(r.x,r.z))||[]){const x=((B[2]-C[2])*(r.x-C[0])+(C[0]-B[0])*(r.z-C[2]))/det,y=((C[2]-A[2])*(r.x-C[0])+(A[0]-C[0])*(r.z-C[2]))/det,z=1-x-y;if(Math.min(x,y,z)<-1e-5)continue;const d=r.y-(x*A[1]+y*B[1]+z*C[1]);if(d>=.2&&d<=6)best=Math.min(best,d)}if(finite(best)){supported++;minDepth=Math.min(minDepth,best);maxDepth=Math.max(maxDepth,best)}else missing++}
 return {sampled:roof.length,supported,missing,minDepth:supported?minDepth:null,maxDepth:supported?maxDepth:null,limitation:'Centroid geometry ray only; misses can be caps/ribs/ventilation, inspect affected real mesh before plugging.'};
}
// Strict modular adapter validation. Compare actual source and candidate on SAME existing transform.
// No implicit normalize/centering/pigment. Safe mask callback validates all vertices and triangle centroids.
export function validateModularArchitecture(original,candidate,{matrix,candidateMatrix=matrix,anchor,collisionBefore,collisionAfter,allowVisual,triangleBudget=6500,tolerance=.1,requireUV=true,atlasPolicy="quadrant"}={}){
 if(!arr(matrix)||matrix.length!==16||!arr(candidateMatrix)||candidateMatrix.length!==16||!Array.from(matrix).every(finite)||!same(Array.from(matrix),Array.from(candidateMatrix))||!anchor||!finite(anchor.x+anchor.z+anchor.radius)||anchor.radius<=0||typeof allowVisual!=='function'||collisionBefore==null||collisionAfter==null||JSON.stringify(collisionBefore)!==JSON.stringify(collisionAfter))fail('unchanged transform/strategic contract required');
 const mesh=auditArchitectureMesh(candidate,{triangleBudget,requireUV,requireColor:true,atlasPolicy});const P=candidate.positions,src=bounds(original.positions,matrix),dst=bounds(P,matrix),radialLimit=anchor.radius+tolerance;
 let outside=0,maskViolations=0,maxRadius=0;
 function check(q){const r=Math.hypot(q[0]-anchor.x,q[2]-anchor.z);maxRadius=Math.max(maxRadius,r);if(r>radialLimit)outside++;if(!allowVisual(q[0],q[2],q[1]))maskViolations++}
 for(let i=0;i<P.length;i+=3)check(mul(matrix,P[i],P[i+1],P[i+2]));
 for(let i=0;i<candidate.indices.length;i+=3){const ids=[candidate.indices[i],candidate.indices[i+1],candidate.indices[i+2]].map(v=>v*3);check(mul(matrix,...[0,1,2].map(j=>ids.reduce((s,k)=>s+P[k+j],0)/3)))}
 const expansion=dst.lo.some((v,i)=>v<src.lo[i]-tolerance)||dst.hi.some((v,i)=>v>src.hi[i]+tolerance);
 return {valid:mesh.valid&&!outside&&!maskViolations&&!expansion,mesh,sourceBounds:src,candidateBounds:dst,maxRadius,outside,maskViolations,expansion,collisionUnchanged:true,transformUnchanged:true,heroHeightRatio:dst.span[1]/48,limitations:'Sampling vertices/triangle centroids, not full swept volume; preserve actual approved nav and collider separately.'};
}
// Review-only atlas check: exact bytes must match before binding one material to multiple sources.
// A different generated atlas cannot be silently remapped to existing trim.
export function planSharedArchitectureAtlas(decoded,existingBytes=null){
 if(!Array.isArray(decoded)||!decoded.length)return {valid:false,reason:'no decoded assets'};
 const groups=[];for(const d of decoded){let g=groups.find(x=>bytesEqual(x.bytes,d.atlas));if(!g){g={bytes:d.atlas,fingerprint:d.atlasFingerprint,assets:[]};groups.push(g)}g.assets.push(d.accepted.kind)}
 return {valid:groups.length===1&&(!existingBytes||bytesEqual(groups[0].bytes,existingBytes)),groups:groups.map(g=>({fingerprint:g.fingerprint,bytes:g.bytes.length,assets:g.assets,existing:!!existingBytes&&bytesEqual(g.bytes,existingBytes)})),newTexturesIfAllImported:groups.filter(g=>!existingBytes||!bytesEqual(g.bytes,existingBytes)).length,reason:groups.length===1?'exact sharing possible only for identical pixels + approved existing material':'different embedded atlas bytes; reject silent sharing'};
}

// Native verification of a REVIEW asset only, never used to place huge world-baked GLB into gameplay.
// The caller owns an existing Babylon scene; temporary AssetContainer is disposed before return.
export async function inspectBabylonReviewGLB(B,scene,url,decoded,{tolerance=.03}={}){
 if(!B?.SceneLoader?.LoadAssetContainerAsync||scene?.useRightHandedSystem!==true||!decoded?.worldBaked)fail('right-handed Babylon review scene required');
 const before=scene.textures?.length??null;let container,result;
 try{
  container=await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');
  const meshes=(container.meshes||[]).filter(m=>m.getTotalVertices?.()>0);
  if(meshes.length!==1)fail('native one body mesh');
  const mesh=meshes[0],P=mesh.getVerticesData(B.VertexBuffer.PositionKind),N=mesh.getVerticesData(B.VertexBuffer.NormalKind),U=mesh.getVerticesData(B.VertexBuffer.UVKind),C=mesh.getVerticesData(B.VertexBuffer.ColorKind),ix=mesh.getIndices(),mat=mesh.material;
  mesh.computeWorldMatrix(true);const matrix=Array.from(mesh.getWorldMatrix().m),expected=bounds(decoded.positions),actual=bounds(P,matrix);
  let maxWorldDelta=Infinity;if(P.length===decoded.positions.length){maxWorldDelta=0;for(let i=0;i<P.length;i+=3){const q=mul(matrix,P[i],P[i+1],P[i+2]);for(let k=0;k<3;k++)maxWorldDelta=Math.max(maxWorldDelta,Math.abs(q[k]-decoded.positions[i+k]))}}
  // Vertex reorder may differ; actual world bounds still required. No silent recenter or rescale.
  const boundsDelta=Math.max(...expected.lo.map((v,i)=>Math.abs(v-actual.lo[i])),...expected.hi.map((v,i)=>Math.abs(v-actual.hi[i])));
  const tex=mat?.albedoTexture,texCount=container.textures?.length??null;
  result={valid:maxWorldDelta<=tolerance&&boundsDelta<=tolerance&&ix.length===decoded.indices.length&&N?.length===P.length&&U?.length===P.length/3*2&&!!C&&mat?.getClassName?.()==='PBRMaterial'&&Math.abs((mat.metallic??1)-decoded.material.metallic)<1e-5&&Math.abs((mat.roughness??1)-decoded.material.roughness)<1e-5&&tex?.getSize?.().width===512&&tex?.getSize?.().height===512&&texCount===1,
   mesh:mesh.name,vertices:P.length/3,triangles:ix.length/3,maxWorldDelta,boundsDelta,matrix,material:mat?.getClassName?.(),metallic:mat?.metallic,roughness:mat?.roughness,texture:tex?.name,textureCount:texCount,sceneTexturesBefore:before,temporaryReviewOnly:true};
 }finally{container?.dispose()}
 if(result)result.sceneTexturesAfter=scene.textures?.length??null;
 return result;
}
// Actual modular mesh after parent integration. Require same source material and exact matrix, so no added GPU texture.
// No scene mutation; per-call native evidence for combined QA, not a frame-loop check.
export function inspectBabylonModularArchitecture(B,mesh,expected,expectedMatrix,sharedMaterial,{instanceIndex=null}={}){
 if(!mesh||!sharedMaterial||!expectedMatrix||mesh.material!==sharedMaterial)fail('shared material identity');
 mesh.computeWorldMatrix(true);const world=Array.from(mesh.getWorldMatrix().m);let matrix=world;
 if(instanceIndex!==null){
  if(!Number.isInteger(instanceIndex)||instanceIndex<0||instanceIndex>=mesh.thinInstanceCount)fail('thin instance target');
  const data=mesh._thinInstanceDataStorage?.matrixData;if(!data||data.length<(instanceIndex+1)*16)fail('thin instance matrix buffer');
  const local=Array.from(data.subarray(instanceIndex*16,(instanceIndex+1)*16));matrix=Array.from({length:16},(_,i)=>{const r=i%4,c=Math.floor(i/4);return [0,1,2,3].reduce((s,k)=>s+world[k*4+r]*local[c*4+k],0)});
 }
 const p=mesh.getVerticesData(B.VertexBuffer.PositionKind),n=mesh.getVerticesData(B.VertexBuffer.NormalKind),u=mesh.getVerticesData(B.VertexBuffer.UVKind),c=mesh.getVerticesData(B.VertexBuffer.ColorKind),ix=mesh.getIndices();
 const delta=(a,b)=>a?.length===b?.length?Array.from(a).reduce((m,v,i)=>Math.max(m,Math.abs(v-b[i])),0):Infinity;
 const positionDelta=delta(p,expected.positions),normalDelta=delta(n,expected.normals),uvDelta=delta(u,expected.uvs),colorDelta=delta(c,expected.colors),indexDelta=delta(ix,expected.indices),matrixDelta=delta(matrix,expectedMatrix);
 return {valid:positionDelta<1e-4&&normalDelta<1e-4&&uvDelta<1e-4&&colorDelta<1e-4&&indexDelta===0&&matrixDelta<1e-5,vertices:p.length/3,triangles:ix.length/3,positionDelta,normalDelta,uvDelta,colorDelta,indexDelta,matrixDelta,instanceIndex,materialId:sharedMaterial.uniqueId??null,textureIds:(sharedMaterial.getActiveTextures?.()||[]).map(t=>({name:t.name,uid:t.uniqueId??null,internalUid:t.getInternalTexture?.()?.uniqueId??null}))};
}
// Cross-session texture inventory comparison by names/kinds/sizes + owner names.
// UIDs only comparable within one frozen scene. Count wrappers and distinct internal resources separately.
export function diffArchitectureTextureInventory(before,after,{sameScene=false}={}){
 if(!before?.wrappers||!after?.wrappers)fail('texture inventory input');
 const key=row=>sameScene&&row.uid!=null?'uid:'+row.uid:JSON.stringify([row.name,row.url,row.kind,row.size,(row.owners||[]).map(x=>[x.kind,x.name]).sort()]);
 const counts=rows=>{const M=new Map();for(const r of rows){const k=key(r);if(!M.has(k))M.set(k,[]);M.get(k).push(r)}return M},a=counts(before.wrappers),b=counts(after.wrappers),added=[],removed=[];
 for(const [k,v] of b){const n=a.get(k)?.length||0;if(v.length>n)added.push(...v.slice(n))}
 for(const [k,v] of a){const n=b.get(k)?.length||0;if(v.length>n)removed.push(...v.slice(n))}
 return {sameScene,wrappersDelta:after.count-before.count,knownInternalDelta:after.distinctKnownInternal-before.distinctKnownInternal,unknownInternalDelta:after.unknownInternal-before.unknownInternal,added,removed,limitation:'Wrapper differences are not GPU memory bytes or causality; cross-session names/owners are not UID identity.'};
}
