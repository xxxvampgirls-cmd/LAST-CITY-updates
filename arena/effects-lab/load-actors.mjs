// Isolated effects-lab stand using exact existing game assets, no standalone model distribution.
import {createTowerActor} from './tower-actor-source.mjs';
const source={
 hero:{path:'classic-final04/mayk-mobile.glb',sha:'d1cfc53c83a76f2673c70a98ef798a232d4d8f1eab172ba61eb3f246a192eddf',bytes:2357728},
 bank:{path:'classic-final04/mayk-ual.bin',sha:'c0ff192ef4d5799fc82609096dd0e86454038e6af546f4d7024105a2b68a4ad0',bytes:197784},
 minion:{path:'apk-minion.js',sha:'83b5157a17f48b34f91c9ca2ea53315d3bc4efb7f798ac07ce58a828649032ea',bytes:534725},
 meshLoader:{path:'mesh-loader.js',sha:'4b70809de2d3f71a47ecbccbe0892f57c9e5497d6046fa653050c36a9d7bd994',bytes:7736},
 readability:{path:'classic-minion-readability.js',sha:'009e21332e921e372638e4f7628d14032ce1fa2810c2200c87a9f4b38ce218fd',bytes:2421}
};
async function verified(base,file){
 const u=new URL(file.path,base),res=await fetch(u);if(!res.ok)throw Error('Missing exact actor source '+u.href);
 const bytes=await res.arrayBuffer();if(bytes.byteLength!==file.bytes)throw Error('Asset size drift '+file.path);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==file.sha)throw Error('Asset SHA drift '+file.path);return bytes;
}
const from= (base,path)=>import(new URL(path,base).href);
function loadUMD(bytes){
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
 return new Promise((resolve,reject)=>{const e=document.createElement('script');e.src=url;e.onload=()=>{e.remove();URL.revokeObjectURL(url);resolve()};e.onerror=()=>{e.remove();URL.revokeObjectURL(url);reject(Error('Unexpected game source load failure'))};document.head.appendChild(e)});
}
function meshBounds(B,meshes){
 let lo=new B.Vector3(Infinity,Infinity,Infinity),hi=new B.Vector3(-Infinity,-Infinity,-Infinity),triangles=0,visibleMeshes=0;
 for(const m of meshes){if(!m.getTotalVertices?.()||!m.isEnabled()||m.isVisible===false)continue;m.computeWorldMatrix(true);const a=m.getBoundingInfo().boundingBox;lo=B.Vector3.Minimize(lo,a.minimumWorld);hi=B.Vector3.Maximize(hi,a.maximumWorld);triangles+=m.getTotalIndices()/3;visibleMeshes++;}
 if(!Number.isFinite(hi.y-lo.y)||hi.y-lo.y<.001)throw Error('Invalid actor bounds');
 return {lo,hi,triangles,visibleMeshes};
}
function fit(B,scene,name,sourceRoot,bounds,position,height){
 const root=new B.TransformNode(name,scene),offset=new B.TransformNode(name+'-fit',scene);offset.parent=root;sourceRoot.parent=offset;
 const {lo,hi}=bounds;offset.position.set(-(hi.x+lo.x)/2,-lo.y,-(hi.z+lo.z)/2);root.scaling.setAll(height/(hi.y-lo.y));root.position.set(...position);return root;
}
async function heroActor(B,scene,assetBase){
 const [bytes,bank,motion]=await Promise.all([verified(assetBase,source.hero),verified(assetBase,source.bank),from(assetBase,'classic-motion.mjs?v=habits1770')]);
 const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));let a;
 try{a=await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb')}finally{URL.revokeObjectURL(url)}
 try{
  a.addAllToScene();const measured=meshBounds(B,a.meshes);
  if(measured.triangles!==30000||a.skeletons.length!==1||a.skeletons[0].bones.length!==28||a.animationGroups.length)throw Error('MAYK exact source geometry/rig differs');
  const n=new DataView(bank).getUint32(0,true),clips=JSON.parse(new TextDecoder().decode(new Uint8Array(bank,4,n)));
  if(Object.keys(clips).length!==64||!clips.Sword_Idle)throw Error('MAYK original bank contract');
  const rigs=motion.bindCast(B,scene,a,measured.lo,measured.hi,{clips,data:new Int16Array(bank,4+n)},'mayk');
  if(!rigs?.length||!a.animationGroups.some(g=>g.name==='Sword_Idle'))throw Error('MAYK authored rig/pose bind failed');
  const model=new B.TransformNode('effect-hero-model',scene);for(const node of a.rootNodes)node.parent=model;
  for(const g of a.animationGroups)g.stop();
  const root=fit(B,scene,'effects-hero',model,measured,[-2,0,0],1.65),idle=a.animationGroups.find(g=>g.name==='Sword_Idle');idle.start(true,1,idle.from,idle.to);idle.goToFrame(idle.from+Math.min(8,idle.to-idle.from));
  root.rotation.y=Math.PI/2;root.metadata={actor:'hero',asset:source.hero.path,clip:'Sword_Idle',rig:a.skeletons[0].bones.length};const visible=meshBounds(B,root.getChildMeshes());
  return {root,report:{...source.hero,bank:source.bank.path,bankSHA:source.bank.sha,triangles:measured.triangles,visibleMeshes:visible.visibleMeshes,visibleTriangles:visible.triangles,sourceBones:28,runtimeBones:a.skeletons[0].bones.length,authoredClips:a.animationGroups.length,clip:'Sword_Idle',height:1.65}};
 }catch(e){a?.dispose();throw e}
}
function rawGeometry(data){
 const count=data.length/6,P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*4);
 // Exact existing native writeRaw axis/winding and face-normal convention.
 for(let i=0;i<count;i+=3){for(let j=0;j<3;j++){const src=(i+(j===0?0:j===1?2:1))*6,d=(i+j)*3,k=(i+j)*4;P[d]=data[src];P[d+1]=data[src+2];P[d+2]=data[src+1];C[k]=data[src+3];C[k+1]=data[src+4];C[k+2]=data[src+5];C[k+3]=1}
 const a=i*3,b=a+3,c=a+6,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz)||1;
 for(let j=0;j<3;j++){N[a+j*3]=nx/L;N[a+j*3+1]=ny/L;N[a+j*3+2]=nz/L}}
 return {P,N,C,indices:Uint16Array.from({length:count},(_,i)=>i)};
}
async function minionActor(B,scene,assetBase){
 const [mb,lb,rb,paint,surface]=await Promise.all([verified(assetBase,source.minion),verified(assetBase,source.meshLoader),verified(assetBase,source.readability),from(assetBase,'paint-engine.mjs'),from(assetBase,'minion-surface-data.mjs')]);
 await loadUMD(lb);await loadUMD(rb);
 const base64=new TextDecoder().decode(mb).match(/^window\.LC_MINION_GLTF="([A-Za-z0-9+/=]+)"/)?.[1];if(!base64)throw Error('Exact robot asset wrapper invalid');
 const model=globalThis.LCMesh.parse(globalThis.LCMesh.from64(base64),true);if(model.triangles!==3237)throw Error('Exact minion triangles differ');
 const sourcePose=model.frame('idle',0),pose=globalThis.ClassicMinionReadability.appendPose([],sourcePose,1,true,false);
 const {P,N,C,indices}=rawGeometry(pose);if(P.length!==9711*3)throw Error('Exact minion pose vertices differ');
 // Same public game atlas/eye-only material data in this single-actor stand. Never call the
 // guarded 110-owner production controller on a partial scene; no altered game guard.
 let h=2166136261,j=0x9e3779b9;for(let v of new Uint32Array(P.buffer)){h=Math.imul(h^v,16777619)>>>0;j=(Math.imul(j^v,2246822519)+3266489917)>>>0}
 const fp=surface.POSE_FINGERPRINTS['m1:idle:0'];if(!fp||fp[0]!==h||fp[1]!==j)throw Error('Exact minion texture pose fingerprint mismatch');
 const decode=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)),uv=new Float32Array(decode(surface.UV_BASE64).buffer);if(uv.length!==9711*2)throw Error('Exact minion UV length');for(let i=1;i<uv.length;i+=2)uv[i]+=.5;
 const kit=paint.createPaintKit(B,scene);kit.shade(N,P,C);
 const m=new B.Mesh('effects-cached-m1-idle-0',scene),vd=new B.VertexData();vd.positions=P;vd.normals=N;vd.colors=C;vd.indices=indices;vd.uvs=uv;vd.applyToMesh(m);m.useVertexColors=false;
 const mat=kit.material('effects-painted-battle-minion-lit');mat.unlit=false;mat.disableLighting=false;mat.maxSimultaneousLights=3;
 function atlas(name,payload){const b=decode(payload);if(b.length!==256*256*4)throw Error('Exact minion atlas length');const t=B.RawTexture.CreateRGBATexture(b,256,256,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);t.name=name;t.gammaSpace=true;t.wrapU=t.wrapV=B.Texture.CLAMP_ADDRESSMODE;return t}
 mat.albedoTexture=atlas('minion-lacquer-atlas',surface.ALBEDO_BASE64);mat.emissiveTexture=atlas('minion-eye-only-atlas',surface.EYE_BASE64);mat.emissiveColor=new B.Color3(.85,.85,.85);m.material=mat;
 const measured=meshBounds(B,[m]),root=fit(B,scene,'effects-minion',m,measured,[1.2,0,.1],.9);root.rotation.y=Math.PI/2;
 root.metadata={actor:'minion',source:source.minion.path,pose:'m1:idle:0'};
 return {root,report:{...source.minion,meshLoader:source.meshLoader.path,readability:source.readability.path,triangles:3237,visibleMeshes:measured.visibleMeshes,vertices:9711,pose:'m1:idle:0',textureFingerprint:fp,texture:'existing minion-surface-data.mjs (256² albedo + eye-only emission)',height:.9}};
}
export async function loadActors(B,scene,{assetBase=new URL('../',import.meta.url)}={}){
 if(!scene.useRightHandedSystem)throw Error('Effects stand requires right-handed Babylon scene');
 const [h,m,t]=await Promise.all([heroActor(B,scene,assetBase),minionActor(B,scene,assetBase),createTowerActor(B,scene,assetBase)]);
 const measured=meshBounds(B,t.root.getChildMeshes()),tower=fit(B,scene,'effects-tower',t.root,measured,[3,0,-.8],2.8);
 tower.metadata={actor:'tower',source:'exact own source originalFort/makeFort, Q pavilion'};
 return {hero:h.root,minion:m.root,tower,report:{loadedCount:3,hero:h.report,minion:m.report,tower:{source:'babylon-engine.mjs originalFort/makeFort',sourceSHA:'5a49d3be17ad2736ea00704f34a91c02785974665cc04d638b6f9e3c3c7c0e07',profile:'Q',height:2.8,visibleMeshes:measured.visibleMeshes,triangles:measured.triangles},actualAssetModel:true,standOnly:true}};
}
export {rawGeometry};
