import {makeHeroRig} from './hero-rig.mjs?v=60';
import {terrainCanvas} from './terrain-canvas.mjs?v=60';
import {preparedTerrain} from './asset-cache.mjs?v=60';
import {createWorldArt} from './world-art.mjs?v=60';
// The simulation retains its existing world coordinates. Babylon is the actual renderer;
// the old environment kit supplies CPU-side mesh and instance data during migration.
function create(canvas,providedEngine=null){
 const B=window.BABYLON;if(!B)throw Error('Babylon.js not loaded');
 const mobile=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
 const settings=new URLSearchParams(location.search),high=settings.get('quality')==='high',debug=settings.get('debug')==='1';const engine=providedEngine||new B.Engine(canvas,false,{preserveDrawingBuffer:false,stencil:false,adaptToDeviceRatio:false,powerPreference:'high-performance'},false);
 const scene=new B.Scene(engine);const instrumentation=debug&&!engine.isWebGPU&&B.EngineInstrumentation?new B.EngineInstrumentation(engine):null;if(instrumentation)instrumentation.captureGPUFrameTime=true;scene.useRightHandedSystem=true;scene.clearColor=new B.Color4(.31,.43,.45,1);scene.skipPointerMovePicking=true;scene.skipPointerDownPicking=true;scene.skipPointerUpPicking=true;
 const camera=new B.FreeCamera('MOBA camera',new B.Vector3(0,0,100),scene);camera.upVector=new B.Vector3(0,1,0);camera.mode=B.Camera.ORTHOGRAPHIC_CAMERA;camera.minZ=1;camera.maxZ=13000;scene.activeCamera=camera;
 const hemi=new B.HemisphericLight('sky',new B.Vector3(0,1,0),scene);hemi.intensity=.66;hemi.diffuse=new B.Color3(.92,.96,1);hemi.groundColor=new B.Color3(.35,.43,.36);
 const sun=new B.DirectionalLight('sun',new B.Vector3(.45,-.9,.35),scene);sun.diffuse=new B.Color3(1,.92,.80);sun.intensity=1.02;
 let shadowGen=null,localLight=null;try{if(high&&settings.get('shadows')!=='off'&&B.ShadowGenerator){sun.shadowFrustumSize=1250;sun.shadowMinZ=1;sun.shadowMaxZ=2500;sun.autoUpdateExtends=false;shadowGen=new B.ShadowGenerator(1024,sun);shadowGen.usePercentageCloserFiltering=true;shadowGen.bias=.001;shadowGen.normalBias=.04;shadowGen.getShadowMap().refreshRate=2}if(high){localLight=new B.PointLight('ability-light',new B.Vector3(0,40,0),scene);localLight.diffuse=new B.Color3(.4,.7,1);localLight.range=160;localLight.intensity=0}}catch(e){console.warn('Optional lighting',e);shadowGen?.dispose();shadowGen=null}
 const color=(hex)=>B.Color3.FromHexString(hex);
 function material(name,col,lit=true){const m=new B.StandardMaterial(name,scene);m.diffuseColor=color(col);m.specularColor=new B.Color3(.10,.10,.10);m.specularPower=28;m.backFaceCulling=false;if(!lit){m.disableLighting=true;m.emissiveColor=color(col)}return m}
 let terrainSource='generated',waterTex=null,waterCount=0;let materialsByColor=new Map(),objects=[],mats=[],textures=[],worldId=null,frame=0,last=0,avg=mobile?22:16.7,scale=mobile?.78:1,lastChange=0,cpu=0,samples=[],p95=0;
 const dynamic=new B.Mesh('battle-batch',scene);dynamic.alwaysSelectAsActiveMesh=true;dynamic.isPickable=false;dynamic.material=material('battle-colors','#ffffff');dynamic.useVertexColors=true;dynamic.setEnabled(false);
 let capacity=0,bufP,bufN,bufC;const poses=new Map(),activePoses=new Set();let poseBytes=0,poseCount=0,poseTriangles=0,rawTriangles=0;
 const K=B.VertexBuffer;
 const heroRigs=new Map();let rigEnabled=false,rigTriangles=0;const rigMaterial=material('hero-armor','#ffffff');rigMaterial.specularColor=new B.Color3(.21,.22,.24);rigMaterial.specularPower=48;
 function writeRaw(data,P,N,C){
  const count=data.length/6;
  for(let i=0;i<count;i+=3){
   for(let j=0;j<3;j++){let src=(i+(j===0?0:j===1?2:1))*6,d=(i+j)*3,k=(i+j)*4;P[d]=data[src];P[d+1]=data[src+2];P[d+2]=data[src+1];C[k]=Math.min(1,Math.max(0,data[src+3]));C[k+1]=Math.min(1,Math.max(0,data[src+4]));C[k+2]=Math.min(1,Math.max(0,data[src+5]));C[k+3]=1}
   let a=i*3,b=a+3,c=a+6,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz)||1;
   for(let j=0;j<3;j++){N[a+j*3]=nx/L;N[a+j*3+1]=ny/L;N[a+j*3+2]=nz/L}
  }
 }
 function addPose(key,data){
 if(poses.has(key))return;
 if(!data?.length||data.length%18)throw Error('Invalid geometry '+key);
 let count=data.length/6,P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*4);writeRaw(data,P,N,C);
 let mesh=new B.Mesh('cached-'+key,scene),vd=new B.VertexData();vd.positions=P;vd.normals=N;vd.colors=C;vd.indices=count<65536?Uint16Array.from({length:count},(_,i)=>i):Uint32Array.from({length:count},(_,i)=>i);
 vd.applyToMesh(mesh,false);mesh.material=dynamic.material;mesh.useVertexColors=true;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix();
 let matrices=new Float32Array(32*16);mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceCount=0;mesh.setEnabled(false);
 poses.set(key,{mesh,matrices,count:0,triangles:count/3});poseBytes+=P.byteLength+N.byteLength+C.byteLength+vd.indices.byteLength+matrices.byteLength
 }
 async function prepareRigs(specs){if(rigEnabled||!specs?.length||settings.get('rig')==='off')return;
 try{for(let spec of specs){let id=spec.side*5+spec.i,rig=makeHeroRig(B,scene,spec,rigMaterial);heroRigs.set(id,rig)}
 const first=heroRigs.values().next().value;first.mesh.setEnabled(true);await rigMaterial.forceCompilationAsync(first.mesh);first.hide();rigEnabled=true;if(shadowGen)for(let rig of heroRigs.values()){rig.mesh.receiveShadows=true;shadowGen.addShadowCaster(rig.mesh,false)}
 }catch(e){console.warn('Rig cache fallback',e);for(let r of heroRigs.values())r.dispose();heroRigs.clear();rigEnabled=false}}
 function updateRigs(list,time){if(!rigEnabled)return;let seen=new Set();rigTriangles=0;for(let h of list||[]){let r=heroRigs.get(h.id);if(!r)continue;r.update(h,time);seen.add(h.id);rigTriangles+=r.triangles}for(let [id,r] of heroRigs)if(!seen.has(id))r.hide()}
 function updatePoses(entries){
  for(let p of activePoses)p.count=0;
  poseCount=0;poseTriangles=0;const used=new Set();
  for(let e of entries||[]){let p=poses.get(e.key);if(!p)continue;used.add(p);if(p.count*16>=p.matrices.length){let a=new Float32Array(p.matrices.length*2);a.set(p.matrices);poseBytes+=a.byteLength-p.matrices.byteLength;p.matrices=a;p.mesh.thinInstanceSetBuffer('matrix',a,16,false)}
   let k=p.count++*16,a=p.matrices,t=e.angle||0,s=e.scale||1,c=Math.cos(t)*s,n=Math.sin(t)*s;a.fill(0,k,k+16);a[k]=c;a[k+2]=n;a[k+5]=s;a[k+8]=-n;a[k+10]=c;a[k+12]=e.x;a[k+13]=e.z||0;a[k+14]=e.y;a[k+15]=1;poseCount++;poseTriangles+=p.triangles;
  }
  for(let p of activePoses)if(!used.has(p)){p.mesh.thinInstanceCount=0;p.mesh.setEnabled(false)}
  activePoses.clear();for(let p of used){p.mesh.setEnabled(true);p.mesh.thinInstanceCount=p.count;p.mesh.thinInstanceBufferUpdated('matrix');activePoses.add(p)}
 }
 function staticRaw(data){if(!data.length)return;let count=data.length/6,P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*4);writeRaw(data,P,N,C);let m=new B.Mesh('static-world',scene),vd=new B.VertexData();vd.positions=P;vd.normals=N;vd.colors=C;vd.indices=Uint32Array.from({length:count},(_,i)=>i);vd.applyToMesh(m);m.material=dynamic.material;m.isPickable=false;objects.push(m)}
 function updateRaw(data){let count=data.length/6;rawTriangles=count/3;dynamic.setEnabled(count>0);if(!count)return;
  if(capacity<count){capacity=Math.max(1024,Math.ceil(count*1.25/3)*3);bufP=new Float32Array(capacity*3);bufN=new Float32Array(capacity*3);bufC=new Float32Array(capacity*4);writeRaw(data,bufP,bufN,bufC);dynamic.setVerticesData(K.PositionKind,bufP,true);dynamic.setVerticesData(K.NormalKind,bufN,true);dynamic.setVerticesData(K.ColorKind,bufC,true);dynamic.setIndices(Uint32Array.from({length:capacity},(_,i)=>i),capacity);dynamic.alwaysSelectAsActiveMesh=true;
  }else{writeRaw(data,bufP,bufN,bufC);dynamic.geometry.updateVerticesDataDirectly(K.PositionKind,bufP.subarray(0,count*3),0);dynamic.geometry.updateVerticesDataDirectly(K.NormalKind,bufN.subarray(0,count*3),0);dynamic.geometry.updateVerticesDataDirectly(K.ColorKind,bufC.subarray(0,count*4),0)}
  if(dynamic.subMeshes[0]){dynamic.subMeshes[0].indexCount=count;dynamic.subMeshes[0].verticesCount=count}
 }
 function plane(name,x0,y0,x1,y1,z,mat){let mesh=new B.Mesh(name,scene),v=new B.VertexData();v.positions=[x0,z,-y0,x1,z,-y0,x1,z,-y1,x0,z,-y1];v.indices=[0,2,1,0,3,2];v.normals=[0,1,0,0,1,0,0,1,0,0,1,0];v.uvs=[0,0,1,0,1,1,0,1];v.applyToMesh(mesh);mesh.material=mat;mesh.isPickable=false;objects.push(mesh);return mesh}
 function clearWorld(){waterTex=null;waterCount=0;if(shadowGen)shadowGen.getShadowMap().renderList=[];materialsByColor.clear();for(let o of objects)o.dispose();for(let m of mats)m.dispose();for(let t of textures)t.dispose();objects=[];mats=[];textures=[]}
 function axes(a){let out=new Float32Array(a.length);for(let i=0;i<a.length;i+=3){out[i]=a[i];out[i+1]=a[i+2];out[i+2]=-a[i+1]}return out}
 function matrices(a,count){let out=new Float32Array(count*16),p=[0,2,1,3],s=[1,1,-1,1];for(let k=0;k<count;k++)for(let j=0;j<4;j++)for(let i=0;i<4;i++)out[k*16+j*4+i]=s[i]*s[j]*a[k*16+p[j]*4+p[i]];return out}
 function setup(w,readyGround=null){clearWorld();worldId=w.id;let S=w.size,ext=material('exterior',w.index===3?'#8faab0':w.index===2?'#7a7965':'#506e59',false);mats.push(ext);plane('exterior',-260,260,S+260,-S-260,-5,ext);scene.clearColor=B.Color4.FromColor3(ext.diffuseColor,1);
  let ground=readyGround||terrainCanvas(w),tx=new B.DynamicTexture('painted-terrain',{width:ground.width,height:ground.height},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);tx.getContext().drawImage(ground,0,0);tx.update(false);tx.anisotropicFilteringLevel=4;textures.push(tx);let gm=material('terrain','#ffffff',!!shadowGen);gm.emissiveColor=B.Color3.Black();if(shadowGen){gm.diffuseTexture=tx;gm.specularColor=B.Color3.Black()}else{gm.emissiveTexture=tx;gm.diffuseColor=B.Color3.Black()}mats.push(gm);let land=plane('terrain',0,0,S,-S,0,gm);land.receiveShadows=!!shadowGen;makeWater(ground.lcWater||[]);
  staticRaw(w.geometry);
  let art=createWorldArt(w,null,mobile);try{for(let source of art.children){let geo=source.geometry,mesh=new B.Mesh('world-instance-batch',scene),vd=new B.VertexData(),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;vd.positions=axes(p.array);if(n)vd.normals=axes(n.array);if(uv)vd.uvs=Float32Array.from(uv.array);vd.indices=geo.index?Uint32Array.from(geo.index.array):Uint32Array.from({length:p.count},(_,i)=>i);vd.applyToMesh(mesh);let hex='#'+source.material.color.getHexString(),m=materialsByColor.get(hex);if(!m){if(high&&B.PBRMetallicRoughnessMaterial){m=new B.PBRMetallicRoughnessMaterial('world-pbr-'+hex,scene);m.baseColor=color(hex);m.metallic=0.04;m.roughness=.88;m.backFaceCulling=false}else{m=material('world-art',hex);m.specularColor=new B.Color3(.04,.04,.04)}materialsByColor.set(hex,m);mats.push(m)}mesh.material=m;mesh.isPickable=false;let matricesAll=matrices(source.instanceMatrix.array,source.count);if(source.count>=80){let bins=new Map(),span=620;for(let i=0;i<source.count;i++){let k=i*16,cell=Math.floor(matricesAll[k+12]/span)+':'+Math.floor(matricesAll[k+14]/span);if(!bins.has(cell))bins.set(cell,[]);bins.get(cell).push(i)}let first=true;for(let list of bins.values()){let part=first?mesh:mesh.clone('world-chunk',null,true);first=false;part.material=m;part.isPickable=false;let a=new Float32Array(list.length*16);list.forEach((n,i)=>a.set(matricesAll.subarray(n*16,n*16+16),i*16));part.thinInstanceSetBuffer('matrix',a,16,true);part.thinInstanceRefreshBoundingInfo(true);part.freezeWorldMatrix();objects.push(part)}}else{mesh.thinInstanceSetBuffer('matrix',matricesAll,16,true);mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();objects.push(mesh)}}}finally{art.userData.dispose()}
 if(shadowGen){for(let m of objects){if(m.name.startsWith('world-')){m.receiveShadows=true;shadowGen.addShadowCaster(m,false)}}for(let rig of heroRigs.values())shadowGen.addShadowCaster(rig.mesh,false)}
 }
 function makeWater(sites){if(!sites.length)return;waterCount=sites.length;waterTex=new B.DynamicTexture('water-ripples',128,scene,true);let c=waterTex.getContext();c.fillStyle='#6d9b99';c.fillRect(0,0,128,128);for(let i=0;i<18;i++){c.strokeStyle=i%3===0?'rgba(221,249,224,.50)':'rgba(41,101,112,.22)';c.lineWidth=i%3===0?1.5:1;c.beginPath();for(let x=0;x<=128;x+=4){let y=i*8+2*Math.sin(x*.098+i*1.7);if(x)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()}waterTex.update(false);waterTex.wrapU=B.Texture.WRAP_ADDRESSMODE;waterTex.wrapV=B.Texture.WRAP_ADDRESSMODE;textures.push(waterTex);
 let mat=material('water','#b3d7cc',true);mat.diffuseTexture=waterTex;mat.specularColor=new B.Color3(.45,.55,.55);mat.specularPower=90;mat.emissiveColor=new B.Color3(.06,.11,.12);mat.alpha=.88;mat.disableDepthWrite=true;mats.push(mat);
 const P=[],N=[],U=[],I=[];for(let z of sites){let k=P.length/3;P.push(z.x,.14,z.y);N.push(0,1,0);U.push(.5,.5);for(let i=0;i<=32;i++){let a=i*Math.PI*2/32,x=Math.cos(a)*z.rx*.91,y=Math.sin(a)*z.ry*.91;P.push(z.x+x*Math.cos(z.angle)-y*Math.sin(z.angle),.14,z.y+x*Math.sin(z.angle)+y*Math.cos(z.angle));N.push(0,1,0);U.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));if(i)I.push(k,k+i+1,k+i)}}
 let m=new B.Mesh('water-surfaces',scene),d=new B.VertexData();d.positions=P;d.normals=N;d.uvs=U;d.indices=I;d.applyToMesh(m);m.material=mat;m.isPickable=false;objects.push(m)}
 // Contact shadows are one instanced batch, independent of expensive shadow-map passes.
 let shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;let sg=shadowCanvas.getContext('2d'),grad=sg.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(27,42,35,.48)');grad.addColorStop(.5,'rgba(27,42,35,.27)');grad.addColorStop(1,'rgba(27,42,35,0)');sg.fillStyle=grad;sg.fillRect(0,0,64,64);
 const shadowTex=new B.DynamicTexture('contact-shadow',64,scene,false);shadowTex.getContext().drawImage(shadowCanvas,0,0);shadowTex.hasAlpha=true;shadowTex.update(false);
 const shadowMat=new B.StandardMaterial('contact',scene);shadowMat.disableLighting=true;shadowMat.diffuseTexture=shadowTex;shadowMat.emissiveColor=B.Color3.Black();shadowMat.emissiveTexture=shadowTex;shadowMat.useAlphaFromDiffuseTexture=true;shadowMat.disableDepthWrite=true;shadowMat.backFaceCulling=false;shadowMat.zOffset=-1;
 const shadow=new B.Mesh('contact-instances',scene),sv=new B.VertexData();sv.positions=[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5];sv.indices=[0,1,2,0,2,3];sv.uvs=[0,0,1,0,1,1,0,1];sv.normals=[0,1,0,0,1,0,0,1,0,0,1,0];sv.applyToMesh(shadow);shadow.material=shadowMat;shadow.isPickable=false;shadow.alwaysSelectAsActiveMesh=true;const shadowMatrices=new Float32Array(512*16);shadow.thinInstanceSetBuffer('matrix',shadowMatrices,16,false);
 const fxRing=B.MeshBuilder.CreateTorus('area-energy',{diameter:2,thickness:.025,tessellation:32},scene),fxMat=new B.StandardMaterial('area-energy',scene),fxMatrices=new Float32Array(32*16);fxMat.disableLighting=true;fxMat.emissiveColor=new B.Color3(.42,.72,1);fxMat.diffuseColor=B.Color3.Black();fxMat.alpha=.48;fxMat.disableDepthWrite=true;fxRing.material=fxMat;fxRing.isPickable=false;fxRing.alwaysSelectAsActiveMesh=true;fxRing.thinInstanceSetBuffer('matrix',fxMatrices,16,false);fxRing.thinInstanceCount=0;fxRing.setEnabled(false);
 function updateEffects(effects){let n=Math.min(32,effects.length);fxRing.setEnabled(n>0);if(!n)return;for(let i=0;i<n;i++){let e=effects[i],k=i*16;fxMatrices.fill(0,k,k+16);fxMatrices[k]=e.r;fxMatrices[k+5]=.8;fxMatrices[k+10]=e.r;fxMatrices[k+12]=e.x;fxMatrices[k+13]=1.7;fxMatrices[k+14]=e.y;fxMatrices[k+15]=1}fxRing.thinInstanceCount=n;fxRing.thinInstanceBufferUpdated('matrix')}
 function updateContacts(contacts){let count=Math.min(512,contacts.length);shadow.setEnabled(count>0);if(!count)return;for(let i=0;i<count;i++){let z=contacts[i],k=i*16;shadowMatrices.fill(0,k,k+16);shadowMatrices[k]=z.r*2.2;shadowMatrices[k+5]=1;shadowMatrices[k+10]=z.r*1.6;shadowMatrices[k+12]=z.x+2;shadowMatrices[k+13]=.045;shadowMatrices[k+14]=z.y+3;shadowMatrices[k+15]=1}shadow.thinInstanceCount=count;shadow.thinInstanceBufferUpdated('matrix')}
 function render(w,v,data){let now=performance.now();if(last&&now-last<500){let dt=now-last;avg=avg*.92+dt*.08;samples.push(dt);if(samples.length>180)samples.shift()}last=now;if(worldId!==w.id)setup(w);if(frame%60===0&&samples.length){let a=samples.slice().sort((x,y)=>x-y);p95=a[Math.min(a.length-1,Math.floor(a.length*.95))]}
  if(frame>30&&now-lastChange>1800){if(avg>21&&cpu<avg*.82)scale=Math.max(mobile?.60:.72,scale-.04);else if(avg<17.5)scale=Math.min(1,scale+.02);lastChange=now}
  let rw=Math.max(1,Math.round(v.width*scale)),rh=Math.max(1,Math.round(v.height*scale));if(canvas.width!==rw||canvas.height!==rh)engine.setSize(rw,rh,true);
  let W=v.cw/v.scale,H=v.ch/v.scale,offset=H*.045,cx=v.cam.x,cy=-v.cam.y,d=5500;camera.orthoLeft=-W/2;camera.orthoRight=W/2;camera.orthoTop=H/2+offset;camera.orthoBottom=-H/2+offset;camera.position.set(cx-v.sa*v.cos*d,v.sin*d,-cy+v.ca*v.cos*d);camera.setTarget(new B.Vector3(cx,0,-cy));camera.getProjectionMatrix(true);
  if(waterTex){waterTex.uOffset=v.time*.023;waterTex.vOffset=v.time*.011}if(shadowGen&&frame%2===0){sun.position.set(v.cam.x-450,900,v.cam.y+350)}if(localLight){let e=v.effects?.[0];localLight.intensity=e?e.life*.75:0;if(e)localLight.position.set(e.x,26,e.y)}updateContacts(v.contacts||[]);updateEffects(v.effects||[]);updatePoses(v.poses||[]);updateRigs(v.heroes||[],v.time);updateRaw(data);engine.beginFrame();try{scene.render()}finally{engine.endFrame()}cpu=cpu*.9+(performance.now()-now)*.1;frame++;return true
 }
 async function prepare(w,templates,progress,specs){
  const tick=()=>new Promise(r=>setTimeout(r,0));
  progress(18,'Карта и текстуры');await tick();if(worldId!==w.id){let asset=await preparedTerrain(w);terrainSource=asset.source;setup(w,asset.canvas)}
  progress(35,'Модели и кадры анимации');await tick();
  for(let i=0;i<templates.length;i++){let t=templates[i];if(!poses.has(t.key))addPose(t.key,t.build());if(i%3===0||i===templates.length-1){progress(35+Math.round(48*(i+1)/templates.length),'GPU-модели '+(i+1)+' / '+templates.length);await tick()}}
  progress(83,'Подготовка скелетов героев');await tick();await prepareRigs(specs);progress(87,'Компиляция материалов и шейдеров');await tick();
  const first=poses.values().next().value;if(first){first.mesh.setEnabled(true);first.mesh.thinInstanceCount=1;try{await dynamic.material.forceCompilationAsync(first.mesh,{useInstances:true})}finally{first.mesh.setEnabled(false);first.mesh.thinInstanceCount=0}}
  const variants=new Map();for(let o of objects){if(!o.material)continue;let key=o.material.uniqueId+':'+!!o.hasThinInstances+':'+o.isVerticesDataPresent(K.ColorKind);if(!variants.has(key))variants.set(key,o)}await Promise.all([...variants.values()].map(o=>o.material.forceCompilationAsync(o,{useInstances:!!o.hasThinInstances})));await shadowMat.forceCompilationAsync(shadow,{useInstances:true});await fxMat.forceCompilationAsync(fxRing,{useInstances:true});
  await scene.whenReadyAsync();
  progress(97,'Буферы подготовлены');await tick();last=0;frame=0;samples=[];avg=mobile?22:16.7;
 }
 return {name:'Babylon.js',mobile,legacyUnits:true,cachedUnits:true,get riggedHeroes(){return rigEnabled},prepare,render,info(){return {engine:'Babylon.js '+B.Engine.Version,api:engine.isWebGPU?'WebGPU':'WebGL',riggedHeroes:rigEnabled?heroRigs.size:0,rigTriangles,fps:Math.round(1000/avg),scale:Math.round(scale*100),mobile,shadows:!!shadowGen,terrainSource,waterCount,p95:Math.round(p95*10)/10,cpu:Math.round(cpu*10)/10,gpuMs:instrumentation?Math.round(instrumentation.gpuFrameTimeCounter.average/1e5)/10:null,frameMs:Math.round(avg*10)/10,activeMeshes:scene.getActiveMeshes().length,quality:high?'high':'balanced',activeIndices:scene.getActiveIndices(),cachedModels:poses.size,instanceCount:poseCount,cachedGeometryMiB:Math.round(poseBytes/104857.6)/10,poseTriangles,rawTriangles}},dispose(){clearWorld();poses.clear();activePoses.clear();for(let r of heroRigs.values())r.dispose();heroRigs.clear();instrumentation?.dispose();shadowGen?.dispose();scene.dispose();engine.dispose()}};
}
async function createAsync(canvas){
 const B=window.BABYLON,p=new URLSearchParams(location.search);if(p.get('gpu')==='1'&&B.WebGPUEngine&&await B.WebGPUEngine.IsSupportedAsync){let e;try{e=new B.WebGPUEngine(canvas,{antialias:false,adaptToDeviceRatio:false});await e.initAsync();return create(canvas,e)}catch(err){console.warn('WebGPU initialization failed',err);e?.dispose();const replacement=canvas.cloneNode();canvas.replaceWith(replacement);return create(replacement)}}
 return create(canvas)
}
window.LCBabylon={create,createAsync};
