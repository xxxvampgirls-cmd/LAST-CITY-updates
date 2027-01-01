import './classic-companion-species.js?v=night1794';
import {floorContact} from './classic-feet.mjs?v=monster1';

// Vuena's CC0 sample supplies species-specific skins, skeletons and clips.
// Model files stay local; the active 3D pool only loads species actually used.
const modelFiles={cat:'cat.glb',owl:'owl.glb',panda:'panda.glb',polar:'polar.glb',smile:'smile.glb',shustrik:'shustrik.glb',tigritsa:'tigritsa.glb',polosatik:'polosatik.glb',buran:'buran.glb',oreshek:'oreshek.glb',hohotala:'hohotala.glb',volchok:'volchok.glb',pushinka:'pushinka.glb',persik:'persik.glb'};
const fitHeight={cat:20,owl:23,panda:25,polar:25,smile:23,shustrik:24,tigritsa:23,polosatik:22,buran:22,oreshek:20,hohotala:22,volchok:23,pushinka:20,persik:20};
// Buran is the measured repeated self-contained GLB (5 identical requests in
// the actual current match). Cache only verified original bytes for one scene,
// never an AssetContainer, skeleton, animation group or material instance.
const BURAN_BYTES=3866292,BURAN_SHA='5553e8b8ced276e1ab4adc787daee9e742563920224a72f4df635e02269e284c';
export function createBuranByteLoader({request=globalThis.fetch?.bind(globalThis),crypto=globalThis.crypto,createURL=b=>URL.createObjectURL(b),revokeURL=u=>URL.revokeObjectURL(u)}={}){
 const byScene=new WeakMap();
 return async function loadBuran(scene,path,load){
  if(!scene||scene.isDisposed||!request||!crypto?.subtle)return load(path,false);
  let record=byScene.get(scene);
  if(!record||record.path!==path){
   record={path,promise:null};
   record.promise=(async()=>{const r=await request(path);if(!r.ok)throw Error('Buran asset '+r.status);const b=await r.arrayBuffer();if(b.byteLength!==BURAN_BYTES)throw Error('Buran asset size mismatch');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==BURAN_SHA)throw Error('Buran asset identity mismatch');return new Blob([b],{type:'model/gltf-binary'});
   })().catch(e=>{if(byScene.get(scene)===record)byScene.delete(scene);throw e});
   byScene.set(scene,record);
   scene.onDisposeObservable?.addOnce(()=>{if(byScene.get(scene)===record)byScene.delete(scene)});
  }
  let url;try{const blob=await record.promise;if(scene.isDisposed)throw Error('companion scene disposed');url=createURL(blob);}catch(e){if(scene.isDisposed)throw e;return load(path,false);}
  try{return await load(url,true);}finally{revokeURL(url);}
 };
}
const loadBuranBytes=createBuranByteLoader();
// Separate opt-in for decoded resources. One detached, verified template per
// scene; individual skeletons, morph targets, materials and animation groups.
// Only immutable geometry and embedded texture data are borrowed from it.
const buranTemplates=new WeakMap();
async function loadParsedBuran(B,scene,path,direct){
 if(scene.isDisposed)return direct();
 let record=buranTemplates.get(scene);
 if(!record||record.path!==path){
  record={path,template:null,promise:null};
  record.promise=loadBuranBytes(scene,path,(url,verified)=>{
   if(!verified)throw Error('Buran template requires verified bytes');
   return B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');
  }).then(a=>{
   if(scene.isDisposed){a.dispose();throw Error('Buran template scene disposed');}
   record.template=a;return a;
  }).catch(e=>{if(buranTemplates.get(scene)===record)buranTemplates.delete(scene);throw e});
  buranTemplates.set(scene,record);
  scene.onDisposeObservable?.addOnce(()=>{
   if(buranTemplates.get(scene)===record)buranTemplates.delete(scene);
   record.template?.dispose();record.template=null;
  });
 }
 let entries,materials=[],textures=[];
 const cleanup=()=>{entries?.dispose();for(const m of materials)m.dispose(false,false);for(const t of textures)t.dispose();};
 try{
  const source=await record.promise;if(scene.isDisposed)throw Error('Buran template scene disposed');
  entries=source.instantiateModelsToScene(n=>n,true,{doNotInstantiate:true});
  const meshes=[...new Set(entries.rootNodes.flatMap(n=>[...(n.getTotalVertices?[n]:[]),...n.getChildMeshes(false)]))];
  materials=[...new Set(meshes.map(m=>m.material).filter(Boolean))].filter(m=>!source.materials.includes(m));
  // Babylon clones material texture wrappers; release only wrappers owned by
  // this instance, never the template or another live clone's wrapper.
  const sourceTextures=new Set([...source.textures,...source.materials.flatMap(m=>m.getActiveTextures())]);
  textures=[...new Set(materials.flatMap(m=>m.getActiveTextures()))].filter(t=>!sourceTextures.has(t));
  const originalMeshes=source.meshes.filter(m=>m.getTotalVertices());
  const clonedMeshes=meshes.filter(m=>m.getTotalVertices());
  if(entries.skeletons.length!==source.skeletons.length||entries.animationGroups.length!==source.animationGroups.length||
     clonedMeshes.length!==originalMeshes.length||clonedMeshes.some(m=>!m.skeleton||source.skeletons.includes(m.skeleton)||
       !m.material||source.materials.includes(m.material)||originalMeshes.some(a=>a.morphTargetManager&&a.morphTargetManager===m.morphTargetManager)))
   throw Error('Buran clone ownership mismatch');
  let disposed=false;
  return {meshes,rootNodes:entries.rootNodes,animationGroups:entries.animationGroups,addAllToScene(){},
    dispose(){if(disposed)return;disposed=true;cleanup();}};
 }catch(e){
  cleanup();
  if(scene.isDisposed)throw e;
  return direct();
 }
}
export async function loadCompanionRig(B,scene,species,{lod1=true}={}){
 const file=modelFiles[species];
 if(!file)throw new RangeError('Unknown companion model: '+species);
 const baseURL=new URL('./classic/companions/',import.meta.url).href;
 const direct=()=>B.SceneLoader.LoadAssetContainerAsync(baseURL,species==='oreshek'?file+'?v=ore1795':file,scene,undefined,species==='oreshek'?'.glb':undefined);
 const useBuranBytes=species==='buran'&&new URLSearchParams(globalThis.location?.search||'').get('companionByteCache')==='1';
 const useParsed=useBuranBytes&&new URLSearchParams(globalThis.location?.search||'').get('companionParsedCache')==='1';
 const a=await (useParsed?loadParsedBuran(B,scene,new URL(file,baseURL).href,direct):useBuranBytes?loadBuranBytes(scene,new URL(file,baseURL).href,(url,blob)=>blob?B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb'):direct()):direct());
 const root=new B.TransformNode('companion-'+species,scene),offset=new B.TransformNode('companion-offset-'+species,scene);
 try{
  a.addAllToScene();offset.parent=root;
  const V=B.Vector3;
  let min=new V(Infinity,Infinity,Infinity),max=new V(-Infinity,-Infinity,-Infinity);
  const lod=lod1&&a.meshes.some(m=>/LOD1/i.test(m.name)&&m.getTotalVertices())?'LOD1':'LOD0';
  let triangles=0;
  for(const m of a.meshes){
   if(!m.getTotalVertices())continue;
   if(!m.name.includes(lod)){m.setEnabled(false);continue;}
   m.computeWorldMatrix(true);m.isPickable=false;
   triangles+=m.getTotalIndices()/3;
   const b=m.getBoundingInfo().boundingBox;
   min=V.Minimize(min,b.minimumWorld);max=V.Maximize(max,b.maximumWorld);
  }
  if(!triangles||!(max.y-min.y>.001))throw new Error('Invalid companion LOD bounds');
  for(const n of a.rootNodes)n.parent=offset;
  offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);
  // The independent long-tail mesh must not shift the owner's body anchor.
  // Measured original Oreshek bind centers (same 20-unit fit and collision).
  if(species==='oreshek'&&a.meshes.some(m=>m.material?.name==='Oreshek — tail fur'))
    offset.position.z=lod==='LOD1'?.21468240022659302:.2163681983947754;

  const scale=fitHeight[species]/(max.y-min.y);
  const clips=new Map(a.animationGroups.map(g=>[g.name.toLowerCase(),g]));
  if(!clips.has('idle')||!clips.has('walk'))throw new Error('Missing companion skeleton clips');
  a.animationGroups.forEach(g=>g.stop());
  const targets=[...new Set(a.animationGroups.flatMap(g=>g.targetedAnimations.map(s=>s.target)))].filter(n=>n.rotationQuaternion&&n.position)
   .map(target=>({target,rotation:new B.Quaternion(),position:new V()}));
  const faceTargets=['buran','oreshek','hohotala','volchok','pushinka','persik'].includes(species)?a.meshes.filter(m=>m.morphTargetManager).flatMap(m=>Array.from({length:m.morphTargetManager.numTargets},(_,i)=>({target:m.morphTargetManager.getTarget(i),prev:0}))):[];
  root.setEnabled(false);
  // Only the three confirmed native clips penetrate the floor. Use the existing
  // bounded sole probe, retaining authored lift and all mesh/animation data.
  let terrain=null,center=0;
  const mesh=['panda','polar','smile','buran','oreshek','hohotala','volchok','pushinka','persik'].includes(species)&&a.meshes.find(m=>m.name.includes(lod)&&m.skeleton&&m.getTotalVertices());
  const contact=mesh?floorContact(mesh,root,(x,z)=>terrain(x,z)-center,3.5):null;
  let g=null,key,lastX,lastY,prev,yaw,elapsed=0,mix=1,phase=0,altitude=0;
  return {
   root,clips,triangles,get action(){return key},
   update(p,t,groundY,grounded=false){
    const dt=Math.max(0,Math.min(.12,t-(prev??t)));prev=t;
    const facing=Math.PI/2-(p.angle||0);yaw??=facing;
    yaw+=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))*(1-Math.exp(-dt*14));
    root.rotation.y=yaw;
    const k=p.scale||1;root.scaling.setAll(scale*k);
    const wanted=globalThis.ClassicCompanionSpecies.clip(species,p);
    const next=clips.get(wanted)||clips.get('idle');
    const moving=!p.testClip&&(wanted==='walk'||wanted==='run'||wanted==='trot'||wanted==='fly'&&p.speed>3&&!p.summon);
    const authored={volchok:[.28/.65,.35/.31],pushinka:[.22/.65,.29/.31],persik:[.25/.65,.32/.31]}[species];
    const stride=(authored?authored[wanted==='run'?1:0]*scale:species==='hohotala'?(wanted==='run'?7.665:3.853):species==='buran'?(wanted==='run'?13.1:wanted==='trot'?9.4:8.4):species==='oreshek'?(wanted==='run'?15.894:wanted==='trot'?8.292:3.732):species==='polosatik'?(wanted==='run'?22:14):species==='tigritsa'?(wanted==='run'?24:16):species==='shustrik'?(wanted==='run'?20:14):species==='smile'?(wanted==='run'?18:12):species==='polar'?(wanted==='run'?22:15):species==='panda'?(wanted==='run'?19:13):wanted==='fly'?41:wanted==='run'?23:12)*k;
    const dist=Math.hypot(p.x-(lastX??p.x),p.y-(lastY??p.y));
    lastX=p.x;lastY=p.y;
    if(moving&&dist<40)phase=(phase+dist/stride)%1;
    if(g!==next){
     mix=g?0:1;
     if(g){for(const n of targets){n.rotation.copyFrom(n.target.rotationQuaternion);n.position.copyFrom(n.target.position);}for(const n of faceTargets)n.prev=n.target.influence;}
     g?.stop();g=next;key=g.name.toLowerCase();elapsed=0;
     g.start(false,1,g.from,g.to);g.pause();
    }else elapsed+=dt;
    const duration=Math.max(.08,(g.to-g.from)/(g.targetedAnimations[0]?.animation.framePerSecond||30));
    const oneShot=(species==='hohotala'&&['greet','laugh','howl','bark','help_owner'].includes(key))||['attack','jump','wave','shy','offer','greet'].includes(key)||['buran','oreshek','hohotala','volchok','pushinka','persik'].includes(species)&&['victory','wake','howl','bark','surprise','laugh','play_bow','stretch','help_owner','dodge_left','dodge_right','accelerate','brake','death'].includes(key);
    const cycle=moving?phase:oneShot?Math.min(elapsed/duration,1):(elapsed/duration)%1;
    g.goToFrame(g.from+(g.to-g.from)*cycle);
    if(mix<1){
     mix=Math.min(1,mix+dt/.16);const b=mix*mix*(3-2*mix);
     for(const n of targets){
      B.Quaternion.SlerpToRef(n.rotation,n.target.rotationQuaternion,b,n.target.rotationQuaternion);
      V.LerpToRef(n.position,n.target.position,b,n.target.position);
     }
     for(const n of faceTargets)n.target.influence=n.prev+(n.target.influence-n.prev)*b;
    }
    for(const n of faceTargets)if(n.target.name==='MouthOpen'||n.target.name==='MouthClearance')n.target.influence=0;
    const lift=key==='fly'?11*k:0;
    altitude+=(lift-altitude)*(1-Math.exp(-dt*8));
    if(key!=='fly'&&altitude<.03)altitude=0;
    root.position.set(p.x,altitude,p.y);root.setEnabled(true);
    if(grounded&&contact&&groundY&&key!=='fly'){
     terrain=groundY;center=terrain(p.x,p.y);
     contact();root.position.y=Math.max(altitude,root.position.y);
    }
   },
   hide(){root.setEnabled(false);g?.stop();g=null;prev=yaw=lastX=lastY=undefined;elapsed=phase=altitude=0;},
   dispose(){a.dispose();root.dispose();}
  };
 }catch(e){a.dispose();root.dispose();throw e;}
}
