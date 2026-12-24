/* One light, disposable Babylon scene for the equipped Classic companion. */
import {createTalismanShowcase} from './classic-talisman-showcase.mjs?v=1783';
const animals=new Set(['fox','cat','owl','panda','polar','smile','shustrik','tigritsa','polosatik','buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok']);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export async function mountPetGallery(preview,{species,enabled,signal}){
 const canvas=preview.querySelector('canvas'),status=preview.querySelector('[data-pet-preview-status]');
 let engine=null,scene=null,rig=null,resize=null,visibility=null,timer=null;
 function release(){
  clearTimeout(timer);timer=null;
  resize?.disconnect();visibility?.disconnect();resize=visibility=null;
  rig?.dispose();rig=null;
  engine?.stopRenderLoop();scene?.dispose();engine?.dispose();scene=engine=null;
 }
 function mark(state,label){
  if(signal.aborted)return;
  preview.dataset.state=state;
  status.textContent=label;
  canvas.hidden=state!=='ready';
 }
 function fallback(label='3D недоступно · изображение модели'){
  release();mark('fallback',label);
 }
 if(signal.aborted)return;
 signal.addEventListener('abort',release,{once:true});
 if(!enabled){fallback('Режим 2D · изображение модели');return;}
 try{
  if(!animals.has(species))throw new Error('Unsupported pet');
  for(let i=0;i<48&&!signal.aborted&&!globalThis.BABYLON?.SceneLoader?.IsPluginForExtensionAvailable('.glb');i++)await delay(125);
  if(signal.aborted)return;
  const B=globalThis.BABYLON;if(!B?.SceneLoader?.IsPluginForExtensionAvailable('.glb'))throw new Error('Babylon GLB loader not ready');
  engine=new B.Engine(canvas,true,{alpha:true,stencil:false,adaptToDeviceRatio:false,preserveDrawingBuffer:false});
  scene=new B.Scene(engine);scene.clearColor=new B.Color4(0,0,0,0);
  scene.metadata={classicPetGallery:species};
  const V=B.Vector3;
  const baseYaw=species==='polosatik'?.93:.36;
  const camera=new B.ArcRotateCamera('pet-gallery-camera',baseYaw,1.36,['volchok','hohotala','persik','rychka','saharok'].includes(species)?74:48,new V(0,['volchok','hohotala','persik','rychka','saharok'].includes(species)?13:10,0),scene);
  camera.fov=.75;camera.minZ=.1;camera.maxZ=130;scene.activeCamera=camera;
  const key=new B.HemisphericLight('pet-gallery-key',new V(.28,1,.44),scene);
  key.intensity=1.22;key.groundColor=new B.Color3(.41,.36,.47);
  const rim=new B.DirectionalLight('pet-gallery-rim',new V(-.67,-.33,.48),scene);
  rim.intensity=.36;rim.diffuse=new B.Color3(.76,.86,1);
  const sceneRef=scene;
  const loaded=(async()=>{
   const mod=await (species==='fox'?import('./fox-prototype.mjs?v=172'):import('./classic-companion-rig.mjs?v=petroster1'));
   if(signal.aborted||sceneRef.isDisposed)return null;
   const pet=await (species==='fox'?mod.loadAnimatedFox(B,sceneRef,{lod1:true}):mod.loadCompanionRig(B,sceneRef,species,{lod1:species!=='panda'&&species!=='polar'&&species!=='smile'&&species!=='shustrik'&&species!=='tigritsa'&&species!=='polosatik'}));
   if(signal.aborted||sceneRef.isDisposed){if(!sceneRef.isDisposed)pet.dispose();return null;}
   return pet;
  })();
  rig=await Promise.race([loaded,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Pet model timed out')),18000);})]);
  clearTimeout(timer);timer=null;
  if(signal.aborted)return;
  if(!rig)throw new Error('Pet model not loaded');
  const pose={x:0,y:0,angle:0,scale:1,speed:0,state:'idle'};
  rig.update(pose,0);
  const seal=createTalismanShowcase(B,scene,preview.dataset.seal,{size:9});
  function updateSeal(t,reduced){if(!seal)return;const side=camera.getDirection(B.Axis.X);seal.update(side.x*10,15,side.z*10,t,reduced)}
  updateSeal(0,true);
  mark('ready','3D-модель');
  engine.resize();scene.render();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let inView=true,last=0,t=0,emote="",emoteAt=0;
  const fit=()=>{if(scene&&!signal.aborted){engine.resize();scene.render();}};
  resize=new ResizeObserver(fit);resize.observe(preview);
  if(typeof IntersectionObserver==='function'){
   visibility=new IntersectionObserver(([entry])=>{inView=!!entry?.isIntersecting;});
   visibility.observe(preview);
  }
  canvas.addEventListener('webglcontextlost',()=>fallback(),{once:true,signal});
  engine.runRenderLoop(()=>{
   const now=performance.now();
   if(!scene||signal.aborted||!inView||document.hidden||now-last<1000/24)return;
   const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
   if(reduced.matches)return;
   try{
    t+=dt;
    camera.alpha=baseYaw+Math.sin(t*.55)*.25;
    pose.state=species==='buran'?(t%16>13?'greet':t%16>10?'play-bow':t%16>7?'curious':t%16>4?'eat':'idle'):['oreshek','pushinka','volchok','hohotala','persik','rychka','saharok'].includes(species)?(t%12>9?'greet':t%12>6?'eat':t%12>3?'sniff':'idle'):species==='polosatik'?(t%13>10?'greet':t%13>4?'wash':'idle'):species==='tigritsa'?(t%12>8?'greet':t%12>4?'stretch':'idle'):species==='shustrik'?(t%12>8?'greet':t%12>4?'look':'idle'):species==='smile'?(t%11>8?'greet':t%11>4?'blossom':'idle'):species==='polar'?(t%11>8?'greet':t%11>4?'curious':'idle'):species==='panda'?(t%12>9?'greet':t%12>5?'bamboo':'idle'):t%9>6?(species==='cat'?'eat':species==='owl'?'look':'sit'):'idle';
    const wanted=preview.dataset.bondEmote||'',option=globalThis.ClassicPetBond?.catalog[species]?.find(e=>e.id===wanted),chosen=option&&rig.clips?.has(wanted)?wanted:'';
    if(emote!==wanted){emote=wanted;emoteAt=t;status.textContent=wanted?(chosen?'3D-модель · '+option.name:'Эмоция не найдена в модели'):'3D-модель';}
    const oneShot=['jump','wave','shy','offer','greet','call'].includes(chosen);
    if(oneShot){const g=rig.clips.get(chosen),duration=chosen==='jump'&&species==='fox'?.95:Math.max(.35,(g.to-g.from)/(g.targetedAnimations[0]?.animation.framePerSecond||30));pose.testClip=(t-emoteAt)%(duration+1.4)<duration?chosen:'idle'}
    else pose.testClip=chosen||null;
    rig.update(pose,t);updateSeal(t,false);
    preview.dataset.activeClip=rig.action||'';
    scene.render();
   }catch{fallback();}
  });
 }catch{if(!signal.aborted)fallback();}
}
