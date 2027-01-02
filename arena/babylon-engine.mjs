import {livingNightPalette} from './living-night-palette.mjs?v=1';
import {premiumCombatFlag,next6SakuraFlag} from './premium-combat-profile.mjs?v=1';
import {installPremiumSakuraTrail,preparePremiumTrail} from './premium-sakura-blade.mjs?v=2';
import {installPhoneShaderOwners} from './phone-shader-owners.mjs?v=1';
import {createHeroCameraBinding} from './hero-camera-binding.mjs?v=1';
import {ONI_CAMERA_MANIFEST} from './mayk-camera-manifest.mjs';
import {inspectHeroLampOwners} from './hero-lamp-owners.mjs?v=1';
import {createWestBridgeLampPilot} from './west-bridge-lamp.mjs?v=1';
import {createMinionLighting} from './minion-lit.mjs?v=2';
import {inspectLightingOwners} from './lighting-owner-audit.mjs?v=1';
import {createLateOwnerLifecycle} from './late-owner-life.mjs?v=2';
import {createKickoffOwnerWarmup,warmKickoffOwner,createKickoffLifecycleDriver,eligibleKickoff} from './kickoff-exact-owner.mjs?v=1';
import {warmExactPerspectiveOwners} from './shader-owner-warmup.mjs?v=046102-owner1';
import {createStableFarFog,stableFogScope} from './stable-fog.mjs?v=0468-fog1';
import {observeShaderCompile,createStartupStageTrace} from './classic-render-detail.mjs?v=0467detail1';
import {makeRenderCategoryProbe,summarizeRenderCategories} from './render-category-probe.mjs';
import {replaceFortLabelTexture} from './fort-label-texture-attribution.mjs';
import {createShadowInstanceClip} from './classic-shadow-instance-clip.mjs?v=lab04610';
import {compactRimIndices} from './coin-rim-lod.mjs?v=1';
import {pavilionShell,staticPavilionMaterial} from './tower-pavilion-shell.mjs?v=1';
import {premiumTowerEaves,premiumPavilionMaterial} from './premium-pavilion.mjs?v=1';
import {premiumTowerCrown,compactCrownPart} from './premium-pavilion-c.mjs?v=1';
import {createNatureLocalContrast} from './nature-local-contrast.mjs?v=1';
import {natureNightSample,createNatureMoon} from './nature-night.mjs?v=nature2-4';
import {cinematicNightBalancedSample as cinematicNightSample} from './nature-night-cinematic.mjs?v=1';
import {retainPbrEffects,warmPbrVariants,warmTowerShardVariants} from './classic-shader-retention.mjs?v=046102-owner1';
import {distanceView,distantLandmarks,mergeFortForms} from './third-distant-landmarks.mjs?v=1';
import {createThirdHorizon} from './classic-third-horizon.mjs?v=2-nature4';
import {iceSnowDriftMesh,iceRenderHeight,iceTreeSnowSites} from './ice-snowdrift-art.mjs?v=8';
import {composeWinterField} from './ice-surface.mjs?v=frost8';
import {createSnowTracks} from './classic-snow-tracks.mjs?v=direction6';
import {energyQuarryOn} from './classic-energy-quarry.mjs?v=1';
import {addTanukiScoutFinish} from "./classic-tanuki-scout.mjs?v=1";
import {addLavaIncandescence} from './classic-lava-material.mjs?v=1';
import {addEnergyIncandescence} from './classic-energy-incandescence.mjs?v=1';
import {loadForestOathMobile,addForestOathFinish} from './classic-forest-oath.mjs?v=1';
import {createPoseBatches,createJungleDebrisPool,sampleJungleFragments,stepJungleFragmentContact} from './classic-pose-batch.mjs?v=minion-ground1';
import {neoMode,neoPad} from './classic-neo-tokyo.mjs?v=5';
import {reactorOn} from './classic-plasma-reactor.mjs?v=1';
import {foundryOn} from './classic-cyberwolf-foundry.mjs?v=1';
import {scarabRuinsOn} from './classic-scarab-ruins.mjs?v=1';
import {sanctuaryOn} from './classic-lord-sanctuary.mjs?v=sakura-world1';
import {fortressPlan,fortressOn} from './classic-fortress.mjs?v=1';
import {cloudPixel,CLOUD_HEIGHT,summitCliffs} from './ice-summit-art.mjs?v=2';
import {iceCitadelPlan} from './ice-citadel-art.mjs?v=shrine3';
import {isOreBeetle,makeOreBeetleDeath} from './classic-ore-beetle-view.mjs?v=1';
import {guardianCastVisual,guardianLabelHeight} from './classic-guardian-view.mjs?v=1';
import {isEnergyGolem,energyGolemClip,energyGolemPhase,ENERGY_GOLEM_HEIGHT,ENERGY_GOLEM_STRIDE} from './classic-energy-golem-view.mjs?v=1';
import {createNightHuntView} from './classic-night-hunt-view.mjs?v=ground-contact1780-preflight1810';
import {createCyberwolfView} from './classic-cyberwolf-view.mjs?v=boss-contact1781';
import {loadClassicSakura} from './classic-native-hero.mjs?v=marrow1725';
import {loadClassicHeroAsset} from './classic-compact-heroes.mjs?v=tanuki-scout1';
import {loadCachedMatchHero} from './classic-match-hero-cache.mjs?v=1803';
import {final04Enabled,final04LOD,prepareFinal04,beginRevive,reviveAction,playMonsterFX,stopMonsterFX} from './classic-final04-assets.mjs?v=1';
import {CLASSIC_JUNGLE_TYPES,JUNGLE_PACK_RANGE,fetchJungleRange,unpackJungleMember,jungleArchiveFallback,withJungleArchiveBudget} from './classic-jungle-loading.mjs?v=deadline1';
import {createLivingCampArchitecture,livingCampStyle,livingCampPerimeter} from './classic-living-camps.mjs?v=ice1799';
import {createCyberwolfAudio} from './classic-cyberwolf-audio.mjs?v=classic-mix1';
window.createCyberwolfAudio=createCyberwolfAudio;
import {createCastContext,updateCastContext} from './classic-cast-context.mjs?v=living1';
window.ClassicCastContext={createCastContext,updateCastContext};
import {makeClassicWeapon,supportClassicGrip,installClassicWeaponTrail,classicGripOffset,LAVA_FOCUS_MOUNT} from './classic-weapon-kit.mjs?v=jade-sickle1-lava-focus1';
import {createFoxRenderer} from './classic-fox-render.mjs?v=ore1795';
import {makeBushLifeVisual} from './classic-bush-life-render.mjs?v=1';
import {bindFeet,floorContact} from './classic-feet.mjs?v=classic-motion-living1';
import {deathVisual,makeCorpseContact} from './classic-hero-death.mjs?v=1';
import {loadLibrary,loadFinal04MaykLibrary,bindCast,playCast,impactDelay} from './classic-motion.mjs?v=character-package1';
window.classicImpactDelay=impactDelay;
import {loadClassicRonin} from './classic-ronin.mjs?v=137';
import {createClassicWorld} from './classic-world.mjs?v=living-night1';
import {dayNightAt} from './classic-day-night.mjs?v=1';
window.ClassicDayNight=Object.freeze({sample:dayNightAt});

import {createPaintKit} from './paint-engine.mjs?v=100';
import {loadReferenceHero} from './ftm-reference.mjs?v=100';
import {createAtmosphere} from './atmosphere.mjs?v=living-combat1';
import {makeStudioMaterials} from './studio-materials.mjs?v=91';
import {makeRoninPrototype} from './ronin-prototype.mjs?v=101';
import {makeFoxPrototype,loadAnimatedFox} from './fox-prototype.mjs?v=fox-shelter1';
import {makeHeroRig} from './hero-rig.mjs?v=living1';
import {terrainCanvas} from './terrain-canvas.mjs?v=frost8';
import {preparedTerrain} from './asset-cache.mjs?v=frost8';
import {createWorldArt} from './world-art.mjs?v=ice-land5';
// The simulation retains its existing world coordinates. Babylon is the actual renderer;
// the old environment kit supplies CPU-side mesh and instance data during migration.
function create(canvas,providedEngine=null){
 const B=window.BABYLON;if(!B)throw Error('Babylon.js not loaded');
 const mobile=matchMedia('(pointer:coarse)').matches||/Android|iPhone|iPad/i.test(navigator.userAgent);
 const settings=new URLSearchParams(location.search),painted=!['classic','studio'].includes(settings.get('art')),high=settings.get('quality')==='high',fast=settings.get('quality')==='performance',debug=settings.get('debug')==='1';const engine=providedEngine||new B.Engine(canvas,false,{preserveDrawingBuffer:false,stencil:false,adaptToDeviceRatio:false,powerPreference:'high-performance'},false);
 const scene=new B.Scene(engine);
 const phoneOwnersEnabled=settings.get('phoneShaderOwners')==='1';let phoneOwnerTrace=null;const stopPhoneOwners=()=>{phoneOwnerTrace?.dispose();phoneOwnerTrace=null;};if(phoneOwnersEnabled)scene.onDisposeObservable.addOnce(stopPhoneOwners);
 const ownerLife=createLateOwnerLifecycle(scene,{enabled:settings.get('lateOwnerLife')==='1'||settings.get('kickoffOwnerWarmup')==='1'});
 const kickoffOwnerWarmup=createKickoffOwnerWarmup({enabled:settings.get('kickoffOwnerWarmup')==='1',attempt:(mesh,row)=>warmKickoffOwner(B,scene,camera,shaderRetention,mesh,row)});
 if(kickoffOwnerWarmup)scene.onDisposeObservable.addOnce(()=>kickoffOwnerWarmup.close());
 const ownerLifeDriver=createKickoffLifecycleDriver(ownerLife,kickoffOwnerWarmup,settings.get('lateOwnerLife')==='1');
 let categoryProbe=settings.get('framebench')==='1'&&settings.get('renderCategories')==='1'?makeRenderCategoryProbe(()=>engine._drawCalls?.current):null,categoryShadowMap=null;
 let bushInsect=null,shaderRetention=null,thirdHorizon=null,shaderOwnerWarmupReport=null;
 const distantBaseMeshes=new Map();let distantBaseMaterial=null,farViewStats=null;
 if(engine.isWebGPU&&settings.get('compat')!=='1')engine.compatibilityMode=false;
 
 const meter=new B.SceneInstrumentation(scene);
 let calls=0,meanFPS=0;const instrumentation=debug&&!engine.isWebGPU&&B.EngineInstrumentation?new B.EngineInstrumentation(engine):null;if(instrumentation)instrumentation.captureGPUFrameTime=true;scene.useRightHandedSystem=true;scene.clearColor=new B.Color4(.31,.43,.45,1);scene.fogMode=B.Scene.FOGMODE_NONE;const stableFog=settings.get('stableFog')==='1'?createStableFarFog(scene,{none:B.Scene.FOGMODE_NONE,linear:B.Scene.FOGMODE_LINEAR}):null;const stableFogFor=w=>stableFogScope({optIn:true,map:w.index,farview:settings.get('farview')==='1',thirdPersonEnabled:settings.get('thirdperson')!=='0',fortress:fortressOn(w.index,settings),size:w.size});scene.imageProcessingConfiguration.contrast=1.19;scene.imageProcessingConfiguration.exposure=1.02;scene.skipPointerMovePicking=true;scene.skipPointerDownPicking=true;scene.skipPointerUpPicking=true;
 const camera=new B.FreeCamera('MOBA camera',new B.Vector3(0,0,100),scene);camera.upVector=new B.Vector3(0,1,0);camera.mode=B.Camera.ORTHOGRAPHIC_CAMERA;camera.minZ=1;camera.maxZ=13000;scene.activeCamera=camera;
 const hemi=new B.HemisphericLight('sky',new B.Vector3(0,1,0),scene);hemi.intensity=.49;hemi.diffuse=new B.Color3(.92,.96,1);hemi.groundColor=new B.Color3(.35,.43,.36);
 const sun=new B.DirectionalLight('sun',new B.Vector3(.45,-.9,.35),scene);sun.diffuse=new B.Color3(1,.92,.80);sun.intensity=1.18;
 let ice=null,snowTracks=null,snowTrackCount=0,lastSnowTrackTime=0;const classic=createClassicWorld({B,scene,hemi,sun,mobile,fast,high});
 const originalHeight=classic.height,originalMinion=classic.minionSurfaceAt;
 classic.height=(x,y)=>ice?ice.surface(x,y):originalHeight(x,y);classic.minionSurfaceAt=(x,y,e)=>ice?ice.surface:originalMinion(x,y,e);
 const originalTerrainActive=Object.getOwnPropertyDescriptor(classic,"terrainActive").get;Object.defineProperty(classic,"terrainActive",{get:()=>!!ice||originalTerrainActive.call(classic)});
 let previewSakuraMap=false,natureNightEnabled=settings.get('nature2')==='1'&&settings.get('natureNight')!=='0', natureMoon=null,fortArt=null,fortArtModule=null;
 window.engine2FortArtInfo=()=>fortArt?{ready:true,texture:fortArt.trim.getSize(),emission:fortArt.emission.level}:null;
 window.engine2NightSwitch=on=>{natureNightEnabled=Boolean(on);lastSkyKey='';};
 window.engine2NightInfo=()=>natureMoon?.info()||null;
 let natureHeroFill=settings.get('natureHeroFill')!=='0';window.engine2HeroFillSwitch=on=>{natureHeroFill=Boolean(on)};window.engine2HeroFillInfo=()=>natureContrast.info();
 let cinematicNight=settings.get('cinematicNight')==='1'; window.engine2CinematicNightSwitch=on=>{cinematicNight=Boolean(on);lastSkyKey='';};
 let lastSkyKey='',skySample=null,mapLampMaterial=null,mapLampBatch=null,mapWindowMaterial=null,cloudSeaMat=null,cloudSeaTex=null,cloudMistTex=null;
 function skyFor(w,v){
  if((w.index!==0&&!ice)||settings.get('legacyWorld')==='1'){lastSkyKey='';skySample=null;return null;}
  const mode=window.classicHUD?.dayNight||'dynamic',cycle=((v.time%480)+480)%480;
  const slot=mode!=='dynamic'?0:cycle>=70&&cycle<=220?'day':cycle>=370&&cycle<=430?'night':Math.floor(v.time*12);
  const key=w.id+':'+mode+':'+slot;
  if(key!==lastSkyKey){
   let q=(cinematicNight?cinematicNightSample:natureNightSample)(dayNightAt(v.time,mode),w.index===0&&natureNightEnabled&&settings.get('nature2')==='1');if(w.index===0&&settings.get('livingNightPalette')==='1')q=livingNightPalette(q);lastSkyKey=key;skySample=q;
   if(w.index!==0){const tint=[[1,1,1],[.84,.95,1],[1,.91,.78],[.94,.98,1],[.95,1,.88]][w.index]||[1,1,1];q.hemiColor=q.hemiColor.map((c,i)=>c*tint[i]);q.sunColor=q.sunColor.map((c,i)=>c*tint[i]);q.hemiIntensity=Math.max(.68,q.hemiIntensity);}
   if(fortArt)fortArt.emission.level=.06+.70*(q.audioNight||0);
   hemi.diffuse.set(...q.hemiColor);hemi.groundColor.set(...q.ground);hemi.intensity=q.hemiIntensity;
   sun.diffuse.set(...q.sunColor);sun.direction.set(...q.sunDirection);sun.intensity=q.sunIntensity;
   scene.clearColor.set(...q.sky,1);
   if(cloudSeaTex)cloudSeaTex.level=1-.42*q.lamp;if(cloudMistTex)cloudMistTex.level=1-.42*q.lamp;if(mapLampMaterial){mapLampMaterial.emissiveColor.set(.95*q.lamp,.73*q.lamp,.30*q.lamp);mapLampBatch.setEnabled(q.lamp>.10);}if(mapWindowMaterial)mapWindowMaterial.emissiveColor.set(.85*q.lamp,.49*q.lamp,.16*q.lamp);
  }
  return skySample;
 }
 const campArt=createLivingCampArchitecture(B,scene,{height:classic.height,sanctuary:w=>sanctuaryOn(w,settings),scarab:w=>scarabRuinsOn(w,settings),foundry:w=>foundryOn(w,settings),reactor:w=>reactorOn(w,settings),reactorNormals:w=>w.index===0&&settings.get('nature2')==='1',quarryPalette:w=>w.index===0&&settings.get('nature2')==='1'&&settings.get('natureComposition')==='1',quarry:w=>energyQuarryOn(w,settings),sanctuaryTrim:w=>w.index===0&&settings.get('nature2')==='1'?fortArt:null,reactorEmission:()=>classic.mineralGlowTexture?.()});
 const campOutlines=new WeakMap();
 scene.onDisposeObservable.addOnce(()=>campArt.dispose());
 const nightHuntView=createNightHuntView(B,scene,(x,y)=>classic.height(x,y),()=>shadowGen);
 const wolfView=createCyberwolfView(B,scene,(x,y)=>classic.height(x,y)),scarabView=createCyberwolfView(B,scene,(x,y)=>classic.height(x,y),'scarab'),lordView=createCyberwolfView(B,scene,(x,y)=>classic.height(x,y),'lord'),plasmaView=createCyberwolfView(B,scene,(x,y)=>classic.height(x,y),'plasmabeast'),droneView=createCyberwolfView(B,scene,classic.height,'hunterdrone');
 const pulseEnabled=settings.get('nextControls')==='1'&&settings.get('phase3')==='1';
 const cineLight=settings.get('phase8')!=='0';
 const groundPulse=pulseEnabled&&settings.get('phase4')==='1';
 const castColors=pulseEnabled?['#ff94b3','#75eaff','#ffbe65','#bbfa80','#ffc651','#c8a3ff','#fc76df','#6affdc','#64baff','#ff8451'].map(hex=>B.Color3.FromHexString(hex)):null;
 let shadowGen=null,localLight=null,sakuraExtraShadow=false,sakuraExtraShadowUltra=false,sakuraExtraLight=false,sakuraPresetActive=false,sakuraPresetShadows=false,sakuraPresetUltra=false,sakuraPresetTier='Low';
 const heroCastOwners=new WeakMap();let heroCastScale=.86;
 function configureHeroCast(generator){
  const gl=B.Effect.ShadersStore, wg=B.ShaderStore.ShadersStoreWGSL,name='classicShortHeroShadow';
  const vertex=gl.shadowMapVertexShader;
  const declaration='uniform vec4 classicHeroCast;\n';
  const transform='if (classicHeroCast.y < 0.999) { float h=worldPos.y-classicHeroCast.x; float w=1.0+clamp(h/48.0,0.0,1.0)*0.10; worldPos.xz=(worldPos.xz-classicHeroCast.zw)*w+classicHeroCast.zw; worldPos.y=classicHeroCast.x+h*classicHeroCast.y; }';
  gl[name+'VertexShader']=declaration+vertex.replace('vec4 worldPos=finalWorld*vec4(positionUpdated,1.0);','vec4 worldPos=finalWorld*vec4(positionUpdated,1.0);'+transform);
  gl[name+'PixelShader']=gl.shadowMapPixelShader;
  if(wg?.shadowMapVertexShader){
   wg[name+'VertexShader']='uniform classicHeroCast: vec4f;\n'+wg.shadowMapVertexShader.replace('var worldPos: vec4f=finalWorld* vec4f(positionUpdated,1.0);','var worldPos: vec4f=finalWorld* vec4f(positionUpdated,1.0); if (uniforms.classicHeroCast.y < 0.999) { let h=worldPos.y-uniforms.classicHeroCast.x; let w=1.0+clamp(h/48.0,0.0,1.0)*0.10; worldPos=vec4f((worldPos.x-uniforms.classicHeroCast.z)*w+uniforms.classicHeroCast.z,uniforms.classicHeroCast.x+h*uniforms.classicHeroCast.y,(worldPos.z-uniforms.classicHeroCast.w)*w+uniforms.classicHeroCast.w,worldPos.w); }');
   wg[name+'PixelShader']=wg.shadowMapPixelShader;
  }
  generator.customShaderOptions={shaderName:name,uniforms:['classicHeroCast']};
  let owner=null;
  generator.onBeforeShadowMapRenderMeshObservable.add(mesh=>owner=heroCastOwners.get(mesh)||null);
  generator.onBeforeShadowMapRenderObservable.add(effect=>{
   const p=sakuraPresetActive&&sakuraPresetShadows&&owner?.getAbsolutePosition?.();
   if(p)effect.setFloat4('classicHeroCast',classic.height(p.x,p.z),heroCastScale,p.x,p.z);
   else effect.setFloat4('classicHeroCast',0,1,0,0);
  });
 }
 function makeShadowGenerator(ultra=false){sun.shadowFrustumSize=1250;sun.shadowMinZ=1;sun.shadowMaxZ=2500;sun.autoUpdateExtends=false;const size=ultra&&!mobile&&engine.getCaps().maxTextureSize>=2048?2048:1024;const generator=new B.ShadowGenerator(size,sun);generator.usePercentageCloserFiltering=true;generator.bias=.001;generator.normalBias=.04;generator.getShadowMap().refreshRate=ultra?1:2;configureHeroCast(generator);return generator}
 try{if(!painted&&high&&settings.get('shadows')!=='off'&&B.ShadowGenerator){shadowGen=makeShadowGenerator()}if(!painted&&high){localLight=new B.PointLight('ability-light',new B.Vector3(0,40,0),scene);localLight.diffuse=new B.Color3(.4,.7,1);localLight.range=160;localLight.intensity=0}}catch(e){console.warn('Optional lighting',e);shadowGen?.dispose();shadowGen=null}
 // The fixed orthographic light clips these casters even if they are submitted.
 // Keep animated/instanced meshes and a margin around the clip edges for PCF.
 const shadowBoundsSafe=new WeakSet(),shadowVisible=[],shadowInstanceClip=createShadowInstanceClip(B,scene);
 let sakuraShadowClipEnabled=false;scene.onDisposeObservable.addOnce(()=>shadowInstanceClip.clear());
 function installShadowCulling(){
 if(categoryProbe&&shadowGen&&!engine.isWebGPU){
  const map=shadowGen.getShadowMap();
  if(map&&map!==categoryShadowMap&&map.onBeforeRenderObservable&&map.onAfterRenderObservable){
   map.onBeforeRenderObservable.add(()=>categoryProbe?.shadowBegin());map.onAfterRenderObservable.add(()=>categoryProbe?.shadowEnd());categoryShadowMap=map;
  }
 }
 if(shadowGen&&!engine.isWebGPU){
  shadowGen.getShadowMap().getCustomRenderList=(_face,list,count)=>{
   if(frame<2){shadowInstanceClip.begin(false);return null}
   const m=shadowGen.getTransformMatrix().m;
   if(m[3]||m[7]||m[11]||m[15]!==1){shadowInstanceClip.begin(false);return null}
   shadowInstanceClip.begin(sakuraShadowClipEnabled&&camera.mode===B.Camera.PERSPECTIVE_CAMERA&&scene.shadowsEnabled);
   shadowVisible.length=0;
   const outside=(c,e,i)=>Math.abs(c.x*m[i]+c.y*m[i+4]+c.z*m[i+8]+m[i+12])>
    1+(e.x+24)*Math.abs(m[i])+(e.y+24)*Math.abs(m[i+4])+(e.z+24)*Math.abs(m[i+8]);
   for(let i=0;i<count;i++){
    const mesh=list[i];
    if(mesh.hasThinInstances){const clipped=shadowInstanceClip.select(mesh,m);if(clipped)shadowVisible.push(clipped);continue}
    if(!shadowBoundsSafe.has(mesh)||mesh.skeleton||mesh.morphTargetManager||mesh.hasThinInstances||mesh.hasInstances){shadowVisible.push(mesh);continue}
    mesh.computeWorldMatrix();
    const box=mesh.getBoundingInfo().boundingBox;
    if(!outside(box.centerWorld,box.extendSizeWorld,0)&&!outside(box.centerWorld,box.extendSizeWorld,1))shadowVisible.push(mesh);
   }
   return shadowVisible;
  };
 }}
 installShadowCulling();
 const color=(hex)=>B.Color3.FromHexString(hex);
 function material(name,col,lit=true){const m=new B.StandardMaterial(name,scene);m.diffuseColor=color(col);m.specularColor=new B.Color3(.10,.10,.10);m.specularPower=28;m.backFaceCulling=false;if(!lit){m.disableLighting=true;m.emissiveColor=color(col)}return m}
 let terrainSource='generated',waterTex=null,waterCount=0,worldBatches=0,worldInstances=0;let materialsByColor=new Map(),objects=[],mats=[],textures=[],worldId=null,frame=0,last=0,avg=mobile?22:16.7,scale=fast?.68:mobile?.78:1,lastChange=0,cpu=0,samples=[],p95=0,p99=0,fps1low=0;
 const paint=painted?createPaintKit(B,scene):null;
 const dynamic=new B.Mesh('battle-batch',scene);dynamic.alwaysSelectAsActiveMesh=true;dynamic.isPickable=false;dynamic.material=paint?paint.material('painted-battle'):material('battle-colors','#ffffff');dynamic.useVertexColors=true;dynamic.setEnabled(false);
 const minionLighting=settings.get('minionLit')==='1'?createMinionLighting(B,scene,camera,dynamic.material,{neutralPigment:settings.get('minionNeutralPigment')==='1',textureRequested:settings.get('minionTexture')==='1'}):null;
 const rubbleLighting=settings.get('towerRubbleLit')==='1'?createMinionLighting(B,scene,camera,dynamic.material,{poseKind:'tower-wreck'}):null;
 const lampPilotRequested=settings.get('westBridgeLampPilot')==='1';let lampPilot=null,lampPilotStatus={active:false,reason:'disabled'};
 const heroLampRequested=settings.get('heroLampPilot')==='1';let heroLampStatus={active:false,reason:'disabled'};
 if(settings.get('lightingAudit')==='1'){const capture=()=>inspectLightingOwners(scene);window.captureLightingOwners=capture;scene.onDisposeObservable.addOnce(()=>{if(window.captureLightingOwners===capture)delete window.captureLightingOwners;});}
 let capacity=0,bufP,bufN,bufC;const poses=new Map();let poseBytes=0,poseCount=0,poseTriangles=0,rawTriangles=0;
 const K=B.VertexBuffer;const studio=settings.get('art')==='studio'&&B.PBRMaterial?makeStudioMaterials(B,scene):null;
 let post=null,sakuraExtraPost=false;
 function enablePost(){try{if(!post&&B.DefaultRenderingPipeline){post=new B.DefaultRenderingPipeline('cinematic',false,scene,[camera]);post.fxaaEnabled=true;post.bloomEnabled=true;post.bloomThreshold=.82;post.bloomWeight=.18;post.bloomKernel=32;post.imageProcessingEnabled=true;post.imageProcessing.contrast=1.12;post.imageProcessing.exposure=1.04;post.imageProcessing.vignetteEnabled=true;post.imageProcessing.vignetteWeight=.55}}catch(e){console.warn('Post effects unavailable',e);post?.dispose();post=null}}
 if(high&&!painted)enablePost();
 const atmosphere=createAtmosphere(B,scene,mobile,fast);
 const heroRigs=new Map();const prototype=settings.get('prototype')==='1';let fox=null;let roninGLB=null,roninAttempt=false;let rigEnabled=false,rigTriangles=0,referenceHero=null,referenceStatus='off';const rigMaterial=paint?paint.material('painted-hero','#ffffff','ceramic'):studio?studio.material('hero-armor','#ffffff','ceramic'):material('hero-armor','#ffffff');if(!studio&&!paint){rigMaterial.specularColor=new B.Color3(.21,.22,.24);rigMaterial.specularPower=54;}
 const armorTex=new B.DynamicTexture('armor-surface',128,scene,true);let ag=armorTex.getContext();ag.fillStyle='#f5f5f5';ag.fillRect(0,0,128,128);for(let i=0;i<128;i++){ag.fillStyle=i%7===0?'rgba(38,42,45,.14)':'rgba(75,78,82,.025)';ag.fillRect(i,0,1,128)}for(let i=0;i<128;i+=16){ag.fillStyle='rgba(65,70,75,.07)';ag.fillRect(0,i,128,1)}armorTex.update(false);armorTex.wrapU=armorTex.wrapV=B.Texture.WRAP_ADDRESSMODE;if(studio)rigMaterial.albedoTexture=armorTex;else if(!paint)rigMaterial.diffuseTexture=armorTex;
 function writeRaw(data,P,N,C){
  const count=data.length/6;
  for(let i=0;i<count;i+=3){
   for(let j=0;j<3;j++){let src=(i+(j===0?0:j===1?2:1))*6,d=(i+j)*3,k=(i+j)*4;P[d]=data[src];P[d+1]=data[src+2];P[d+2]=data[src+1];C[k]=Math.min(1,Math.max(0,data[src+3]));C[k+1]=Math.min(1,Math.max(0,data[src+4]));C[k+2]=Math.min(1,Math.max(0,data[src+5]));C[k+3]=1}
   let a=i*3,b=a+3,c=a+6,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz)||1;
   for(let j=0;j<3;j++){N[a+j*3]=nx/L;N[a+j*3+1]=ny/L;N[a+j*3+2]=nz/L}
  }
  if(paint)paint.shade(N,P.subarray(0,count*3),C);
 }
 function addPose(key,data){
 if(poses.has(key))return;
 if(!data?.length||data.length%18)throw Error('Invalid geometry '+key);
 let count=data.length/6,P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*4);writeRaw(data,P,N,C);
 let mesh=new B.Mesh('cached-'+key,scene),vd=new B.VertexData();vd.positions=P;vd.normals=N;vd.colors=C;vd.indices=count<65536?Uint16Array.from({length:count},(_,i)=>i):Uint32Array.from({length:count},(_,i)=>i);
 vd.applyToMesh(mesh,false);mesh.material=dynamic.material;mesh.useVertexColors=true;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix();
 let matrices=new Float32Array(32*16);mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceCount=0;mesh.setEnabled(false);
 // Cache the low sole envelope once per baked robot pose, not per minion or frame.
 let sole=null;
 if(/^m[01]:/.test(key)){
  const starts=[-1,-1,-1,-1,-1,-1,-1,-1],scores=new Float32Array(8).fill(-Infinity);
  for(let i=0;i<P.length;i+=3){
   const x=P[i],y=P[i+1],z=P[i+2];if(y<-.01||y>1.35)continue;
   for(let d=0;d<8;d++){
    const q=([x,z,-x,-z,(x+z)*.7071,(z-x)*.7071,(-x-z)*.7071,(x-z)*.7071][d])*.28-y;
    if(q>scores[d]){starts[d]=i;scores[d]=q}
   }
  }
  const a=[...new Set(starts)].filter(i=>i>=0);if(a.length)sole=Float32Array.from(a.flatMap(i=>[P[i],P[i+1],P[i+2]]));
 }
 poses.set(key,{mesh,matrices,count:0,triangles:count/3,sole});poseBytes+=P.byteLength+N.byteLength+C.byteLength+vd.indices.byteLength+matrices.byteLength+(sole?.byteLength||0)
 }
 async function prepareRigs(specs){if(rigEnabled||!specs?.length||settings.get('rig')==='off')return;
 try{for(let spec of specs){let id=spec.side*5+spec.i,rig=(prototype?makeRoninPrototype:makeHeroRig)(B,scene,spec,rigMaterial);if(paint){let mesh=rig.mesh,p=mesh.getVerticesData(K.PositionKind),n=mesh.getVerticesData(K.NormalKind),c=mesh.getVerticesData(K.ColorKind);let colors=paint.shade(n,p,c);if(prototype){for(let i=0;i<colors.length;i+=4){let l=colors[i]*.22+colors[i+1]*.70+colors[i+2]*.08;for(let j=0;j<3;j++)colors[i+j]=Math.max(0,Math.min(1,(colors[i+j]-l)*1.25+(l-.43)*1.16+.43))}}mesh.setVerticesData(K.ColorKind,colors,false);if(!fast)paint.outline(mesh,prototype?.85:.55)}heroRigs.set(id,rig)}
 const first=heroRigs.values().next().value;first.mesh.setEnabled(true);await rigMaterial.forceCompilationAsync(first.mesh);first.hide();try{fox=await loadAnimatedFox(B,scene)}catch(e){console.warn('Animated fox unavailable',e);fox=makeFoxPrototype(B,scene)}rigEnabled=true;if(shadowGen)for(let rig of heroRigs.values()){rig.mesh.receiveShadows=true;if(sakuraPresetActive){heroCastOwners.set(rig.mesh,rig.mesh);shadowGen.addShadowCaster(rig.mesh,false)}else shadowGen.addShadowCaster(rig.mesh,false)}
 }catch(e){console.warn('Rig cache fallback',e);for(let r of heroRigs.values())r.dispose();heroRigs.clear();rigEnabled=false}}
 function disableRigs(){fox?.hide();referenceHero?.hide();roninGLB?.hide();rigEnabled=false;rigTriangles=0;for(let r of heroRigs.values()){if(shadowGen)shadowGen.removeShadowCaster(r.mesh,false);r.hide()}}
 // First-pass geometry-derived humanoid skin; authored clips remain preferred.
 const customHeroes=new Map(),natureContrast=createNatureLocalContrast();let customAttempt=false;
 const heroCoverAlpha=settings.get('heroCoverAlpha')==='1';const heroCameraBinding=settings.get('heroCameraBinding')==='1'?createHeroCameraBinding(B,scene,camera,{retention:()=>shaderRetention,coverAlpha:heroCoverAlpha}):null;
 const oniCoverBinding=settings.get('productionPreview')==='1'&&settings.get('oniCoverAlpha')==='1'?createHeroCameraBinding(B,scene,camera,{manifest:ONI_CAMERA_MANIFEST,retention:()=>shaderRetention,coverAlpha:true,ownerLocal:true}):null;
 if(settings.get('heroLampAudit')==='1'){const capture=id=>inspectHeroLampOwners(scene,customHeroes,id);window.captureHeroLampOwners=capture;scene.onDisposeObservable.addOnce(()=>{if(window.captureHeroLampOwners===capture)delete window.captureHeroLampOwners;});}
 function syncNativeHeroCasters(u){if(!shadowGen||!u)return;for(const m of [...u.a.meshes,...(u.weapon?.mesh?[u.weapon.mesh]:[])])if(m.getTotalVertices?.()>0){if(sakuraPresetActive){heroCastOwners.set(m,u.root);shadowGen.addShadowCaster(m,false)}else if(heroCastOwners.has(m)){shadowGen.removeShadowCaster(m,false);heroCastOwners.delete(m)}}}
 function mountCastWeapon(model,id){
  const scaleByID={2:.53,3:.66,4:.58,5:.66,6:.58,7:.61,8:LAVA_FOCUS_MOUNT.scale,9:.62};
  const rig=model.rigs[0];
  if(!rig||!scaleByID[id])return null; // Keep Mayk's existing two-hand axe and legacy Ronin.
  const mesh=model.a.meshes.find(m=>m.skeleton===rig.sk),hand=rig.bones.find(b=>b.name===(id===3?'hand-1':'hand1'));
  if(!mesh||!hand)return null;
  const turn=[0,id===3?Math.PI/2:-Math.PI/2,0];
  const weapon=makeClassicWeapon(B,scene,{side:Math.floor(id/5),i:id%5},
   {heroMesh:mesh,handBone:hand,material:rigMaterial,scale:scaleByID[id]/rig.unit,rotation:turn,offset:classicGripOffset(id,rig.unit)});
  const grip=id===5||id===6?supportClassicGrip(B,scene,weapon,rig,mesh,id):null;
  const trace=[5,6,7].includes(id)?installClassicWeaponTrail(B,scene,weapon,mesh):null;
  return {...weapon,update(h){weapon.update(h);grip?.(h);trace?.(h)}};
 }
 async function prepareCustomHeroes(w){if(customAttempt)return;customAttempt=true;try{const files={0:'sakura-native',...(window.axeNinja?{1:'mayk'}:{}),2:'magnific_image-to-3d_WD4HkERcXe',3:'voron',4:'iskra',5:'oni',6:'zhbec',7:'nexia',8:'magnific_image-to-3d_lJQ0Xsfgv9',9:'krayn'};const missing=()=>Object.entries(files).filter(([id])=>!customHeroes.has(+id));const loadOne=async ([id,file])=>{if(scene.isDisposed)return;let a,root,finalMayk=false,maykBank=null;try{const compact=mobile&&settings.get('classicHeroAssets')!=='original';const loadHeroFile=path=>loadCachedMatchHero(path,(url,blob)=>B.SceneLoader.LoadAssetContainerAsync(blob?'':'./',url,scene,undefined,'.glb'));const loadDefault=()=>loadClassicHeroAsset(file,compact,loadHeroFile);if(+id===1&&final04Enabled(w.index,settings.get('final04'))){try{maykBank=await loadFinal04MaykLibrary();a=await loadHeroFile('classic-final04/mayk-'+(compact?'mobile':'desktop')+'.glb?v=1');finalMayk=true}catch(e){a?.dispose();a=null;maykBank=null;console.warn('Final04 MAYK fallback:',e)}}if(!a)a=+id===0?await loadClassicSakura(B,scene):+id===2&&compact?await loadForestOathMobile(B,scene,loadDefault):await loadDefault();addForestOathFinish(B,scene,a,+id);addTanukiScoutFinish(B,scene,a,+id);addLavaIncandescence(B,scene,a,+id);addEnergyIncandescence(B,scene,a,+id);a.addAllToScene();root=new B.TransformNode('custom-hero-'+id,scene);const offset=new B.TransformNode('custom-offset-'+id,scene);offset.parent=root;let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity),tri=0;for(const m of a.meshes){if(!m.getTotalVertices())continue;m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;if(+id!==0||!m.name.includes('SakuraGlaive')){min=B.Vector3.Minimize(min,b.minimumWorld);max=B.Vector3.Maximize(max,b.maximumWorld);}tri+=m.getTotalIndices()/3;m.isPickable=false}if(!Number.isFinite(min.y)||max.y-min.y<.001)throw Error('bounds');const rigs=a.animationGroups.length?[]:bindCast(B,scene,a,min,max,finalMayk?maykBank:await loadLibrary(),file);for(const n of a.rootNodes)n.parent=offset;offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);root.scaling.setAll(48/(max.y-min.y));a.animationGroups.forEach(g=>g.stop());root.setEnabled(false);const u={a,root,offset,tri,rigs,active:null,finalMayk,premiumMotion:settings.get('premiumCharacters')==='1'};
 try{u.weapon=mountCastWeapon(u,+id);if(u.weapon)root.onDisposeObservable.addOnce(()=>u.weapon.dispose());}catch(e){console.warn("Classic prop was skipped",id,e)}
 if(+id===0){
  const find=name=>a.transformNodes.find(n=>n.name===name);
  // Preserve the approved native idle/glaive pose: only a gentle neck/head glance.
  const lookNodes=['Neck','Head'].map(n=>find(n)||a.skeletons.flatMap(s=>s.bones).find(b=>b.name===n)?.getTransformNode()).filter(n=>n?.rotationQuaternion);
  const originalLook=lookNodes.map(()=>new B.Quaternion()),deltaLook=new B.Quaternion();
  let looking=false;
  const lookBefore=scene.onBeforeRenderObservable.add(()=>{
   if(!root.isEnabled()||!u.nativeHabit||!lookNodes.length)return;
   const phase=u.nativeHabit.phase,w=Math.sin(Math.PI*phase)**2;
   for(let i=0;i<lookNodes.length;i++){const n=lookNodes[i];originalLook[i].copyFrom(n.rotationQuaternion);B.Quaternion.RotationYawPitchRollToRef(Math.sin(phase*Math.PI*2)*.14*w,.19*w,.065*w,deltaLook);n.rotationQuaternion.copyFrom(originalLook[i].multiply(deltaLook));}
   looking=true;
  });
  const lookAfter=scene.onAfterRenderObservable.add(()=>{if(looking){for(let i=0;i<lookNodes.length;i++)lookNodes[i].rotationQuaternion.copyFrom(originalLook[i]);looking=false;}});
  root.onDisposeObservable.addOnce(()=>{scene.onBeforeRenderObservable.remove(lookBefore);scene.onAfterRenderObservable.remove(lookAfter);});

  const top=find('GlaiveTip'),base=find('GlaiveHeel'),blade=a.meshes.find(m=>m.name.includes('SakuraGlaive')&&m.getTotalVertices());
  if(top&&base&&blade){
   const weapon={mesh:blade,spec:{id:'sakura',accent:'#ff8dc0'},endpoints:{top,base}};
   if(premiumCombatFlag(settings,'premiumSakuraBlade')){
     const trail=installPremiumSakuraTrail(B,scene,weapon,root);
     if(await preparePremiumTrail(trail,4000))u.nativeTrail=trail;
     else if(!scene.isDisposed&&!root.isDisposed())u.nativeTrail=installClassicWeaponTrail(B,scene,weapon,root);
   }else u.nativeTrail=installClassicWeaponTrail(B,scene,weapon,root);
  }
 }
 const m=a.meshes.find(m=>m.skeleton && (+id!==0||!m.name.includes('SakuraGlaive')));
 if(m){
  const plant=floorContact(m,root,(x,z)=>classic.height(x,z),1.8);
  let corpse=null;const obs=scene.onBeforeRenderObservable.add(()=>{if(!u.visible)return;if(Number.isFinite(u.deathAge)){corpse??=makeCorpseContact(a.meshes.filter(q=>q.skeleton&&q.getTotalVertices()&&(+id!==0||!q.name.includes('SakuraGlaive'))),root,(x,z)=>classic.height(x,z),settings.get('deathAudit')==='1');u.deathContact=corpse(u.deathAge)}else if(u.loop)plant()});
  root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));
 }
 syncNativeHeroCasters(u);customHeroes.set(+id,u)}catch(e){a?.dispose();root?.dispose();console.warn('Hero fallback',file,e)}};await Promise.all(missing().map(loadOne));if(!scene.isDisposed&&missing().length){await new Promise(resolve=>setTimeout(resolve,450));if(!scene.isDisposed)await Promise.all(missing().map(loadOne));}}finally{customAttempt=false}}
 function stealthMeshVisibility(u,meshes,alpha){
  alpha=Number.isFinite(alpha)?alpha:1;if(u.stealthAlpha===alpha)return;
  if(!u.stealthParts){if(alpha===1){u.stealthAlpha=1;return;}u.stealthParts=[...new Set(meshes)].filter(m=>m?.getTotalVertices?.()>0).map(m=>[m,m.visibility]);}
  for(const [m,v] of u.stealthParts)m.visibility=v*alpha;u.stealthAlpha=alpha;if(alpha===1)u.stealthParts=null;
 }
 function customHeroUpdate(u,h,t,deathOn){u.deathAge=deathOn&&h.dead?Math.max(0,h.deathAge||0):null;if(u.deathAge===null)u.deathContact=null;u.root.position.set(h.x,classic.height(h.x,h.y),h.y);playCast(u,h,t,(x,z)=>classic.height(x,z));u.weapon?.update(h);u.nativeTrail?.(h,t);const alpha=(h.stealthAlpha??1)*(u.deathAge===null?1:deathVisual(u.deathAge).alpha);if(u.stealthAlpha!==alpha)stealthMeshVisibility(u,[...u.root.getChildMeshes(),...u.a.meshes,...(u.weapon?.mesh?[u.weapon.mesh]:[])],alpha)}
 function updateRigs(list,time,deathOn=false){referenceHero?.hide();if(previewSakuraMap&&settings.get('nature2')==='1')natureContrast.prepare(customHeroes);// Suspend off-screen animation groups once per visibility transition.
 for(const [id,u] of customHeroes){
  const visible=rigEnabled&&list?.some(h=>h.id===id);
  if(visible===u.visible)continue;
  u.visible=visible;u.root.setEnabled(!!visible);
  if(!visible){natureContrast.update(id,null,0,false);u.active?.pause();u.previous?.pause()}
  else{u.active?.restart();u.previous?.restart();u.x=u.y=u.time=undefined}
 }
 if(!rigEnabled){roninGLB?.hide();return;}let roninSeen=false;let seen=new Set();rigTriangles=0;for(let h of list||[]){if(roninGLB&&h.id===1&&!customHeroes.has(1)){roninSeen=true;roninGLB.update(h,classic.height(h.x,h.y));rigTriangles+=roninGLB.triangles;continue}const custom=customHeroes.get(h.id);if(custom){customHeroUpdate(custom,h,time,deathOn);if(heroCoverAlpha&&h.id===1)heroCameraBinding?.syncCoverAlpha(h);if(h.id===3)oniCoverBinding?.syncCoverAlpha(h);natureContrast.update(h.id,h,skySample?.moonStrength,previewSakuraMap&&natureHeroFill&&natureNightEnabled&&settings.get('nature2')==='1');rigTriangles+=custom.tri;continue}if(referenceHero&&h.player){referenceHero.update(h,time);rigTriangles+=4898;continue}let r=heroRigs.get(h.id);if(!r)continue;r.update(h,time,(x,z)=>classic.height(x,z));if(r.stealthAlpha!==(h.stealthAlpha??1))stealthMeshVisibility(r,[r.mesh,...r.mesh.getChildMeshes()],h.stealthAlpha??1);seen.add(h.id);rigTriangles+=r.triangles}if(!roninSeen)roninGLB?.hide();for(let [id,r] of heroRigs)if(!seen.has(id))r.hide()}
 const updatePoseBatches=createPoseBatches(poses,(x,y)=>classic.height(x,y),extra=>poseBytes+=extra);
 function updatePoses(entries){
  const totals=updatePoseBatches(entries);
  poseCount=totals.count;poseTriangles=totals.triangles;
 }
 function staticRaw(data,lit=false){if(!data.length)return;let count=data.length/6,P=new Float32Array(count*3),N=new Float32Array(count*3),C=new Float32Array(count*4);writeRaw(data,P,N,C);if(ice)for(let i=0;i<P.length;i+=3)P[i+1]+=ice.land(P[i],P[i+2]);let m=new B.Mesh('static-world',scene),vd=new B.VertexData();vd.positions=P;vd.normals=N;vd.colors=C;vd.indices=Uint32Array.from({length:count},(_,i)=>i);vd.applyToMesh(m);if(lit){const mat=material("static-map-lit","#ffffff");mat.specularColor.set(.04,.04,.04);m.material=mat;m.useVertexColors=true;mats.push(mat)}else m.material=dynamic.material;m.isPickable=false;objects.push(m)}
 function updateRaw(data){let count=data.length/6;rawTriangles=count/3;dynamic.setEnabled(count>0);if(!count)return;
  if(capacity<count){capacity=Math.max(1024,Math.ceil(count*1.25/3)*3);bufP=new Float32Array(capacity*3);bufN=new Float32Array(capacity*3);bufC=new Float32Array(capacity*4);writeRaw(data,bufP,bufN,bufC);dynamic.setVerticesData(K.PositionKind,bufP,true);dynamic.setVerticesData(K.NormalKind,bufN,true);dynamic.setVerticesData(K.ColorKind,bufC,true);dynamic.setIndices(Uint32Array.from({length:capacity},(_,i)=>i),capacity);dynamic.alwaysSelectAsActiveMesh=true;
  }else{writeRaw(data,bufP,bufN,bufC);dynamic.geometry.updateVerticesDataDirectly(K.PositionKind,bufP.subarray(0,count*3),0);dynamic.geometry.updateVerticesDataDirectly(K.NormalKind,bufN.subarray(0,count*3),0);dynamic.geometry.updateVerticesDataDirectly(K.ColorKind,bufC.subarray(0,count*4),0)}
  if(dynamic.subMeshes[0]){dynamic.subMeshes[0].indexCount=count;dynamic.subMeshes[0].verticesCount=count}
 }
 function plane(name,x0,y0,x1,y1,z,mat){let mesh=new B.Mesh(name,scene),v=new B.VertexData();v.positions=[x0,z,-y0,x1,z,-y0,x1,z,-y1,x0,z,-y1];v.indices=[0,2,1,0,3,2];v.normals=[0,1,0,0,1,0,0,1,0,0,1,0];v.uvs=[0,0,1,0,1,1,0,1];v.applyToMesh(mesh);mesh.material=mat;mesh.isPickable=false;objects.push(mesh);return mesh}

 // GLB scenery library: retain procedural fallback for any failed asset.
 const sceneryLibrary=new Map(),sceneryFailures=new Set();let sceneryPlaced=0,sceneryRoots=[];
 const sceneryFiles=["Buildings/Temple1.glb","Buildings/Temple2.glb","Buildings/House1.glb","Buildings/House2.glb","Buildings/Forge1.glb","Stone/Peak1.glb","Stone/Peak2.glb","Stone/Crag1.glb","Props/Lantern.glb","Props/Banner.glb","Trees/Bamboo1.glb","Trees/Bamboo2.glb","Ruins/Temple1_Ruin.glb"];
 async function prepareScenery(w){
  const files=w?.ice?["Ruins/House1_Ruin.glb","Walls/StoneRuin.glb"]:sceneryFiles;
  await Promise.all(files.map(async path=>{if(sceneryLibrary.has(path)||sceneryFailures.has(path))return;try{
   const folder='./assets/world/'+path.slice(0,path.lastIndexOf('/')+1),file=path.split('/').pop();
   const container=await B.SceneLoader.LoadAssetContainerAsync(folder,file,scene);
   if(scene.isDisposed){container.dispose();return}
   sceneryLibrary.set(path,container);
  }catch(e){sceneryFailures.add(path);console.warn('Scenery GLB fallback',path,e)}}));
 }
 function placeScenery(path,z,height,rotation,strictFootprint=false){
  const asset=sceneryLibrary.get(path);if(!asset)return false;
  let root,entries;
  try{
   entries=asset.instantiateModelsToScene(n=>'scenery-'+n,false,{doNotInstantiate:false});
   root=new B.TransformNode('scenery-root',scene);
   for(const node of entries.rootNodes)node.parent=root;
   root.computeWorldMatrix(true);
   const bounds=root.getHierarchyBoundingVectors(true),span=bounds.max.subtract(bounds.min);
   if(!Number.isFinite(span.y)||span.y<.0001)throw Error('Invalid GLB bounds');
   const scale=Math.min(height/span.y,z.r*1.85/(strictFootprint?Math.max(Math.hypot(span.x,span.z),.001):Math.max(span.x,span.z,.001)));
   root.scaling.setAll(scale);
   const pivot=new B.TransformNode('scenery-site',scene);root.parent=pivot;
   root.position.set(-(bounds.min.x+bounds.max.x)*.5*scale,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*.5*scale);
   pivot.position.set(z.x,ice?ice.land(z.x,z.y):0,z.y);pivot.rotation.y=rotation;
   for(const mesh of root.getChildMeshes()){mesh.isPickable=false;mesh.receiveShadows=!!shadowGen;if(shadowGen)shadowGen.addShadowCaster(mesh,false)}
   sceneryRoots.push({root:pivot,entries});sceneryPlaced++;return true;
  }catch(e){root?.dispose();for(const n of entries?.rootNodes||[])n.dispose();console.warn('Scenery placement fallback',path,e);return false}
 }
 function sceneryWorld(w){
 if(w.ice){const rocks=w.rocks.filter(z=>{const k=Math.abs(Math.round(z.x+z.y));return z.iceCave||z.iceGarden||z.iceCrag||k%11!==0||!placeScenery(k%2?"Ruins/House1_Ruin.glb":"Walls/StoneRuin.glb",z,z.r*2.1,k*.618,true)});return {...w,rocks};}
 if(w.index!==0&&w.index!==4)return w;
 const rocks=w.rocks.filter((z,i)=>{const k=Math.abs(Math.round(z.x+z.y));if(k%5<3)return true;
 const choices=w.index===4?['Ruins/Temple1_Ruin.glb','Stone/Crag1.glb']:['Buildings/Temple1.glb','Buildings/Temple2.glb','Buildings/House1.glb','Buildings/House2.glb','Buildings/Forge1.glb'];
 return !placeScenery(choices[i%choices.length],z,z.r*2.4,(k%4)*Math.PI/2)});
 const S=w.size;
 for(let side=0;side<4;side++)for(let i=0;i<Math.ceil(S/240);i++){
 const t=120+i*240,d=190+(i%3)*35,x=side===0?-d:side===1?S+d:t,y=side===2?-d:side===3?S+d:t;
 placeScenery('Stone/Peak'+(1+i%2)+'.glb',{x,y,r:125},180+i%3*45,i*.73);
 }
 for(let i=0;i<w.bush.length;i++){const z=w.bush[i];if(i%2===0)placeScenery('Trees/Bamboo'+(1+i%2)+'.glb',{x:z.x+z.r*.35,y:z.y,r:z.r*.32},z.r*1.1,i*.62);}
 for(const z of [...w.camps,...w.bosses])for(let i=0;i<4;i++){let a=i*Math.PI/2+.785,d=z.kind==='camp'?46:83;placeScenery(i%2?'Props/Lantern.glb':'Props/Banner.glb',{x:z.x+Math.cos(a)*d,y:z.y+Math.sin(a)*d,r:8},18,a);}
 return {...w,rocks};
 }

 function clearWorld(){for(const mesh of distantBaseMeshes.values())mesh.dispose(false,false);distantBaseMeshes.clear();distantBaseMaterial?.dispose(false,false);distantBaseMaterial=null;farViewStats=null;sakuraShadowClipEnabled=false;shadowInstanceClip.clear();natureContrast.reset();iceLandscapeInfo=null;iceDriftInfo=null;winterAppliedAtlas=null;winterSharedTextures.clear();snowTracks?.dispose();snowTracks=null;snowTrackCount=0;if(shadowGen)for(const u of customHeroes.values())for(const m of [...u.a.meshes,...(u.weapon?.mesh?[u.weapon.mesh]:[])])if(heroCastOwners.has(m)){shadowGen.removeShadowCaster(m,false);heroCastOwners.delete(m)}heroShadow?.setEnabled(false);if(skySample){hemi.groundColor.set(.39,.43,.46);hemi.intensity=.74;sun.direction.set(.45,-.9,.35);sun.intensity=.82;}lastSkyKey='';skySample=null;mapWindowMaterial=mapLampMaterial=mapLampBatch=cloudSeaMat=cloudSeaTex=cloudMistTex=null;if(shadowGen)for(const m of classic.shadowCasters())shadowGen.removeShadowCaster(m,false);if(settings.get('resetCampLifecycle')==='1')campArt.clear();classic.clear();
 for(const m of [...towerModels.values()].reverse()){
   m.fragments?.dispose(false,false);
   if(shadowGen)shadowGen.removeShadowCaster(m.root,true);
   if(!m.base&&fortTemplates.get(0)!==m&&fortTemplates.get(1)!==m){
     m.crystal.dispose();m.label.material.dispose(false,true);m.root.dispose(false,false)
   }else m.root.dispose(false,true);
 }
 towerModels.clear();fortTemplates.clear();natureTowerTiles.clear();for(const item of sceneryRoots){for(const a of item.entries.animationGroups||[])a.dispose();for(const sk of item.entries.skeletons||[])sk.dispose();item.root.dispose()}sceneryRoots=[];sceneryPlaced=0;waterTex=null;waterCount=0;worldBatches=worldInstances=0;if(shadowGen)shadowGen.getShadowMap().renderList=[];materialsByColor.clear();for(let o of objects)o.dispose();for(let m of mats)m.dispose();for(let t of textures)t.dispose();objects=[];mats=[];textures=[];fortArt?.dispose();fortArt=null}
 function axes(a){let out=new Float32Array(a.length);for(let i=0;i<a.length;i+=3){out[i]=a[i];out[i+1]=a[i+2];out[i+2]=-a[i+1]}return out}
 function matrices(a,count){let out=new Float32Array(count*16),p=[0,2,1,3],s=[1,1,-1,1];for(let k=0;k<count;k++)for(let j=0;j<4;j++)for(let i=0;i<4;i++)out[k*16+j*4+i]=s[i]*s[j]*a[k*16+p[j]*4+p[i]];return out}
async function loadTowerKit(){
 const res=await fetch('./kenney_tower-defense-kit.zip');if(!res.ok)throw Error('Tower kit '+res.status);const buf=await res.arrayBuffer(),d=new DataView(buf),u=new Uint8Array(buf);let end=buf.byteLength-22;while(end>=0&&d.getUint32(end,true)!==0x06054b50)end--;if(end<0)throw Error('ZIP missing');let p=d.getUint32(end+16,true),files=[];for(let j=0;j<d.getUint16(end+10,true);j++){let n=d.getUint16(p+28,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+n));files.push({name,p});p+=46+n+d.getUint16(p+30,true)+d.getUint16(p+32,true)}
 const pick=name=>{let f=files.find(f=>f.name.endsWith('/'+name+'.glb'));if(!f)throw Error('Missing Kenney model '+name);return f};
 async function extract(f){let p=f.p,o=d.getUint32(p+42,true),start=o+30+d.getUint16(o+26,true)+d.getUint16(o+28,true),bytes=u.slice(start,start+d.getUint32(p+20,true));if(d.getUint16(p+10,true)===8)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());return bytes}
 async function load(f){let bytes=await extract(f),dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),len=dv.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));for(let im of j.images||[]){if(!im.uri||im.uri.startsWith('data:'))continue;let name=im.uri.split('/').pop().toLowerCase(),entry=files.find(x=>x.name.toLowerCase().endsWith('/'+name));if(!entry)throw Error('Missing texture '+im.uri);let raw=await extract(entry),str='';for(let k=0;k<raw.length;k+=8192)str+=String.fromCharCode(...raw.subarray(k,k+8192));im.uri='data:image/'+(/\.jpe?g$/i.test(name)?'jpeg':'png')+';base64,'+btoa(str)}let enc=new TextEncoder().encode(JSON.stringify(j)),pad=(enc.length+3)&~3,tail=bytes.subarray(20+len),out=new Uint8Array(20+pad+tail.length),od=new DataView(out.buffer);out.set(bytes.subarray(0,12));od.setUint32(8,out.length,true);od.setUint32(12,pad,true);od.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+pad);out.set(enc,20);out.set(tail,20+pad);let url=URL.createObjectURL(new Blob([out],{type:'model/gltf-binary'}));try{return await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb')}finally{URL.revokeObjectURL(url)}}
 return {tower:await load(pick('tower-round-build-d')),base:await load(pick('tower-square-build-f')),weapon:await load(pick('weapon-cannon'))};
 }
 let towerKit=null,towerAttempt=false,towerModels=new Map();window.LCTowerStatus='pending';
 const natureTowerTiles=new Map();
 function applyNatureTowerPalette(m,n,team){
  if(!previewSakuraMap||!fortArt||settings.get('nature2')!=='1'||settings.get('natureTowerArt')==='0')return false;
  const palette={stone:[.67,.66,.62,2],edge:[.77,.72,.61,2],dark:team?[.42,.28,.26,1]:[.31,.42,.42,1],team:team?[.77,.31,.26,0]:[.31,.53,.75,0],trim:[.72,.58,.38,3]},v=palette[n];if(!v)return false;
  let t=natureTowerTiles.get(v[3]);if(!t){t=fortArt.trim.clone();t.name='Nature tower trim '+v[3];t.uScale=.476;t.vScale=.476;t.uOffset=(v[3]%2)*.5+.012;t.vOffset=Math.floor(v[3]/2)*.5+.012;natureTowerTiles.set(v[3],t);textures.push(t)}
  m.diffuseTexture=t;m.diffuseColor.set(v[0],v[1],v[2]);m.specularColor.set(.045,.045,.045);m.specularPower=22;return true;
 }
 function originalFort(key,team,base){
 const root=new B.TransformNode(key,scene),pivot=new B.TransformNode(key+'turret',scene);pivot.parent=root;
 const mat=(n,c,e=0)=>{let m=new B.StandardMaterial(key+n,scene);m.diffuseColor=B.Color3.FromHexString(c);m.emissiveColor=m.diffuseColor.scale(e*.55);m.specularColor=new B.Color3(.22,.22,.22);m.specularPower=48;if(!e&&!base&&applyNatureTowerPalette(m,n,team))return m;if(!e){let tex=new B.DynamicTexture(key+n+'painted',256,scene,true),ctx=tex.getContext();ctx.scale(.5,.5);ctx.fillStyle=c;ctx.fillRect(0,0,512,512);let seed=17;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}let grad=ctx.createLinearGradient(0,0,0,512);grad.addColorStop(0,'rgba(255,245,218,.24)');grad.addColorStop(.35,'rgba(255,255,255,.03)');grad.addColorStop(1,'rgba(10,20,32,.12)');ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);for(let y=0;y<512;y+=128){ctx.fillStyle='rgba(15,24,35,.27)';ctx.fillRect(0,y,256,5);ctx.fillStyle='rgba(255,240,211,.35)';ctx.fillRect(0,y+5,256,3);for(let x=16;x<512;x+=96){ctx.fillStyle='rgba(10,20,30,.55)';ctx.beginPath();ctx.arc(x,y+17,5,0,7);ctx.fill();ctx.fillStyle='rgba(255,245,220,.5)';ctx.fillRect(x-2,y+14,4,2)}}for(let i=0;i<110;i++){let x=rand()*256,y=rand()*256;ctx.strokeStyle='rgba(230,220,195,.17)';ctx.lineWidth=1+rand()*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4+rand()*18,y-2-rand()*4);ctx.stroke()}for(let i=0;i<35;i++){let x=rand()*256,y=rand()*256,r=8+rand()*35,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(24,31,40,.13)');g.addColorStop(1,'rgba(24,31,40,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}tex.update();tex.anisotropicFilteringLevel=8;m.diffuseTexture=tex;m.diffuseColor=B.Color3.White()}return m};
 const stone=mat('stone',team===0?(base?'#9bc8d9':'#327eae'):(base?'#e5a59a':'#bd5146')),edge=mat('edge',base?'#fff0cf':'#e0cba1'),dark=mat('dark',team===0?(base?'#779eb8':'#24465f'):(base?'#bd8581':'#713b3c')),trim=mat('trim','#e8b95b'),flag=mat('team',team===0?'#25b9df':'#f16c50'),energy=mat('energy',team===0?'#78f2ff':'#ffad72',.8);
 if(base){for(const m of [stone,edge,dark,trim,flag]){m.emissiveColor=new B.Color3(.13,.13,.13);m.specularColor=new B.Color3(.12,.12,.12)}}
 const k=base?2.25:1;
 const pavilionProfile=previewSakuraMap&&!base&&fortArt&&settings.get('nature2')==='1'?settings.get('towerPavilion'):'off';
 const pavilionMats={stone,edge,dark,trim,team:flag};
 const pavilionStatic=(name,m)=>{const key=Object.entries(pavilionMats).find(([,v])=>v===m)?.[0];const standard=staticPavilionMaterial(name,key,['P','Q'].includes(pavilionProfile)?'B':pavilionProfile);return pavilionMats[pavilionProfile==='P'?premiumPavilionMaterial(name,standard):pavilionProfile==='Q'&&name==='belt'?'trim':standard]||m};

 function soften(o,w,h,d,r){let p=o.getVerticesData(B.VertexBuffer.PositionKind),norm=o.getVerticesData(B.VertexBuffer.NormalKind);for(let i=0;i<p.length;i+=3){let x=p[i],y=p[i+1],z=p[i+2],cx=Math.max(-w/2+r,Math.min(w/2-r,x)),cy=Math.max(-h/2+r,Math.min(h/2-r,y)),cz=Math.max(-d/2+r,Math.min(d/2-r,z)),dx=x-cx,dy=y-cy,dz=z-cz,l=Math.hypot(dx,dy,dz);if(l>1e-6){p[i]=cx+r*dx/l;p[i+1]=cy+r*dy/l;p[i+2]=cz+r*dz/l;norm[i]=dx/l;norm[i+1]=dy/l;norm[i+2]=dz/l}}o.setVerticesData(B.VertexBuffer.PositionKind,p);o.setVerticesData(B.VertexBuffer.NormalKind,norm);return o}
 function cyl(n,y,h,d1,d2,m,parent=root,x=0,z=0){let o;if(pavilionProfile==='Q'&&n==='turretCap'){const q=premiumTowerCrown(h*k,d1*k,d2*k);const part=(suffix,indices,material)=>{const mesh=new B.Mesh(key+n+suffix,scene),data=new B.VertexData();Object.assign(data,compactCrownPart(q,indices));data.applyToMesh(mesh);mesh.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;mesh.parent=parent;mesh.position.set(x*k,y*k,z*k);mesh.material=material;return mesh;};o=part('',q.roofIndices,flag);part('EaveTrim',q.trimIndices,trim);return o;}const shell=pavilionProfile==='P'&&(parent===root||n==='turretCap')?premiumTowerEaves(n,h*k,d1*k,d2*k):pavilionProfile==='C'&&parent===root?pavilionShell(n,h*k,d1*k,d2*k):null;if(shell){o=new B.Mesh(key+n,scene);const d=new B.VertexData();Object.assign(d,shell);d.applyToMesh(o);o.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;}else o=B.MeshBuilder.CreateCylinder(key+n,{height:h*k,diameterTop:d1*k,diameterBottom:d2*k,tessellation:24},scene);o.parent=parent;o.position.set(x*k,y*k,z*k);o.material=parent===root||pavilionProfile==='P'&&n==='turretCap'?pavilionStatic(n,m):m;return o}
 function box(n,x,y,z,w,h,d,m,parent=root){let o=B.MeshBuilder.CreateBox(key+n,{width:w*k,height:h*k,depth:d*k},scene);let rr=Math.min(w,h,d)*k*.14;if(rr>.35){o.dispose();let parts=[],pos=[],idx=[],uv=[],norm=[];let dims=[w*k,h*k,d*k],N=mobile?4:6;for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){let u=(axis+1)%3,v=(axis+2)%3,start=pos.length/3;for(let a=0;a<=N;a++)for(let b=0;b<=N;b++){let p=[0,0,0];p[axis]=sign*dims[axis]/2;p[u]=(a/N-.5)*dims[u];p[v]=(b/N-.5)*dims[v];pos.push(...p);let nn=[0,0,0];nn[axis]=sign;norm.push(...nn);uv.push(a/N,b/N)}for(let a=0;a<N;a++)for(let b=0;b<N;b++){let q=start+a*(N+1)+b;if(sign<0)idx.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2);else idx.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}}o=new B.Mesh(key+n,scene);let vd=new B.VertexData();vd.positions=pos;vd.indices=idx;vd.normals=norm;vd.uvs=uv;vd.applyToMesh(o);soften(o,...dims,rr);o.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;}o.parent=parent;o.position.set(x*k,y*k,z*k);o.material=parent===root?pavilionStatic(n,m):m;return o}
 if(!base){cyl('foot',3,6,49,58,dark);cyl('plinth',8,5,48,54,edge);cyl('body',23,26,31,44,stone);cyl('belt',35,5,43,39,trim);cyl('deck',40,6,47,43,dark);
 for(let i=0;i<8;i++){let a=i*Math.PI/4,x=Math.cos(a)*20,z=Math.sin(a)*20;let p=box('armor'+i,x,22,z,10,24,5,i%2?edge:flag);p.rotation.y=-a+Math.PI/2;p.rotation.x=-.13;for(let side of [-1,1]){let bolt=cyl('bolt'+i+side,12,2,3,3,edge,root,x+Math.sin(a)*side*3,z-Math.cos(a)*side*3);bolt.rotation.z=Math.PI/2;bolt.rotation.y=-a;}let f=box('foot'+i,Math.cos(a)*24,7,Math.sin(a)*24,9,12,12,stone);f.rotation.y=-a;box('lamp'+i,Math.cos(a)*22,32,Math.sin(a)*22,2,2.5,1.5,energy)}
 for(let i=0;i<8;i++){let a=i*Math.PI/4;for(let y of [16,28]){let o=box('seam'+i+y,Math.cos(a)*21,y,Math.sin(a)*21,8,1.2,1.5,dark);o.rotation.y=-a+Math.PI/2}for(let j=0;j<3;j++){let o=box('rib'+i+j,Math.cos(a)*24,8+j*2,Math.sin(a)*24,7,1,2,edge);o.rotation.y=-a+Math.PI/2}}pivot.position.y=43*k;
 }
if(base){
const roofSnow=ice?mat("winter roofs","#c5d3d7"):null;if(roofSnow){roofSnow.specularColor.set(.055,.065,.07);roofSnow.emissiveColor.set(.045,.05,.055);}
pivot.position.y=12*k;
box('foundation',0,3,0,78,6,76,dark);box('plinth',0,8,0,74,5,72,edge);
function roof(n,y,w,h,parent,x=0,z=0){let pos=[],idx=[],uv=[],N=12;for(let j=0;j<=N;j++){let t=j/N,half=w/2*(1-.72*t);for(let i=0;i<4*N;i++){let side=Math.floor(i/N),u=(i%N)/N*2-1;let xx=side===0?u*half:side===1?half:side===2?-u*half:-half,zz=side===0?-half:side===1?u*half:side===2?half:-u*half;pos.push(xx*k,(h*(t*t-.5)+Math.pow(Math.abs(u),6)*2*(1-t))*k,zz*k);uv.push(i/(4*N),t)}}for(let j=0;j<N;j++)for(let i=0;i<4*N;i++){let a=j*4*N+i,b=j*4*N+(i+1)%(4*N),c=a+4*N,d=b+4*N;idx.push(a,b,c,b,d,c)}let o=new B.Mesh(key+n,scene),vd=new B.VertexData(),norm=[];B.VertexData.ComputeNormals(pos,idx,norm);vd.positions=pos;vd.indices=idx;vd.normals=norm;vd.uvs=uv;vd.applyToMesh(o);o.parent=parent;o.position.set(x*k,y*k,z*k);o.material=roofSnow||dark;o.material.backFaceCulling=false;for(let side=0;side<4;side++){let pts=[];for(let i=0;i<=N;i++){let u=i/N*2-1,half=w/2;pts.push(new B.Vector3((side===0?u*half:side===1?half:side===2?-u*half:-half)*k,(-h/2+Math.pow(Math.abs(u),6)*2)*k,(side===0?-half:side===1?u*half:side===2?half:-u*half)*k))}let e=B.MeshBuilder.CreateTube(key+n+'gold'+side,{path:pts,radius:.65*k,tessellation:6},scene);e.parent=o;e.material=trim;}return o}
box('keep',0,14,0,32,28,32,stone,pivot);box('keepUpper',0,36,0,23,15,23,flag,pivot);roof('lowerRoof',29,46,11,pivot);roof('upperRoof',47,34,11,pivot);cyl('crystalSocket',54,4,9,13,trim,pivot);
for(let side of [-1,1]){box('sideWall'+side,side*30,20,0,6,20,57,edge);box('sideTrim'+side,side*30,31,0,8,3,59,flag);box('rearWall'+side,side*15,20,-30,30,20,6,edge);box('frontWall'+side,side*21,20,30,20,20,6,edge);for(let x of [-9,9]){box('window'+side+x,x,16,side*16.5,4,8,1,energy,pivot)}}
box('gateFrame',0,22,31,22,24,6,trim);box('gate',0,21,34.5,16,20,2,dark);for(let x of [-6,-3,0,3,6])box('gateRib'+x,x,21,36,1,19,1,edge);roof('gateRoof',37,29,8,root,0,31);for(let i=0;i<5;i++)box('step'+i,0,1+i,42-i*2,24,2+i*2,5,edge);
for(let x of [-29,29])for(let z of [-29,29]){box('corner'+x+z,x,25,z,15,29,15,stone);box('cornerBand'+x+z,x,36,z,17,3,17,trim);roof('cornerRoof'+x+z,44,24,10,root,x,z);box('cornerUpper'+x+z,x,48,z,10,8,10,flag);roof('cornerTop'+x+z,55,17,8,root,x,z);box('cornerLight'+x+z,x,28,z+Math.sign(z)*8,3,8,1,energy);}
}
 else{cyl('bearing',3,6,32,36,edge,pivot);cyl('turretArmor',10,15,24,34,flag,pivot);cyl('turretCap',18,5,20,26,stone,pivot);box('rearMechanism',0,10,-13,19,12,10,dark,pivot);for(let x of [-12,12]){box('hinge'+x,x,9,0,5,9,15,edge,pivot);for(let j=0;j<3;j++)box('vent'+x+j,x,12,-8+j*5,6,2,2,dark,pivot);}for(let x of [-8,8]){let gun=cyl('barrel'+x,13,42,6,9,dark,pivot,x,18);gun.rotation.x=Math.PI/2;let muzzle=cyl('muzzle'+x,13,6,9,10,edge,pivot,x,38);muzzle.rotation.x=Math.PI/2;let hole=cyl('bore'+x,13,1,6,6,dark,pivot,x,42);hole.rotation.x=Math.PI/2}box('vent',0,21,-4,8,2,7,trim,pivot);for(let x of [-8,8]){let collar=cyl('collar'+x,13,5,11,11,stone,pivot,x,9);collar.rotation.x=Math.PI/2;let sleeve=cyl('sleeve'+x,13,12,8,10,edge,pivot,x,20);sleeve.rotation.x=Math.PI/2;}}
 if(!base){for(let x of [-8,8]){for(let z of [15,25,34]){let ring=cyl('ring'+x+z,13,1.5,9,9,trim,pivot,x,z);ring.rotation.x=Math.PI/2}for(let j=0;j<4;j++)box('cooling'+x+j,x,19,-8+j*3,5,1.5,1,dark,pivot)}for(let x of [-15,15]){let piston=cyl('piston'+x,8,17,3,4,edge,pivot,x,-4);piston.rotation.x=Math.PI/2;}}let banners=[];if(base){for(let x of [-29,29]){cyl('flagpole'+x,67,22,1,1,trim,root,x,29);let banner=box('banner'+x,x+4,72,29,8,13,.45,flag);banners.push(banner);box('bannerMark'+x,x+4,72,29.4,2,6,.5,trim);for(let z of [-29,29]){box('lanternFrame'+x+z,x,18,z+Math.sign(z)*9,5,7,4,trim);box('lantern'+x+z,x,18,z+Math.sign(z)*11,3,5,1,energy)}}}let upgrades=[];if(!base){for(let l=2;l<=5;l++){let group=new B.TransformNode(key+'upgrade'+l,scene);group.parent=root;for(let i=0;i<4;i++){let a=i*Math.PI/2+l*.2;let p=box('upgradePlate'+l+i,Math.cos(a)*(23+l),12+l*5,Math.sin(a)*(23+l),7+l,8+l*2,5,l%2?trim:flag,group);p.rotation.y=-a+Math.PI/2;}if(l>=4)cyl('upgradeRing'+l,37+l,2,48+l,48+l,trim,group);if(l>=3){let gunGroup=new B.TransformNode(key+'weaponUpgrade'+l,scene);gunGroup.parent=pivot;for(let x of [-8,8]){let sleeve=cyl('upgradeWeapon'+l+x,13,5+l,9+l,9+l, l===5?energy:trim,gunGroup,x,25+l*2);sleeve.rotation.x=Math.PI/2;}upgrades.push({group:gunGroup,l});}upgrades.push({group,l});}}let gem=B.MeshBuilder.CreatePolyhedron(key+'core',{type:1,size:base?7:4.2},scene);gem.parent=root;gem.position.y=(base?74:76)*k;let crystal=new B.StandardMaterial(key+'crystal',scene);gem.material=crystal;gem.scaling.y=1.35;let guns=pivot.getChildMeshes().filter(m=>/barrel|muzzle|bore|collar|sleeve|ring|upgradeWeapon/.test(m.name)).map(m=>({m,z:m.position.z}));let flashMat=new B.StandardMaterial(key+'flash',scene);flashMat.emissiveColor=new B.Color3(1,.65,.12);flashMat.disableLighting=true;let flashes=base?[]:[-8,8].map(x=>{let f=B.MeshBuilder.CreateSphere(key+'flash'+x,{diameter:12,segments:8},scene);f.parent=pivot;f.position.set(x,13,46);f.material=flashMat;f.setEnabled(false);return f});let label=B.MeshBuilder.CreatePlane(key+'level',{width:18,height:9},scene);label.parent=root;label.position.y=(base?85:87)*k;label.billboardMode=B.Mesh.BILLBOARDMODE_ALL;let lt=new B.DynamicTexture(key+'leveltex',{width:256,height:128},scene,true),lm=new B.StandardMaterial(key+'levelmat',scene);lm.diffuseTexture=lt;lt.hasAlpha=true;lm.useAlphaFromDiffuseTexture=true;lm.disableLighting=true;lm.emissiveColor=B.Color3.White();label.material=lm;return {root,pivot,gem,energy,base,crystal,guns,flashes,lt,label,lastLevel:0,upgrades,banners,parts:root.getChildMeshes().filter(x=>/armor|foot|seam|rib|bolt|lamp/.test(x.name)).map((mesh,i)=>({mesh,i,pos:mesh.position.clone(),rot:mesh.rotation.clone()}))};
 }
 // Assemble one detailed source per team. Only labels and health gems need individual materials.
 const fortTemplates=new Map();
 function makeFort(key,team,base){
   const src=fortTemplates.get(team);
   if(!src||base){
     const model=originalFort(key,team,base);
     const buckets=new Map();
     for(const mesh of model.root.getChildMeshes()){
       if(mesh.parent!==model.root||mesh===model.gem||mesh===model.label||model.banners.includes(mesh))continue;
       const id=mesh.material.uniqueId+'-'+mesh.sideOrientation;
       if(!buckets.has(id))buckets.set(id,[]);
       buckets.get(id).push(mesh);
     }
     for(const [id,meshes] of buckets){
       if(meshes.length<2)continue;
       const merged=B.Mesh.MergeMeshes(meshes,true,true);
       if(!merged)continue;merged.name=key+' shell '+id;merged.parent=model.root
     }
     // Merge rigid details in turret-local coordinates. Moving pieces retain their transforms.
     if(!base){
       const skip=new Set([...model.guns.map(g=>g.m),...model.flashes,...model.banners]);
       const y=model.pivot.position.y;
       model.pivot.position.y=0;model.pivot.computeWorldMatrix(true);
       buckets.clear();
       for(const mesh of model.pivot.getChildMeshes(true)){
         if(skip.has(mesh)||!mesh.material)continue;
         const id=mesh.material.uniqueId+'-'+mesh.sideOrientation;
         if(!buckets.has(id))buckets.set(id,[]);
         buckets.get(id).push(mesh)
       }
       for(const meshes of buckets.values())if(meshes.length>1){
         const merged=B.Mesh.MergeMeshes(meshes,true,true);
         if(merged)merged.parent=model.pivot
       }
       // Keep independent recoil transforms while grouping all fixed details on the same side.
       buckets.clear();
       for(const g of model.guns)if(g.m.parent===model.pivot){
         const id=[g.m.material.uniqueId,g.m.sideOrientation,Math.sign(g.m.position.x)].join('/');
         if(!buckets.has(id))buckets.set(id,[]);
         buckets.get(id).push(g.m)
       }
       for(const meshes of buckets.values())if(meshes.length>1){
         const side=Math.sign(meshes[0].position.x),merged=B.Mesh.MergeMeshes(meshes,true,true);
         if(!merged)continue;
         merged.parent=model.pivot;
         model.guns=model.guns.filter(g=>!meshes.includes(g.m));
         model.guns.push({m:merged,z:0,side})
       }
       model.pivot.position.y=y;model.pivot.computeWorldMatrix(true)
     }
     model.parts=[];
     if(!base){
       model.bindPose=new Map(model.root.getDescendants().map(n=>[n,[n.position.clone(),n.rotation.clone(),n.scaling.clone()]]));
       fortTemplates.set(team,model)
     }
     return model
   }
   const root=new B.TransformNode(key,scene),nodes=new Map([[src.root,root]]);
   function copy(o,parent){
     const unique=o===src.gem||o===src.label;
     const n=unique?o.clone(key+o.name,parent,true):o instanceof B.Mesh?o.createInstance(key+o.name):new B.TransformNode(key+o.name,scene);
     nodes.set(o,n);n.parent=parent;
     const [position,rotation,scaling]=src.bindPose.get(o);
     n.position.copyFrom(position);n.rotation.copyFrom(rotation);n.scaling.copyFrom(scaling);
     if(o.rotationQuaternion)n.rotationQuaternion=o.rotationQuaternion.clone();
     if(unique)n.material=o.material.clone(key+o.name);
     for(const child of o.getChildren())copy(child,n);
   }
   for(const child of src.root.getChildren())copy(child,root);
   const get=node=>nodes.get(node),label=get(src.label),gem=get(src.gem);
   const lt=new B.DynamicTexture(key+'leveltex',{width:256,height:128},scene,true);
   if(previewSakuraMap)replaceFortLabelTexture(scene,src.label.material,label.material,lt);else{lt.hasAlpha=true;label.material.diffuseTexture=lt;}
   const guns=src.guns.map(({m,z,side})=>({m:get(m),z,side}));
   for(const g of guns)g.m.position.z=g.z;
   return {root,base,pivot:get(src.pivot),gem,energy:src.energy,crystal:gem.material,guns,
     flashes:src.flashes.map(get),lt,label,lastLevel:0,parts:[],
     upgrades:src.upgrades.map(({group,l})=>({group:get(group),l})),banners:src.banners.map(get)}
 }
 function breakFort(model,age){
   if(!model.debris){
     model.gem.setEnabled(false);model.label.setEnabled(false);
     for(const f of model.flashes)f.setEnabled(false);
     // InstancedMesh.visibility belongs to the team's source mesh. Animate
     // separate debris nodes sharing only geometry and material. Keep them
     // outside the template hierarchy so later towers never inherit debris.
     const parts=model.root.getChildMeshes().filter(o=>o.isEnabled());
     if(!model.base){
       const fragments=model.fragments=new B.TransformNode(model.root.name+' debris',scene);
       fragments.position.copyFrom(model.root.position);
       for(let i=0;i<parts.length;i++){
         const original=parts[i],src=original.sourceMesh||original;
         const shard=new B.Mesh(original.name+' shard',scene);
         src.geometry.applyToMesh(shard);
         shard.material=src.material;shard.sideOrientation=src.sideOrientation;
         shard.isPickable=false;shard.parent=fragments;
         const local=original.computeWorldMatrix(true).multiply(fragments.computeWorldMatrix(true).clone().invert());
         const rotation=new B.Quaternion();
         local.decompose(shard.scaling,rotation,shard.position);
         rotation.toEulerAnglesToRef(shard.rotation);
         parts[i]=shard;
       }
       model.root.setEnabled(false);
     }
     model.debris=parts.map((o,i)=>({o,p:o.position.clone(),r:o.rotation.clone(),angle:i*2.39996,delay:(i%6)*.044}));
   }
   const k=model.base?1.45:1;
   for(const {o,p,r,angle,delay} of model.debris){
     const u=Math.min(1,Math.max(0,age/k-delay));
     const d=k*24*u*(1+.28*Math.sin(angle));
     // Fragments leave the silhouette before fading into the persistent ruin.
     if(u>.66)o.visibility=Math.max(0,(1-u)/.34);
     o.position.set(p.x+d*Math.cos(angle),p.y+32*k*4*u*(1-u)-u*u*(Math.abs(p.y)+85*k),p.z+d*Math.sin(angle));
     o.rotation.set(r.x+u*Math.cos(angle),r.y+u*.55,r.z+u*Math.sin(angle));
   }
 }
 function prepareDistantBases(w){
   if(w.index!==0||settings.get('farview')!=='1'||!fortressOn(w.index,settings))return;
   distantBaseMaterial??=new B.StandardMaterial('static distant citadel',scene);
   distantBaseMaterial.diffuseColor=B.Color3.White();distantBaseMaterial.emissiveColor=new B.Color3(.035,.039,.044);distantBaseMaterial.specularColor=B.Color3.Black();distantBaseMaterial.backFaceCulling=false;
   for(const a of w.bases||[]){const key=a.x+':'+a.y;if(distantBaseMeshes.has(key))continue;
    const plan=fortArt?fortArt.plan(a.team):fortressPlan(a.team),data=mergeFortForms(plan.forms),mesh=new B.Mesh('static far citadel '+a.team,scene),vd=new B.VertexData();
    vd.positions=data.positions;vd.indices=data.indices;vd.colors=data.colors;vd.normals=[];B.VertexData.ComputeNormals(vd.positions,vd.indices,vd.normals,{useRightHandedSystem:true});vd.applyToMesh(mesh);mesh.useVertexColors=true;mesh.material=distantBaseMaterial;mesh.isPickable=false;mesh.receiveShadows=false;
    mesh.position.set(a.x,classic.height(a.x,a.y),a.y);mesh.rotation.y=a.team?-Math.PI*.25:Math.PI*.75;mesh.freezeWorldMatrix();mesh.setEnabled(false);distantBaseMeshes.set(key,mesh);
   }
 }
 function updateDistantView(w,v,view,sky,aspect){
   if(!stableFog?.apply(view,sky?.sky||[.58,.68,.71],camera)){
    if(view.enabled){scene.fogMode=B.Scene.FOGMODE_LINEAR;scene.fogStart=view.fog.start;scene.fogEnd=view.fog.end;
     const shade=sky?.sky||[.58,.68,.71];scene.fogColor.set(...shade.slice(0,3));
    }else if(scene.fogMode!==B.Scene.FOGMODE_NONE)scene.fogMode=B.Scene.FOGMODE_NONE;
   }
   const visible=distantLandmarks(w.bases,v.thirdPerson,view,v.poses,aspect),keys=new Set(visible.map(a=>a.x+':'+a.y));
   for(const [key,mesh] of distantBaseMeshes){const visible=keys.has(key);if(mesh.isEnabled()!==visible)mesh.setEnabled(visible)}
   farViewStats={enabled:view.enabled,renderFar:view.far,combatFar:v.thirdPerson?.far??null,shown:visible.filter(a=>distantBaseMeshes.has(a.x+':'+a.y)),drawBudget:distantBaseMeshes.size};
 }
 function sakuraFort(key,team){
   const plan=fortArt?fortArt.plan(team):fortressPlan(team),root=new B.TransformNode(key,scene);
   root.rotation.y=team?-Math.PI*.25:Math.PI*.75;
   const skin=new B.StandardMaterial(key+' kiln and plaster',scene);
   skin.diffuseColor=B.Color3.White();skin.specularColor=new B.Color3(.018,.018,.022);
   skin.emissiveColor=new B.Color3(.035,.039,.044);skin.backFaceCulling=false;
   if(fortArt){skin.diffuseTexture=fortArt.trim;skin.emissiveTexture=fortArt.emission;}
   for(const [i,part] of plan.forms.entries()){
     const mesh=new B.Mesh(key+' section '+i,scene),d=new B.VertexData();
     d.positions=part.positions;d.colors=part.colors;d.indices=part.indices;d.normals=[];
     B.VertexData.ComputeNormals(d.positions,d.indices,d.normals,{useRightHandedSystem:true});
     if(fortArt){d.uvs=part.uvs;d.normals=fortArtModule.smoothRoofNormals(part,d.normals);}
     d.applyToMesh(mesh);mesh.position.set(...part.anchor);mesh.parent=root;
     mesh.useVertexColors=true;mesh.material=skin;
   }
   const label=new B.TransformNode(key+' label',scene);label.parent=root;
   const gem=B.MeshBuilder.CreatePolyhedron(key+' core',{type:1,size:8},scene);
   const crystal=new B.StandardMaterial(key+' crystal',scene);gem.parent=root;
   gem.position.set(0,plan.crest,-15);gem.scaling.y=1.38;gem.material=crystal;
   const energy=new B.StandardMaterial(key+' banners',scene);energy.diffuseColor=new B.Color3(...plan.banner);
   energy.specularColor=new B.Color3(.02,.02,.02);energy.backFaceCulling=false;
   const banners=[-1,1].map(side=>{
     const flag=B.MeshBuilder.CreatePlane(key+' sash '+side,{width:8,height:19},scene);
     flag.parent=root;flag.position.set(35*side,34,49);flag.material=energy;return flag;
   });
   return {root,label,gem,crystal,energy,banners,base:true,upgrades:[],flashes:[],lastLevel:1,fortress:plan.name};
 }
 let winterAppliedAtlas=null,winterSharedTextures=new Map(),iceLandscapeInfo=null,iceDriftInfo=null;
 function winterShrineSurface(kind){
   if(!winterAppliedAtlas||!['stone','snow'].includes(kind))return null;
   if(winterSharedTextures.has(kind))return winterSharedTextures.get(kind);
   const t=new B.DynamicTexture('winter-painted-shrine-'+kind,{width:512,height:512},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
   const g=t.getContext(),a=winterAppliedAtlas,s=a.width/2,h=a.height/2,slot=kind==='snow'?0:3;
   g.filter=kind==='stone'?'brightness(1.16) saturate(.57)':'brightness(1.04)';g.drawImage(a,(slot%2)*s,(slot>1?1:0)*h,s,h,0,0,512,512);g.filter='none';t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;t.update(false);
   winterSharedTextures.set(kind,t);textures.push(t);return t;
 }
 function shrineSurface(kind){
   // Small original repeatable material detail; no image or externally fetched art.
   const n=128,t=new B.DynamicTexture('snow-shrine-'+kind,{width:n,height:n},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
   const g=t.getContext(),im=g.createImageData(n,n),D=im.data,TAU=Math.PI*2;
   const smooth=(x,y)=>Math.sin(x*TAU/n*3+1.3*Math.cos(y*TAU/n*2));
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const r=Math.sin(x*32.773+y*17.981)*43758.5453,grain=r-Math.floor(r),u=x*TAU/n,v=y*TAU/n;
     let q=231;
     if(kind==='trim'){
       const fiber=Math.sin(u*17+1.8*Math.sin(v*2)+.7*Math.sin(v*5+u*2)),fine=Math.cos(u*37+.9*Math.sin(v*3));
       q=222+fiber*14+fine*7+grain*17-9*Math.pow(Math.max(0,Math.sin(u*5+Math.cos(v*2))),8);
     }else if(kind==='stone'){
       const mineral=Math.sin(u*4+Math.sin(v*3)*2.7),mottle=smooth(x,y),seam=Math.abs(Math.sin(u*2+v*3+.38*Math.sin(v*5)));
       q=220+mineral*13+mottle*11+grain*19-(seam<.04?18:0);
     }else if(kind==='roof'){q=222+Math.sin(u*8+Math.sin(v*2)*.35)*11+Math.cos(v*13)*4+grain*17;}
     else q=240+smooth(x,y)*5+grain*10;
     const k=(y*n+x)*4;D[k]=D[k+1]=D[k+2]=Math.max(0,Math.min(q,255));D[k+3]=255;
   }
   g.putImageData(im,0,0);t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;t.update(false);return t;
 }
 function alpineFort(key,team){
   const plan=iceCitadelPlan(team),root=new B.TransformNode(key,scene);
   // Gate faces the three lanes from either team's home.
   root.rotation.y=team?-Math.PI*.25:Math.PI*.75;
   let windowMat=null,snowMat=null,energy=null;
   for(const part of plan.parts){
     const mesh=new B.Mesh(key+' alpine '+part.kind,scene),d=new B.VertexData();
     d.positions=part.positions;d.colors=part.colors;d.indices=part.indices;d.normals=[];d.uvs=part.uvs;
     B.VertexData.ComputeNormals(d.positions,d.indices,d.normals,{useRightHandedSystem:true});d.applyToMesh(mesh);
     const skin=new B.StandardMaterial(key+' alpine '+part.kind,scene);skin.diffuseColor=B.Color3.White();
     skin.specularColor=part.kind==='roof'?new B.Color3(.12,.14,.16):new B.Color3(.027,.03,.034);
     skin.specularPower=part.kind==='roof'?36:18;skin.emissiveColor=new B.Color3(.045,.05,.055);
     skin.backFaceCulling=false;skin.twoSidedLighting=true; 
     if(['stone','trim','roof','snow'].includes(part.kind))skin.diffuseTexture=winterShrineSurface(part.kind)||shrineSurface(part.kind);
     // Broad illustrated bounce light keeps dark grain legible under roof shadow.
     if(part.kind==='stone')skin.emissiveColor.set(.17,.17,.19);
     if(part.kind==='trim')skin.emissiveColor.set(.16,.085,.040);
     if(part.kind==='roof')skin.emissiveColor.set(.105,.14,.21);


     if(part.kind==='team')energy=skin;
     if(part.kind==='snow'){snowMat=skin;skin.emissiveColor.set(.27,.30,.32);}
     if(part.kind==='windows'){windowMat=skin;skin.emissiveColor=new B.Color3(.25,.14,.055)}
     mesh.parent=root;mesh.useVertexColors=true;mesh.material=skin;
   }
   const label=new B.TransformNode(key+' label',scene);label.parent=root;
   const gem=B.MeshBuilder.CreatePolyhedron(key+' core',{type:1,size:6.4},scene);gem.parent=root;gem.position.set(0,plan.crest+5,-9);gem.scaling.y=1.28;
   const crystal=new B.StandardMaterial(key+' crystal',scene);gem.material=crystal;
   // Livery is baked into the six batched parts, not duplicated animated banners.
   return {root,label,gem,crystal,energy,windowMat,snowMat,alpine:true,banners:[],base:true,upgrades:[],flashes:[],lastLevel:1,fortress:plan.name};
 }
 function updateTowerKit(poses,t,withFortresses){let seen=new Set(),out=[];for(let p of poses){let m=/^(tower|base):(\d):1(?:[:]|$)/.exec(p.key);if(!m){
   const broken=/^(tower|base):(\d):0/.exec(p.key);
   if(broken&&p.destroyedAt){
     const key=broken[1]+':'+broken[2]+':'+p.x+':'+p.y,model=towerModels.get(key);
     const age=(performance.now()-p.destroyedAt)/1000;
     if(model&&age<(model.base?1.8:1.23)){
       seen.add(key);if(!model.debris)model.root.setEnabled(true);breakFort(model,age);
       if(age<.6)continue
     }
   }
   out.push(p);continue}let key=m[1]+':'+m[2]+':'+p.x+':'+p.y,model=towerModels.get(key);if(!model){model=ice&&m[1]==='base'?alpineFort(key,Number(m[2])):withFortresses&&m[1]==='base'?sakuraFort(key,Number(m[2])):makeFort(key,Number(m[2]),m[1]==='base');towerModels.set(key,model);for(let u of model.upgrades)u.group.setEnabled(false);model.label.setEnabled(false);for(let mesh of model.root.getChildMeshes()){mesh.isPickable=false;if(shadowGen){mesh.receiveShadows=true;shadowBoundsSafe.add(mesh);shadowGen.addShadowCaster(mesh,false)}}}seen.add(key);
 if(!model.root.isEnabled())model.root.setEnabled(true);
 if(!model.placed){model.root.position.set(p.x,classic.height(p.x,p.y),p.y);model.root.freezeWorldMatrix();model.placed=true}
 if(model.lastLevel!==(p.tier||1))for(const u of model.upgrades)u.group.setEnabled(u.l<=(p.tier||1));model.gem.rotation.y=t;let hp=Math.max(0,Math.min(1,p.hp??1));
 for(let i=0;i<model.banners.length;i++)model.banners[i].setEnabled(hp>(i%2?.22:.4));let c=hp>.5?B.Color3.Lerp(new B.Color3(1,.65,.08),new B.Color3(.12,.85,1),(hp-.5)*2):B.Color3.Lerp(new B.Color3(1,.05,.03),new B.Color3(1,.65,.08),hp*2);model.crystal.diffuseColor=c;model.crystal.emissiveColor=c.scale((hp<.28?.75+.25*Math.sin(t*10):.65)*(1+(skySample?.lamp||0)*.34));for(let banner of model.banners)banner.rotation.y=Math.sin(t*3)*.13;if(!model.alpine)model.energy.emissiveColor=model.energy.diffuseColor.scale(.65+.25*Math.sin(t*3));if(model.windowMat){const lamp=skySample?.lamp||0;model.windowMat.emissiveColor.set(.14+.69*lamp,.07+.42*lamp,.025+.12*lamp);const c=.52-.30*lamp;model.snowMat?.emissiveColor.set(c,c*1.08,c*1.16)}if(!model.base){const yaw=Math.PI/2-(p.angle||0);
 model.pivot.rotation.y=yaw;model.lastFrame=t;
 const tier=p.tier||1;
 if(model.lastLevel!==tier){
  model.lt.drawText('LV '+tier,null,88,'bold 70px Arial','#ffe6aa','#142139',true);
  model.label.setEnabled(true);model.lastLevel=tier
 }let age=p.shotAge??100,side=p.shotCount%2?-1:1;if(age<=.5||model.wasRecoiling)for(let g of model.guns)g.m.position.z=g.z-(age<.45&&(g.side??Math.sign(g.m.position.x))===side?6*Math.exp(-age*10):0);model.wasRecoiling=age<.45;for(let f of model.flashes){f.setEnabled(age<.09&&Math.sign(f.position.x)===side);f.scaling.setAll(1+Math.max(0,Math.min(.09,age))*4);}}}for(let [k,m] of towerModels)if(!seen.has(k)){
   if(m.root.isEnabled())m.root.setEnabled(false);
   if(m.fragments){m.fragments.dispose(false,false);m.fragments=null;m.debris=null}
 }window.LCTowerStatus='original '+seen.size;return out}
 function setup(w,readyGround=null){clearWorld();stableFog?.prepare(stableFogFor(w));categoryProbe?.clear();previewSakuraMap=w.index===0;ice=w.ice||null;if(ice)snowTracks=createSnowTracks(B,scene,ice,w,mobile);
  sakuraPresetActive=w.index===0&&!readyGround||!!ice;
  sakuraPresetTier=window.classicHUD?.quality||'High';
  sakuraPresetUltra=sakuraPresetActive&&sakuraPresetTier==='Ultra';
  sakuraPresetShadows=sakuraPresetActive&&!!window.classicHUD?.longShadows&&settings.get('shadows')!=='off';
  const wantsExtra=sakuraPresetShadows&&B.ShadowGenerator;
  if(sakuraExtraShadow&&(!wantsExtra||sakuraExtraShadowUltra!==sakuraPresetUltra)){shadowGen?.dispose();shadowGen=null;sakuraExtraShadow=false;}
  if(wantsExtra&&!shadowGen){try{shadowGen=makeShadowGenerator(sakuraPresetUltra);sakuraExtraShadow=true;sakuraExtraShadowUltra=sakuraPresetUltra;installShadowCulling()}catch(e){console.warn('Optional Sakura shadows',e);shadowGen?.dispose();shadowGen=null;sakuraExtraShadow=false}}
  scene.shadowsEnabled=!sakuraPresetActive||sakuraPresetShadows;
  if(sakuraExtraPost&&!sakuraPresetUltra){post?.dispose();post=null;sakuraExtraPost=false;scene.imageProcessingConfiguration.contrast=1.19;scene.imageProcessingConfiguration.exposure=1.02;scene.imageProcessingConfiguration.vignetteEnabled=false}
  if(sakuraPresetUltra&&!post){enablePost();sakuraExtraPost=!!post}
  if(sakuraExtraLight&&!sakuraPresetUltra){localLight?.dispose();localLight=null;sakuraExtraLight=false}
  if(sakuraPresetUltra&&!localLight&&B.PointLight){try{localLight=new B.PointLight('ability-light',new B.Vector3(0,40,0),scene);localLight.diffuse=new B.Color3(.4,.7,1);localLight.range=160;localLight.intensity=0;sakuraExtraLight=true}catch(e){console.warn('Sakura ability light unavailable',e)}}
  if(sakuraPresetUltra){scale=1;if(post){post.fxaaEnabled=true;post.bloomEnabled=true}}

  if(!readyGround){worldId=w.id;classic.setup(w);
   if(shadowGen){sakuraShadowClipEnabled=w.index===0&&!engine.isWebGPU;if(sakuraShadowClipEnabled)shadowInstanceClip.prepare(classic.shadowCasters());for(const m of classic.shadowCasters()){if(m.name==='vermilion stone crossing')shadowBoundsSafe.add(m);shadowGen.addShadowCaster(m,false)}for(const rig of heroRigs.values()){if(sakuraPresetActive){heroCastOwners.set(rig.mesh,rig.mesh);shadowGen.addShadowCaster(rig.mesh,false)}else shadowGen.addShadowCaster(rig.mesh,false)}for(const u of customHeroes.values())syncNativeHeroCasters(u);}
   return}const ambient=['#eef2e0','#aacbdf','#ead6b8','#c4e5ff','#dae5ce'][w.index],direct=['#ffe6cb','#cceaff','#ffe0b4','#e1f4ff','#e5ddc0'][w.index];hemi.diffuse=B.Color3.FromHexString(ambient);sun.diffuse=B.Color3.FromHexString(direct);worldId=w.id;let S=w.size,ext=material('exterior',w.index===3?'#8faab0':w.index===2?'#3e4d54':'#506e59',false);mats.push(ext);if(ice)iceCloudSea(S);else plane('exterior',-260,260,S+260,-S-260,-5,ext);scene.clearColor=B.Color4.FromColor3(ext.diffuseColor,1);
  let ground=readyGround||terrainCanvas(w,neoMode(w,settings));winterAppliedAtlas=ice?ground.iceMaterialAtlas||null:null;const rockTex=ice?iceRockTexture():null;let tx=new B.DynamicTexture('painted-terrain',{width:ground.width,height:ground.height},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);tx.getContext().drawImage(ground,0,0);tx.update(false);tx.anisotropicFilteringLevel=4;textures.push(tx);let gm=material('terrain','#ffffff',sakuraPresetActive||!!shadowGen);gm.emissiveColor=B.Color3.Black();if(sakuraPresetActive||shadowGen){gm.diffuseTexture=tx;gm.specularColor=B.Color3.Black()}else{gm.emissiveTexture=tx;gm.diffuseColor=B.Color3.Black()}mats.push(gm);
  if(ice&&winterAppliedAtlas&&ground.iceMaterialMaps&&['High','Ultra'].includes(sakuraPresetTier)){
   const res=sakuraPresetTier==='Ultra'?2048:1536,m=new B.StandardMaterial('winter-aligned-terrain',scene);
   // Matte snow needs a receiving material with a clear sun-shadow response.
   // Keep the existing painted albedo and normal detail; snow banks share it.
   m.diffuseTexture=tx;m.diffuseColor=new B.Color3(.85,.90,.98);m.specularColor=B.Color3.Black();m.specularPower=18;
   m.emissiveColor=B.Color3.Black();m.backFaceCulling=false;
   const data=(kind)=>{const c=composeWinterField(w,ground.iceMaterialMaps[kind],res,true),t=new B.DynamicTexture('winter-aligned-'+kind,{width:res,height:res},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);t.getContext().drawImage(c,0,0);c.width=c.height=1;t.gammaSpace=false;t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;t.update(false);textures.push(t);return t;};
   m.bumpTexture=data('normal');m.bumpTexture.level=.38;
   const ao=composeWinterField(w,ground.iceMaterialMaps.orm,res,true),ac=ao.getContext('2d'),pixels=ac.getImageData(0,0,res,res);
   for(let i=0;i<pixels.data.length;i+=4){const a=pixels.data[i];pixels.data[i+1]=pixels.data[i+2]=a;pixels.data[i+3]=255;}ac.putImageData(pixels,0,0);
   const ambient=new B.DynamicTexture('winter-aligned-ao',{width:res,height:res},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE);
   ambient.getContext().drawImage(ao,0,0);ao.width=ao.height=1;ambient.gammaSpace=false;ambient.wrapU=ambient.wrapV=B.Texture.WRAP_ADDRESSMODE;ambient.anisotropicFilteringLevel=4;ambient.update(false);textures.push(ambient);m.ambientTexture=ambient;
   mats.push(m);gm=m;
  }
  let land=ice?iceTerrain(S,gm):plane('terrain',0,0,S,-S,0,gm);land.receiveShadows=!!shadowGen;if(ice){iceCliffRim(S,rockTex);iceBridges();iceSnowBanks(w,gm);iceFrozenPatches(w);}else makeWater(ground.lcWater||[]);
  const district=neoMode(w,settings);
  if(district!=='off')w.neoPad=z=>neoPad(w,z,district);
  staticRaw(w.geometry,sakuraPresetActive&&w.index!==0);
  if(sakuraPresetActive&&w.index!==0&&w.lamps?.length){const mat=material('map-lamp-glass','#ffe3a3',false);mat.emissiveColor.set(0,0,0);const mesh=B.MeshBuilder.CreateBox('world-lamp-glass',{width:8.35,height:5.2,depth:8.35},scene);mesh.material=mat;mesh.isPickable=false;const matrices=new Float32Array(w.lamps.length*16);for(let i=0;i<w.lamps.length;i++)B.Matrix.Translation(w.lamps[i].x,20.5+(ice?ice.land(w.lamps[i].x,w.lamps[i].y):0),w.lamps[i].y).copyToArray(matrices,i*16);mesh.thinInstanceSetBuffer('matrix',matrices,16,true);mesh.thinInstanceCount=w.lamps.length;mesh.thinInstanceRefreshBoundingInfo(true);mesh.setEnabled(false);objects.push(mesh);mats.push(mat);mapLampBatch=mesh;mapLampMaterial=mat;}
  let art=createWorldArt(sceneryWorld(w),null,mobile,neoMode(w,settings));try{
   iceLandscapeInfo=art.userData.iceLandscape||null;
   const sectors=art.userData.neoSectors||[];
   if(sectors.length){
    const mat=material('neo-district-pigment','#efeff0');mat.specularColor=new B.Color3(.035,.038,.045);mat.emissiveColor=new B.Color3(.085,.090,.097);mats.push(mat);
    for(const [index,sector] of sectors.entries()){
     const m=new B.Mesh('neo-district-sector-'+index,scene),data=new B.VertexData();
     Object.assign(data,sector);data.applyToMesh(m,false);m.material=mat;m.isPickable=false;m.useVertexColors=true;m.receiveShadows=!!shadowGen;m.freezeWorldMatrix();objects.push(m);worldBatches++;
    }
   }
   for(let source of art.children){let geo=source.geometry,mesh=new B.Mesh('world-instance-batch',scene),vd=new B.VertexData(),p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;vd.positions=axes(p.array);if(n)vd.normals=axes(n.array);if(uv)vd.uvs=Float32Array.from(uv.array);if(paint&&vd.normals)vd.colors=paint.shade(vd.normals,vd.positions);vd.indices=geo.index?Uint32Array.from(geo.index.array):Uint32Array.from({length:p.count},(_,i)=>i);vd.applyToMesh(mesh);let hex='#'+source.material.color.getHexString(),kind=source.userData.surfaceKind||'stone',key=studio||paint?hex+':'+kind:hex,m=materialsByColor.get(key);if(!m){if(ice&&kind==='cabin-window'){m=material('winter-window',hex,true);m.specularColor.set(.06,.06,.06);mapWindowMaterial=m;}else if(ice&&kind==='alpine-rock'){m=material('alpine-rock',winterAppliedAtlas?'#dce2e3':'#9ba9af',true);m.diffuseTexture=rockTex;m.specularColor.set(.045,.05,.055);m.specularPower=18;}else if(ice&&kind==='snow'){m=material('snow-soft',hex,true);if(winterAppliedAtlas)m.diffuseTexture=winterShrineSurface('snow');m.specularColor.set(.012,.012,.012);m.specularPower=12;m.emissiveColor.set(.065,.068,.07);}else if(paint){m=paint.material('paint-'+key,hex,kind);if(sakuraPresetActive&&w.index!==0){m.unlit=false;if(kind==='energy')m.emissiveColor=color(hex).scale(.22);}}else if(studio)m=studio.material('studio-'+key,hex,kind);else if(high&&B.PBRMetallicRoughnessMaterial){m=new B.PBRMetallicRoughnessMaterial('world-pbr-'+hex,scene);m.baseColor=color(hex);m.metallic=0.04;m.roughness=.88;m.backFaceCulling=false}else{m=material('world-art',hex);m.specularColor=kind==='metal'?new B.Color3(.23,.26,.28):new B.Color3(.04,.04,.04);if(kind==='metal')m.specularPower=55;if(kind==='energy')m.emissiveColor=color(hex).scale(.18)}materialsByColor.set(key,m);mats.push(m)}mesh.material=m;mesh.isPickable=false;mesh.useVertexColors=!!paint&&!(ice&&(kind==='snow'||kind==='alpine-rock'||kind==='cabin-window'));if(paint&&settings.get('ink')==='all')paint.outline(mesh,.018);let matricesAll=matrices(source.instanceMatrix.array,source.count);if(ice)for(let i=0;i<source.count;i++){let k=i*16;const x=matricesAll[k+12],z=matricesAll[k+14];matricesAll[k+13]+=(x<0||x>w.size||z<0||z>w.size)?-12:ice.land(x,z);}// Independent mesh per batch, no cloned thin-instance state or stale bounds.
 mesh.thinInstanceSetBuffer('matrix',matricesAll,16,true);mesh.thinInstanceRefreshBoundingInfo(true);mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix();objects.push(mesh);worldBatches++;worldInstances+=source.count}}finally{art.userData.dispose()}
 if(ice){ if(shadowGen){for(let m of objects){if(m.name!=='world-lamp-glass'&&(m.name.startsWith('world-')||m.name==='static-world'||m.name.startsWith('neo-district-sector-'))){m.receiveShadows=true;shadowBoundsSafe.add(m);shadowGen.addShadowCaster(m,false)}}for(let rig of heroRigs.values()){heroCastOwners.set(rig.mesh,rig.mesh);shadowGen.addShadowCaster(rig.mesh,false)}for(const u of customHeroes.values())syncNativeHeroCasters(u);}}else{ if(shadowGen){for(let m of objects){if(m.name.startsWith('world-')){m.receiveShadows=true;shadowBoundsSafe.add(m);shadowGen.addShadowCaster(m,false)}}for(let rig of heroRigs.values())shadowGen.addShadowCaster(rig.mesh,false)}}
 }

 function iceRockTexture(){
 if(winterAppliedAtlas){
   const t=new B.DynamicTexture('alpine-authored-strata',{width:512,height:512},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE),a=winterAppliedAtlas;
   t.getContext().drawImage(a,a.width/2,a.height/2,a.width/2,a.height/2,0,0,512,512);t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.update(false);t.anisotropicFilteringLevel=4;textures.push(t);return t;
 }
 const tex=new B.DynamicTexture('alpine-stone-detail',{width:128,height:128},scene,true),g=tex.getContext(),img=g.createImageData(128,128),d=img.data;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const n=Math.sin(x*12.9898+y*78.233)*43758.5453,grain=n-Math.floor(n),ridge=Math.sin(y*.21+Math.sin(x*.067)*2.8),mineral=Math.sin(x*.43+y*.038+Math.sin(y*.16)*1.4),crack=Math.abs(Math.sin(x*.12+Math.sin(y*.047)*1.2));let v=174+ridge*13+mineral*12+grain*24-(crack<.055?35:0);let k=(y*128+x)*4;d[k]=v;d[k+1]=v+4;d[k+2]=v+8;d[k+3]=255}g.putImageData(img,0,0);tex.update(false);tex.anisotropicFilteringLevel=4;textures.push(tex);return tex}
 function iceTerrain(S,mat){const n=150,stride=n+1,P=[],U=[],I=[],N=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=i*S/n,z=j*S/n;P.push(x,ice.land(x,z),z);U.push(i/n,j/n);const nx=(ice.land(x-1,z)-ice.land(x+1,z))*.5,nz=(ice.land(x,z-1)-ice.land(x,z+1))*.5,len=Math.hypot(nx,1,nz);N.push(nx/len,1/len,nz/len)}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*stride+i,b=a+1,c=a+stride,d=c+1;I.push(a,d,b,a,c,d)}const m=new B.Mesh('terrain',scene),d=new B.VertexData();d.positions=P;d.normals=N;d.uvs=U;d.indices=I;d.applyToMesh(m);m.material=mat;m.isPickable=false;objects.push(m);m.freezeWorldMatrix();return m}
 // Terrain-conforming cover: a single continuous snow surface per existing bush, one batch.
 function iceSnowBanks(w,mat){
  const P=[],N=[],U=[],I=[],n=mobile?32:40,rows=mobile?9:10;
  const treeSites=iceTreeSnowSites(w).filter(z=>z.treeSnow);
  for(const z of [...w.bush,...treeSites]){
    const q=iceSnowDriftMesh(w,z,z.treeSnow?24:n,z.treeSnow?6:rows),start=P.length/3;
    P.push(...q.positions);N.push(...q.normals);U.push(...q.uvs);for(const id of q.indices)I.push(start+id);
  }
  if(!P.length)return;
  const m=new B.Mesh('world-snowdrifts',scene),v=new B.VertexData();
  v.positions=P;v.normals=N;v.uvs=U;v.indices=I;v.applyToMesh(m);m.material=mat;m.isPickable=false;m.receiveShadows=!!shadowGen;m.freezeWorldMatrix();objects.push(m);
  iceDriftInfo={count:w.bush.length,treeCount:treeSites.length,triangles:I.length/3,vertices:P.length/3};
 }
 // A single translucent, terrain-conforming ice skin catches the actual sky light. No extra lights or reflections pass.
 function iceFrozenPatches(w){if(!ice.icePatches.length)return;const tex=new B.DynamicTexture('frosted-ice-skin',128,scene,true),g=tex.getContext();g.clearRect(0,0,128,128);const gr=g.createRadialGradient(64,64,10,64,64,64);gr.addColorStop(0,winterAppliedAtlas?'rgba(188,222,226,.17)':'rgba(188,222,226,.36)');gr.addColorStop(.55,winterAppliedAtlas?'rgba(155,204,214,.09)':'rgba(155,204,214,.22)');gr.addColorStop(.86,'rgba(220,240,243,0)');gr.addColorStop(1,'rgba(220,240,243,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);for(let j=0;j<90;j++){const a=j*2.39996,r=43*Math.sqrt((j+.5)/90),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;g.fillStyle=j%3?'rgba(221,242,243,.11)':'rgba(87,137,155,.09)';g.fillRect(x,y,2+j%4,1+j%2)}tex.hasAlpha=true;tex.update(false);textures.push(tex);const mat=material('ice-skin','#b6d9df',true);mat.diffuseTexture=tex;mat.useAlphaFromDiffuseTexture=true;mat.specularColor.set(.32,.38,.40);mat.specularPower=66;mat.disableDepthWrite=true;mats.push(mat);const P=[],N=[],U=[],I=[],n=32,R=7;for(const p of ice.icePatches){const start=P.length/3;for(let j=0;j<=R;j++)for(let k=0;k<n;k++){const a=k*2*Math.PI/n,rr=j/R,ex=Math.cos(a)*rr,ey=Math.sin(a)*rr,e=ice.iceEdge(p,a),dx=ex*p.rx*e,dy=ey*p.ry*e,c=Math.cos(p.angle),s=Math.sin(p.angle),x=p.x+dx*c-dy*s,z=p.y+dx*s+dy*c,h=iceRenderHeight(w,x,z),nx=(ice.land(x-1,z)-ice.land(x+1,z))*.5,nz=(ice.land(x,z-1)-ice.land(x,z+1))*.5,L=Math.hypot(nx,1,nz);P.push(x,h+.19,z);N.push(nx/L,1/L,nz/L);U.push(.5+ex*.5,.5+ey*.5)}for(let j=0;j<R;j++)for(let k=0;k<n;k++){let a=start+j*n+k,b=start+j*n+(k+1)%n,c=a+n,d=b+n;I.push(a,c,b,b,c,d)}}const m=new B.Mesh('ice-skin-overlay',scene),v=new B.VertexData();v.positions=P;v.normals=N;v.uvs=U;v.indices=I;v.applyToMesh(m);m.material=mat;m.isPickable=false;m.receiveShadows=!!shadowGen;objects.push(m);m.freezeWorldMatrix()}
 function iceCloudSea(S){
  const n=640,tex=new B.DynamicTexture('summit-cloud-sea',{width:n,height:n},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE),g=tex.getContext(),im=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const [r,b,c]=cloudPixel(x/n,y/n),i=(y*n+x)*4;im.data[i]=r;im.data[i+1]=b;im.data[i+2]=c;im.data[i+3]=255;}
  g.putImageData(im,0,0);tex.update(false);tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE;textures.push(tex);cloudSeaTex=tex;
  const mat=material('sea-of-clouds','#ffffff',false);mat.diffuseColor=B.Color3.Black();mat.emissiveColor=B.Color3.Black();mat.emissiveTexture=tex;mat.specularColor=B.Color3.Black();mats.push(mat);cloudSeaMat=mat;
  const m=plane('summit-cloud-sea',-4200,4200,S+4200,-S-4200,CLOUD_HEIGHT,mat);m.freezeWorldMatrix();
  // A single soft mist layer hugs the mountain below its rim, hiding the hard lower edge.
  // Outside-only alpha mask: cannot cover the board or combat.
  const N=384,pad=1500,span=S+2*pad,t=new B.DynamicTexture('summit-cloud-mist',{width:N,height:N},scene,true,B.Texture.TRILINEAR_SAMPLINGMODE),ctx=t.getContext(),pix=ctx.createImageData(N,N);
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const wx=x/(N-1)*span-pad,wz=y/(N-1)*span-pad,out=Math.max(0,-wx,wx-S,-wz,wz-S);
    const [R,G,C]=cloudPixel(x/N+.17,y/N+.23),opacity=smooth((out-14)/155)*(1-smooth((out-520)/760))*(.50+.43*smooth((R-135)/105));
    const i=4*(y*N+x);pix.data[i]=R;pix.data[i+1]=G;pix.data[i+2]=C;pix.data[i+3]=Math.round(255*opacity);
  }
  ctx.putImageData(pix,0,0);t.hasAlpha=true;t.update(false);textures.push(t);cloudMistTex=t;
  const mist=material('summit-low-cloud-mist','#ffffff',false);mist.diffuseColor=B.Color3.Black();mist.emissiveColor=B.Color3.Black();mist.diffuseTexture=t;mist.emissiveTexture=t;mist.useAlphaFromDiffuseTexture=true;mist.transparencyMode=B.Material.MATERIAL_ALPHABLEND;mist.disableDepthWrite=true;mats.push(mist);
  const layer=plane('summit-cloud-mist',-pad,pad,S+pad,-S-pad,-172,mist);layer.freezeWorldMatrix();

 }
 function iceCliffRim(S,rockTex){
  const {positions,indices,colors,uvs}=summitCliffs(S,ice.land),normals=[];B.VertexData.ComputeNormals(positions,indices,normals,{useRightHandedSystem:true});
  const m=new B.Mesh('world-cliff-rim',scene),v=new B.VertexData();Object.assign(v,{positions,indices,colors,uvs,normals});v.applyToMesh(m);
  const mat=material('rim-rock','#ffffff',true);mat.backFaceCulling=false;mat.twoSidedLighting=true;mat.diffuseTexture=rockTex;mat.specularColor.set(.04,.04,.04);mat.emissiveColor.set(.10,.13,.16);m.material=mat;m.useVertexColors=true;m.isPickable=false;objects.push(m);mats.push(mat);m.freezeWorldMatrix();
 }
 function iceBridges(){
  const groups=new Map(),q=new B.Quaternion(),axis=new B.Vector3(0,1,0),p=new B.Vector3(),sc=new B.Vector3();
  function box(color,x,y,z,sx,sy,sz,yaw=0,extra=null){if(!groups.has(color))groups.set(color,[]);q.copyFrom(extra||B.Quaternion.RotationAxis(axis,yaw));sc.set(sx,sy,sz);p.set(x,y,z);groups.get(color).push(...B.Matrix.Compose(sc,q,p).m)}
  function beam(color,a,b,width){const delta=new B.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);const L=delta.length();if(L<.01)return;const rot=new B.Quaternion();B.Quaternion.FromUnitVectorsToRef(axis,delta.scale(1/L),rot);box(color,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,L,width,0,rot)}
  for(const b of ice.bridges){const L=b.halfLength,W=b.halfWidth,Yaw=Math.atan2(b.s,b.c)*-1;const xyz=(u,v,h=0)=>{const x=b.x+b.c*u-b.s*v,z=b.y+b.s*u+b.c*v;return {x,y:ice.surface(x,z)+h,z}};
   for(let u=-L+4;u<L;u+=8){const p=xyz(u,0,-1.15);box(Math.round(u/8)%3?'#876d53':'#9a8266',p.x,p.y,p.z,7.4,2.3,2*W,Yaw);if(Math.round(u/8)%3===0){const v=Math.sin(u*.13)*(W-22),s=xyz(u,v,.16);box('#dce8e7',s.x,s.y,s.z,4,.4,18+Math.abs(Math.sin(u*.19))*24,Yaw)}}
   for(const sign of [-1,1]){let v=sign*(W-2),a=xyz(-L,v,-4),z=xyz(L,v,-4);beam('#514940',a,z,3.2);
    for(let u of [-L,-L*.5,0,L*.5,L]){const p=xyz(u,v,0),top=xyz(u,v,28+20*(Math.abs(u)/L)**2);beam('#514940',p,top,4.2);box('#e4e8e5',top.x,top.y+1,top.z,5,2.5,5,Yaw);}
    let prev=null;for(let u=-L;u<=L+.01;u+=L/12){let p=xyz(u,v,16+32*(u/L)**2);if(prev)beam('#775c42',prev,p,2.4);if(Math.round(u/(L/12))%2===0)beam('#a08764',xyz(u,v,1),p,1.3);prev=p;}
   }
  }
  for(const [hex,a] of groups){const mat=material('ice-bridge-'+hex,hex,true),mesh=B.MeshBuilder.CreateBox('world-ice-bridge-batch',{size:1},scene);mesh.material=mat;mesh.isPickable=false;mesh.thinInstanceSetBuffer('matrix',new Float32Array(a),16,true);mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();objects.push(mesh);mats.push(mat)}
 }
 function makeWater(sites){if(!sites.length)return;waterCount=sites.length;waterTex=new B.DynamicTexture('water-ripples',128,scene,true);let c=waterTex.getContext();c.fillStyle='#6d9b99';c.fillRect(0,0,128,128);for(let i=0;i<18;i++){c.strokeStyle=i%3===0?'rgba(221,249,224,.50)':'rgba(41,101,112,.22)';c.lineWidth=i%3===0?1.5:1;c.beginPath();for(let x=0;x<=128;x+=4){let y=i*8+2*Math.sin(x*.098+i*1.7);if(x)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()}waterTex.update(false);waterTex.wrapU=B.Texture.WRAP_ADDRESSMODE;waterTex.wrapV=B.Texture.WRAP_ADDRESSMODE;textures.push(waterTex);
 let mat=material('water','#b3d7cc',true);mat.diffuseTexture=waterTex;mat.specularColor=new B.Color3(.45,.55,.55);mat.specularPower=90;mat.emissiveColor=new B.Color3(.06,.11,.12);mat.alpha=.88;mat.disableDepthWrite=true;mats.push(mat);
 const P=[],N=[],U=[],I=[];for(let z of sites){let k=P.length/3;P.push(z.x,.14,z.y);N.push(0,1,0);U.push(.5,.5);for(let i=0;i<=32;i++){let a=i*Math.PI*2/32,x=Math.cos(a)*z.rx*.91,y=Math.sin(a)*z.ry*.91;P.push(z.x+x*Math.cos(z.angle)-y*Math.sin(z.angle),.14,z.y+x*Math.sin(z.angle)+y*Math.cos(z.angle));N.push(0,1,0);U.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));if(i)I.push(k,k+i+1,k+i)}}
 let m=new B.Mesh('water-surfaces',scene),d=new B.VertexData();d.positions=P;d.normals=N;d.uvs=U;d.indices=I;d.applyToMesh(m);m.material=mat;m.isPickable=false;objects.push(m)}
 // Contact shadows are one instanced batch, independent of expensive shadow-map passes.
 let shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;let sg=shadowCanvas.getContext('2d'),grad=sg.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(27,42,35,.48)');grad.addColorStop(.5,'rgba(27,42,35,.27)');grad.addColorStop(1,'rgba(27,42,35,0)');sg.fillStyle=grad;sg.fillRect(0,0,64,64);
 const shadowTex=new B.DynamicTexture('contact-shadow',64,scene,false);shadowTex.getContext().drawImage(shadowCanvas,0,0);shadowTex.hasAlpha=true;shadowTex.update(false);
 const shadowMat=new B.StandardMaterial('contact',scene);shadowMat.disableLighting=true;shadowMat.diffuseTexture=shadowTex;shadowMat.emissiveColor=B.Color3.Black();shadowMat.emissiveTexture=shadowTex;shadowMat.useAlphaFromDiffuseTexture=true;shadowMat.disableDepthWrite=true;shadowMat.backFaceCulling=false;shadowMat.zOffset=-1;
 const shadow=new B.Mesh('contact-instances',scene),sv=new B.VertexData();sv.positions=[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5];sv.indices=[0,1,2,0,2,3];sv.uvs=[0,0,1,0,1,1,0,1];sv.normals=[0,1,0,0,1,0,0,1,0,0,1,0];sv.applyToMesh(shadow);shadow.material=shadowMat;shadow.isPickable=false;shadow.alwaysSelectAsActiveMesh=true;const shadowMatrices=new Float32Array(512*16);shadow.thinInstanceSetBuffer('matrix',shadowMatrices,16,false);shadow.thinInstanceCount=0;shadow.setEnabled(false);
 const fxRing=B.MeshBuilder.CreateTorus('area-energy',{diameter:2,thickness:.025,tessellation:32},scene),fxMat=new B.StandardMaterial('area-energy',scene),fxMatrices=new Float32Array(32*16);fxMat.disableLighting=true;fxMat.emissiveColor=new B.Color3(.42,.72,1);fxMat.diffuseColor=B.Color3.Black();fxMat.alpha=.48;fxMat.disableDepthWrite=true;fxRing.material=fxMat;fxRing.isPickable=false;fxRing.alwaysSelectAsActiveMesh=true;fxRing.thinInstanceSetBuffer('matrix',fxMatrices,16,false);fxRing.thinInstanceCount=0;fxRing.setEnabled(false);
 if(settings.get('areaRing')==='B'||settings.get('areaRingLab')==='1'){
  const original=Uint16Array.from(fxRing.getIndices()),low=compactRimIndices(fxRing.getTotalVertices(),original,32,8);
  if(low){
   const select=on=>{if(fxRing.isDisposed())return false;fxRing.setIndices(on?low:original,null,false);return true;};
   if(settings.get('areaRing')==='B')select(true);
   if(settings.get('areaRingLab')==='1'){
    globalThis.areaRingSelect=select;
    globalThis.areaRingInspect=()=>({triangles:fxRing.getTotalIndices()/3,vertices:fxRing.getTotalVertices(),a:original.length/3,b:low.length/3,instances:fxRing.thinInstanceCount,geometry:fxRing.geometry?.uniqueId,material:fxRing.material?.uniqueId});
    scene.onDisposeObservable.addOnce(()=>{if(globalThis.areaRingSelect===select){delete globalThis.areaRingSelect;delete globalThis.areaRingInspect;}});
   }
  }
 }
 // Actual skinned hero geometry is projected by the ordinary shadow map.
 // Only shadow-pass world positions are compressed toward the foot plane.
 // The environment, visible models, skinning and gameplay remain unchanged.
 let heroShadowStats={count:0,maxLength:0,farWidthRatio:1.10,source:'skinned-native'},heroShadow=null;
 function updateHeroShadows(contacts,sky){
  const light=sky?.sunDirection||[sun.direction.x,sun.direction.y,sun.direction.z];
  const slope=Math.hypot(light[0],light[2])/Math.max(.035,Math.abs(light[1]));
  heroCastScale=Math.min(.86,43/Math.max(1,62*slope));
  heroShadowStats.count=sakuraPresetActive&&sakuraPresetShadows?contacts.filter(z=>z.hero&&!z.fallen).length:0;
  heroShadowStats.maxLength=heroShadowStats.count?Math.min(43,62*slope*heroCastScale):0;
 }
 function updateEffects(effects){let n=Math.min(32,effects.length);fxRing.setEnabled(n>0);if(!n)return;for(let i=0;i<n;i++){let e=effects[i],k=i*16;fxMatrices[k]=e.r;fxMatrices[k+5]=.8;fxMatrices[k+10]=e.r;fxMatrices[k+12]=e.x;fxMatrices[k+13]=1.7+classic.height(e.x,e.y);fxMatrices[k+14]=e.y;fxMatrices[k+15]=1}fxRing.thinInstanceCount=n;fxRing.thinInstanceBufferUpdated('matrix')}
 function minionSurface(x,y){return classic.height(x,y)+classic.minionDeckOffset(x,y)}
 function updateContacts(contacts,reuseHeight=true){
  const count=Math.min(512,contacts.length),m=shadowMatrices,relief=classic.terrainActive;shadow.setEnabled(count>0);if(!count)return;
  for(let i=0;i<count;i++){
   const z=contacts[i],k=i*16,p=z.minion;
   m[k+5]=1;m[k+15]=1;
   if(p){
    const x=z.x,y=z.y,scale=p.scale,c=Math.cos(p.angle||0),s=Math.sin(p.angle||0);
    const ax=c*26*scale,az=s*26*scale,bx=-s*21*scale,bz=c*21*scale;
    let h=0,level=0,fx=0,fz=0,lift=0;
    if(relief){
     const cell=.42,land=classic.minionSurfaceAt(x,y,26*scale*cell),surface=land||minionSurface;
     // The visibility test already sampled the center; only the deck cap is missing.
     h=!reuseHeight||p.terrainY===undefined?surface(x,y):p.terrainY+(land?0:classic.minionDeckOffset(x,y));
     const f=surface(x+ax*cell,y+az*cell),b=surface(x-ax*cell,y-az*cell);
     const l=surface(x+bx*cell,y+bz*cell),r=surface(x-bx*cell,y-bz*cell);
     fx=(f-b)/(2*cell);fz=(l-r)/(2*cell);
     level=Math.max(h,(f+b)*.5,(l+r)*.5);
     if(Math.abs(fx)+Math.abs(fz)>.4){
      const sole=poses.get(p.key)?.sole;
      if(sole)for(let j=0;j<sole.length;j+=3)
       lift=Math.max(lift,fx*sole[j]/26+fz*sole[j+2]/21-scale*sole[j+1]);
      lift=Math.min(3*scale,lift);
     }
    }
    m[k]=ax;m[k+1]=fx;m[k+2]=az;
    m[k+8]=bx;m[k+9]=fz;m[k+10]=bz;
    m[k+12]=x;m[k+13]=level+.14;m[k+14]=y;
    p.floorY=h+lift;
   }else{
    m[k]=z.r*2.2;m[k+1]=m[k+2]=m[k+8]=m[k+9]=0;m[k+10]=z.r*1.6;
    m[k+12]=z.x+2;m[k+13]=.045+(z.lift||0)+classic.height(z.x,z.y);m[k+14]=z.y+3;
   }
  }
  shadow.thinInstanceCount=count;shadow.thinInstanceBufferUpdated('matrix');
 }
 const jungleModels=new Map(),jungleUnits=new Map(),debris=[],final04Cache=new Map(),final04FX=new Map();const jungleDebrisQA=settings.get('jungleDebrisPoolQA')==='1';let jungleDebrisPoolActive=settings.get('jungleDebrisPool')==='1';const jungleDebrisPool=jungleDebrisPoolActive||jungleDebrisQA?createJungleDebrisPool(B,scene):null;let final04Current=null,final04Tier=null,final04FXEnabled=false;let jungleWorld=null,jungleReady=false,jungleNativeOnly=false,jungleLordRecovery=null;
 const jungleRequest=new AbortController();let archiveRequest=new AbortController();
 jungleRequest.signal.addEventListener('abort',()=>archiveRequest.abort(jungleRequest.signal.reason),{once:true});
 scene.onDisposeObservable.addOnce(()=>jungleRequest.abort());
 function jungleType(z){if(isEnergyGolem(z)&&jungleModels.has('energygolem'))return 'energygolem';return z.kind==='lord'?'lord':z.kind==='guardian'?'lord2':/черепаха|энергоголем/i.test(z.name)?'cherepaha':/жук|скарабей/i.test(z.name)?'juk':null}
 const jungleCanceled=()=>scene.isDisposed||jungleRequest.signal.aborted;
 const archiveCanceled=signal=>jungleCanceled()||signal.aborted;
 async function loadJungleContainer(type,raw,signal=jungleRequest.signal,target=jungleModels){
  if(jungleCanceled()||signal.aborted)return;
  const url=URL.createObjectURL(new Blob([raw],{type:'model/gltf-binary'}));
  try{
   const a=await B.SceneLoader.LoadAssetContainerAsync('',url,scene,undefined,'.glb');
   if(jungleCanceled()||signal.aborted){a.dispose();return}
   if(!a.meshes.some(m=>m.getTotalVertices()>0)||!a.animationGroups.length){a.dispose();throw Error('Invalid jungle GLB: '+type)}
   target.set(type,a);
  }finally{URL.revokeObjectURL(url)}
 }
 async function prepareEnergyGolem(w){
  if(jungleCanceled()||!w.camps?.some(isEnergyGolem)||jungleModels.has('energygolem'))return;
  try{
   const file=new URL('./classic-monsters/energygolem.glb.gz?v=1',import.meta.url);
   const response=await fetch(file,{signal:jungleRequest.signal});
   if(!response.ok)throw Error('GLB '+response.status);
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(jungleCanceled())return;
   const data=bytes[0]===31&&bytes[1]===139?
    await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
   await loadJungleContainer('energygolem',data);
  }catch(e){if(!jungleCanceled())console.warn('Classic Energy Golem GLB fallback',e);}
 }
 async function loadJungleArchive(types,bytes=null,signal=archiveRequest.signal){
  if(archiveCanceled(signal))return;
  if(!window.JSZip)await new Promise((resolve,reject)=>{
   const el=document.createElement('script');
   const clean=()=>{signal.removeEventListener('abort',abort);el.onload=el.onerror=null;};
   const abort=()=>{clean();el.remove();resolve();};
   el.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
   el.onload=()=>{clean();resolve();};
   el.onerror=()=>{clean();el.remove();reject(new Error('JSZip unavailable'));};
   signal.addEventListener('abort',abort,{once:true});document.head.append(el);
  });
  if(archiveCanceled(signal))return;
  if(!bytes){
   const response=await fetch('./LAST_CITY_anatomy_v2.zip',{signal});
   if(!response.ok)throw Error('ZIP '+response.status);
   bytes=await response.arrayBuffer();
  }
  if(archiveCanceled(signal))return;
  const zip=await window.JSZip.loadAsync(bytes);
  const entries=Object.values(zip.files);
  for(const type of types){
   if(archiveCanceled(signal))return;
   const entry=entries.find(e=>!e.dir&&e.name.split('/').pop().toLowerCase()===type+'_rigged.glb');
   if(entry)await loadJungleContainer(type,await entry.async('uint8array'),signal);
  }
 }
 async function prepareJungle(rangeTask,nativeTask,signal){
  if(jungleReady)return;jungleReady=true;
  try{
   if(!rangeTask){await loadJungleArchive(CLASSIC_JUNGLE_TYPES,null,signal);return}
   const [piece,nativeLord]=await Promise.all([rangeTask,nativeTask]);
   if(archiveCanceled(signal))return;
   if(piece?.kind==='range'){
    for(const type of JUNGLE_PACK_RANGE.types){
     if(archiveCanceled(signal))return;
     try{await loadJungleContainer(type,await unpackJungleMember(piece.bytes,type),signal)}catch(e){if(!archiveCanceled(signal))console.warn('Jungle range fallback:',type,e)}
    }
   }
   if(archiveCanceled(signal))return;
   jungleNativeOnly=Boolean(nativeLord);
   const missing=jungleArchiveFallback(jungleModels,nativeLord);
   if(missing.length&&!archiveCanceled(signal))await loadJungleArchive(missing,piece?.kind==='full'?piece.bytes:null,signal);
  }catch(e){if(!archiveCanceled(signal))console.warn('Jungle GLB fallback',e)}
 }
 async function prepareFinal04Jungle(nativeTask,signal){
  const target=final04Current,lod=final04Tier;const nativeLord=await nativeTask;if(!target||archiveCanceled(signal))return;
  jungleNativeOnly=Boolean(nativeLord);
  await prepareFinal04({lod,nativeLord:Boolean(nativeLord),signal,loaded:target,load:async(type,url)=>{
   const r=await fetch(url,{signal,priority:'low'});if(!r.ok)throw Error('Final04 '+r.status);
   await loadJungleContainer(type,await r.arrayBuffer(),signal,target);
  },loadFallback:types=>{const remaining=types.filter(t=>!jungleModels.has(t));return remaining.length?loadJungleArchive(remaining,null,signal):undefined},onError:(type,e)=>console.warn('Final04 legacy fallback:',type,e)});
  if(final04FXEnabled&&!archiveCanceled(signal))for(const type of ['juk','lord2',...(!nativeLord?['lord']:[])]){if(archiveCanceled(signal))break;if(!target.has(type)||final04FX.has(type))continue;try{const r=await fetch('./classic-final04/'+type+'_fx.glb?v=1',{signal,priority:'low'});if(!r.ok)throw Error('FX '+r.status);await loadJungleContainer(type,await r.arrayBuffer(),signal,final04FX)}catch(e){if(!archiveCanceled(signal))console.warn('Final04 FX asset fallback:',type,e)}}
 }
 function candidateJungle(w,type){return final04Enabled(w.index,settings.get('final04'))?final04Current?.get(type):null}
 function spawnDebris(z,type,time=0,samples=null,contact=false){const colors={juk:[.7,.48,.15],lord:[.35,.48,.3],lord2:[.8,.25,.08],energygolem:[.18,.68,.53],cherepaha:[.3,.65,.75]};const count=Math.min(10,80-debris.length),seed=Math.imul(Math.round(z.x*1024),73856093)^Math.imul(Math.round(z.y*1024),19349663)^Math.round(time*600)^type.split('').reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0),0),planned=samples??(jungleDebrisPoolActive?sampleJungleFragments(seed,count):null);for(let i=0;i<count;i++){const sample=planned?.[i],size=sample?.size??(3+Math.random()*5);let m,mat,pooled=false;if(jungleDebrisPoolActive&&jungleDebrisPool){const q=jungleDebrisPool.take(type,colors[type],size,[z.x,classic.height(z.x,z.y)+12,z.y]);if(q){m=q.m;mat=q.material;pooled=true}}if(!m){m=B.MeshBuilder.CreateBox('jungle-fragment',{size},scene);mat=new B.StandardMaterial('fragment',scene);mat.diffuseColor=new B.Color3(...colors[type]);m.material=mat;m.position.set(z.x,classic.height(z.x,z.y)+12,z.y)}debris.push({m,mat,...(pooled?{pooled:true,size}:{}),...(contact?{contactSize:size}:{}),vx:sample?.vx??((Math.random()-.5)*85),vz:sample?.vz??((Math.random()-.5)*85),vy:sample?.vy??(35+Math.random()*55),life:1.6})}}
 // Shared stock motion/lifetime path; QA samples actual renderer fragments only.
 function advanceJungleFragments(dt){for(let i=debris.length-1;i>=0;i--){const d=debris[i];if(d.contactSize)stepJungleFragmentContact(d,dt,classic.height);else{d.life-=dt;d.vy-=dt*130;d.m.position.x+=d.vx*dt;d.m.position.z+=d.vz*dt;d.m.position.y=Math.max(classic.height(d.m.position.x,d.m.position.z)+2,d.m.position.y+d.vy*dt);d.m.rotation.x+=dt*4;d.m.rotation.z+=dt*3;if(d.life<.4)d.m.scaling.setAll((d.size??1)*Math.max(.01,d.life/.4));}if(d.life<=0){if(d.pooled)jungleDebrisPool.release(d.m);else{d.m.dispose();d.mat.dispose()}debris.splice(i,1)}}}
 function clearJungleFragments(){for(const d of debris)if(d.pooled)jungleDebrisPool.release(d.m);else{d.m.dispose();d.mat.dispose()}debris.length=0;jungleDebrisPool?.reset();}
 if(jungleDebrisQA)window.jungleDebrisPoolQA={
  inspect:()=>({pool:jungleDebrisPool.info(),active:jungleDebrisPoolActive,rows:debris.map(d=>{const m=d.m,b=m.getBoundingInfo().boundingBox.extendSize,p=m.position,r=m.rotation,k=m.scaling;return {id:m.uniqueId,material:m.material.uniqueId,geometry:m.geometry?.uniqueId??null,position:[p.x,p.y,p.z],rotation:[r.x,r.y,r.z],size:[2*b.x*k.x,2*b.y*k.y,2*b.z*k.z],velocity:[d.vx,d.vy,d.vz],life:d.life,grounded:!!d.grounded,color:m.material.diffuseColor.asArray(),enabled:m.isEnabled()}})}),
  sample:({lane,x,y,type,seed,steps})=>{if(!['A','B','C'].includes(lane)||!Number.isFinite(x)||!Number.isFinite(y)||!Number.isInteger(seed)||!Number.isInteger(steps)||steps<0||steps>120)return false;
   clearJungleFragments();jungleDebrisPoolActive=lane!=='A';spawnDebris({x,y},type,0,sampleJungleFragments(seed,10),lane==='C');
   for(let i=0;i<steps;i++)advanceJungleFragments(1/60);return true;
  },reset:()=>{clearJungleFragments();jungleDebrisPoolActive=settings.get('jungleDebrisPool')==='1';return true;}
 };
 let jungleTime=0;
 function updateJungle(w,v){if(!jungleDebrisQA)jungleDebrisPoolActive=next6SakuraFlag(settings,'jungleDebrisPool',w.index);if(jungleWorld!==w.id){for(const u of jungleUnits.values()){stopMonsterFX(u);u.root.dispose();u.groups.forEach(g=>g.dispose());u.skeletons.forEach(g=>g.dispose())}jungleUnits.clear();if(jungleDebrisPool)clearJungleFragments();jungleWorld=w.id}const dt=Math.min(.05,Math.max(0,v.time-jungleTime));jungleTime=v.time;const hide=new Set();for(const z of [...(v.camps||[]),...(v.bosses||[])]){const type=jungleType(z),candidate=candidateJungle(w,type),a=scarabView.has(z)||lordView.has(z)?null:(candidate||jungleModels.get(type));if(!a)continue;let u=jungleUnits.get(z);if(!u&&z.hp>0){const root=new B.TransformNode('jungle-'+type,scene),inst=a.instantiateModelsToScene(n=>'jungle-'+n,false,{doNotInstantiate:true});let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity);for(const n of inst.rootNodes){n.parent=root;for(const m of n.getChildMeshes(false)){if(!m.getTotalVertices())continue;m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,b.minimumWorld);max=B.Vector3.Maximize(max,b.maximumWorld)}}if(!Number.isFinite(min.y)){root.dispose();continue}const k=(type==='energygolem'?ENERGY_GOLEM_HEIGHT:type==='lord'?140:type==='lord2'?155:type==='cherepaha'?90:42)/Math.max(.01,max.x-min.x,max.y-min.y,max.z-min.z);for(const n of inst.rootNodes){n.position.subtractInPlace(new B.Vector3((min.x+max.x)/2,min.y,(min.z+max.z)/2))}root.scaling.setAll(k);if(candidate)inst.animationGroups.forEach(g=>g.stop());u={root,type,final04:!!candidate,reviveUntil:0,fxOffset:new B.Vector3(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2),visualHeight:(max.y-min.y)*k,groups:inst.animationGroups,skeletons:inst.skeletons,active:null,alive:true,x:z.x,y:z.y};u.contact=bindFeet(B,scene,root,inst.skeletons[0],type);if(w.index===0&&type==='lord2'){const obs=scene.onBeforeRenderObservable.add(()=>{if(!u.alive||!root.isEnabled())return;u.groundContact??=makeCorpseContact(root.getChildMeshes().filter(m=>m.skeleton&&m.getTotalVertices()),root,(x,z)=>classic.height(x,z));const y=root.position.y;u.groundContact(0);root.position.y=y+Math.max(0,Math.min(5,root.position.y-y));});root.onDisposeObservable.addOnce(()=>scene.onBeforeRenderObservable.remove(obs));}if(type==='juk'&&isOreBeetle(z)){u.oreDeath=makeOreBeetleDeath(B,scene,inst.skeletons[0]);if(u.oreDeath)u.groups.push(u.oreDeath)}jungleUnits.set(z,u);ownerLifeDriver?.observe(root,'registered')}if(!u)continue;if(u.contact)u.contact.on=false;if(z.hp<=0){
 const boss=type==='lord'||type==='lord2';
 if(u.alive){
  u.guardianCast=null;u.alive=false;u.reviveUntil=0;u.fell=v.time;u.fade?.stop();u.fade=null;
  u.prior=u.active;
  u.active=u.oreDeath||u.groups.find(g=>/death/i.test(g.name));
  u.duration=type==='juk'?1.38:boss?2.08:1.76;
  u.parts??=u.root.getChildMeshes().map(m=>[m,m.visibility]);
  u.shattered=false;stopMonsterFX(u);u.hasBreak=!!(u.final04&&final04FXEnabled&&playMonsterFX(u,final04FX.get(type),u.fxOffset,'Break',u.duration));
  if(u.active){
   u.active.start(false,1.5/u.duration);if(type==='energygolem'||u.active===u.oreDeath)u.active.pause();
   u.active.setWeightForAllAnimatables(0);
  }
 }
 const age=v.time-u.fell;if(u.active&&(type==='energygolem'||u.active===u.oreDeath))u.active.goToFrame(u.active.from+(u.active.to-u.active.from)*Math.min(1,age/u.duration));
 if(u.prior){
  const mix=Math.min(1,age/.14);
  u.prior.setWeightForAllAnimatables(1-mix);
  u.active?.setWeightForAllAnimatables(mix);
  if(mix===1){u.prior.stop();u.prior=null}
 }
 // Ground the native golem and authored ore-beetle collapse with existing skinned-corpse probes.
 // Reset to the terrain every frame so corrections never accumulate through the fade.
 if(w.index===0&&(type==='energygolem'||u.active===u.oreDeath&&u.oreDeath)&&u.root.isEnabled()){
  u.root.position.y=classic.height(z.x,z.y);
  u.deathContact??=makeCorpseContact(u.root.getChildMeshes().filter(m=>m.skeleton&&m.getTotalVertices()),u.root,(x,y)=>classic.height(x,y));
  u.deathContact(age);
 }
 if(!u.shattered&&age>=u.duration*.72){if(!u.hasBreak)spawnDebris(z,type,v.time,null,jungleDebrisPoolActive&&next6SakuraFlag(settings,'jungleDebrisContact',w.index));u.shattered=true}
 if(age<u.duration)continue;
 const fade=Math.min(1,(age-u.duration)/(boss?.78:.46));
 if(u.root.isEnabled())for(const [m,original] of u.parts)m.visibility=original*(1-fade*fade*(3-2*fade));
 if(fade===1&&u.root.isEnabled()){u.root.setEnabled(false);u.active?.stop();u.active=null}
 continue
}
const spawn=globalThis.ClassicLivingRespawn?.arrival(z,v.time);
if(!u.alive){
 u.prior?.stop();u.prior=null;u.active?.stop();u.active=null;
 for(const [m,original] of u.parts)m.visibility=original;
 if(u.final04){stopMonsterFX(u);beginRevive(u,v.time,z);}
}
if(spawn||u.spawnTint){
 u.parts??=u.root.getChildMeshes().map(m=>[m,m.visibility]);
 const clarity=spawn?Math.min(1,.24+spawn.phase*3.1):1;
 for(const [m,original] of u.parts)m.visibility=original*clarity;u.spawnTint=clarity<1;
}
u.alive=true;u.root.setEnabled(true);u.root.position.set(z.x,classic.height(z.x,z.y),z.y);if(ownerLife&&!u.ownerLifeVisible){ownerLifeDriver.observe(u.root,'visible');u.ownerLifeVisible=true;}const targetYaw=-(z.angle||0)+Math.PI/2+(type==='energygolem'?Math.PI:0),delta=targetYaw-u.root.rotation.y;
 u.root.rotation.y+=u.active?Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*10)):delta;
 const travelled=Math.hypot(z.x-u.x,z.y-u.y),moving=travelled>.1;u.x=z.x;u.y=z.y;const wasGuardianCast=u.guardianCast;const guardianCast=type==='lord2'&&!z.devMonsterClip?guardianCastVisual(wasGuardianCast,z,v.time):null;u.guardianCast=guardianCast;let action=guardianCast?'Attack':type==='energygolem'?energyGolemClip(z,v.time,spawn):z.flash>v.time?'HitReaction':z.swing>v.time-.6?'Attack':z.monsterAction||(moving?'Walk':'Idle');if(u.final04&&!z.devMonsterClip)action=reviveAction(u,action,moving,u.groups.some(g=>/(?:^|[-_: ])Revive$/i.test(g.name)),v.time);const g=u.groups.find(g=>g.name===z.devMonsterClip)||u.groups.find(g=>g.name.toLowerCase().includes(action.toLowerCase()))||u.groups.find(g=>/idle/i.test(g.name))||u.groups[0];if(g&&(g!==u.active||(action==='Attack'&&!guardianCast&&u.swing!==z.swing)||Boolean(guardianCast)!==Boolean(wasGuardianCast))){
 u.fade?.stop();u.fade=u.active===g?null:u.active;
 if(!u.fade)g.stop();
 const wasRevive=!!u.active&&/(?:^|[-_: ])Revive$/i.test(u.active.name);if(wasRevive&&action!=='Revive')stopMonsterFX(u);if(action==='Revive'&&u.final04&&final04FXEnabled)playMonsterFX(u,final04FX.get(type),u.fxOffset,'Reform',1.5);
 u.active=g;u.swing=z.swing;u.changed=v.time;
 g.start(action!=='Attack'&&action!=='HitReaction'&&action!=='Revive');if(type==='energygolem'||guardianCast)g.pause()
}
if(g){
 if(u.fade){
  const mix=Math.min(1,Math.max(0,(v.time-u.changed)/.12));
  u.fade.setWeightForAllAnimatables(1-mix);g.setWeightForAllAnimatables(mix);
  if(mix===1){u.fade.stop();u.fade=null}
 }else g.setWeightForAllAnimatables(1);
 if(guardianCast)g.goToFrame(g.from+guardianCast.frame*(g.to-g.from));
 else if((action==='Walk'||action==='Run')&&!(type==='energygolem'&&z.devMonsterClip)){
  const stride=({lord:59,lord2:76,juk:14,cherepaha:26,energygolem:ENERGY_GOLEM_STRIDE})[type]*(action==='Run'?1.45:1);
  u.phase=((u.phase||0)+Math.min(travelled,8)/stride)%1;
  if(u.contact)Object.assign(u.contact,{on:true,phase:u.phase,stride,run:action==='Run',height:(x,y)=>classic.height(x,y)});
  g.pause();g.goToFrame(g.from+u.phase*(g.to-g.from))
 }else if(type==='energygolem')g.goToFrame(g.from+energyGolemPhase(action,z,v.time,u.changed,spawn)*(g.to-g.from));
 else g.speedRatio=1;
}hide.add('monster:'+z.kind+':'+(z.name||'')+':'+(z.type||''))}advanceJungleFragments(dt);return hide}
 let partyFoxRenderer=null,partyLastRender=null;
 let debugSkeleton=null,debugCollision=null,debugID=-1;
 const debugColor=new B.Color3(1,.84,.17),debugRim=new B.Color3(.2,.95,.85);
 function characterDebug(d){
  if(!d||!d.skeleton){debugSkeleton?.dispose();debugSkeleton=null;debugID=-1;}
  if(!d||!d.collision){debugCollision?.dispose();debugCollision=null;}
  if(!d)return;
  const h=d.hero;
  if(d.collision){
   const y=classic.height(h.x,h.y)+.8,points=[];
   for(let i=0;i<=36;i++){const a=i*Math.PI*2/36;points.push(new B.Vector3(h.x+Math.cos(a)*d.radius,y,h.y+Math.sin(a)*d.radius))}
   debugCollision=B.MeshBuilder.CreateLines('dev-body-radius',{points,updatable:true,instance:debugCollision||undefined},scene);
   debugCollision.color=debugRim;debugCollision.isPickable=false;debugCollision.renderingGroupId=3;
  }
  if(d.skeleton){
   const u=customHeroes.get(d.id),rig=heroRigs.get(d.id);
   const mesh=u?.a.meshes.find(m=>m.skeleton)||rig?.mesh;
   const sk=mesh?.skeleton;
   if(!sk||!mesh.isEnabled())return;
   sk.prepare(true);mesh.computeWorldMatrix(true);
   const lines=[];
   for(const bone of sk.bones){const parent=bone.getParent();if(parent)lines.push([parent.getAbsolutePosition(mesh),bone.getAbsolutePosition(mesh)])}
   if(!lines.length)return;
   if(debugID!==d.id){debugSkeleton?.dispose();debugSkeleton=null;debugID=d.id;}
   debugSkeleton=B.MeshBuilder.CreateLineSystem('dev-hero-skeleton',{lines,updatable:true,instance:debugSkeleton||undefined},scene);
   debugSkeleton.color=debugColor;debugSkeleton.isPickable=false;debugSkeleton.renderingGroupId=3;
  }
 }
 function heroClips(id){
  const actual=customHeroes.get(id)?.a.animationGroups;
  if(actual)return actual.map(g=>g.name);
  if(id===1&&roninGLB?.clips)return roninGLB.clips;
  return heroRigs.get(id)?.clips||[];
 }
 function updatePartyFoxRender(v,grounded){
  if(!rigEnabled){partyFoxRenderer?.hide();return;}
  const visualClock=v.heroTime??v.time,dt=partyLastRender===null?1/60:Math.max(0,visualClock-partyLastRender);
  partyLastRender=visualClock;
  if(!partyFoxRenderer&&v.partyFoxes?.length){
   partyFoxRenderer=createFoxRenderer({B,scene,max:10,visibleDistance:450,groundY:classic.height,...(ownerLife?{onOwnerLife:(root,stage)=>ownerLifeDriver.observe(root,stage)}:{})});
   scene.onDisposeObservable.addOnce(()=>partyFoxRenderer.dispose());
  }
  partyFoxRenderer?.sync(v.partyFoxes||[],{x:v.cam.x,z:v.cam.y},dt||1/60,Math.max(0,visualClock-v.time),grounded);
 }
 function render(w,v,data,detail){ownerLifeDriver?.beforeFrame(v.ownerLifeContext,!!(kickoffOwnerWarmup&&eligibleKickoff(v.ownerLifeContext)&&shaderOwnerWarmupReport?.active&&w.index===0&&window.classicHUD?.quality==='Ultra'&&stableFogFor(w)));let now=performance.now();if(detail)detail.engineBegin=now;if(last&&now-last<500){let dt=now-last;avg=avg*.92+dt*.08;samples.push(dt);if(samples.length>180)samples.shift()}last=now;const sameTerrain=worldId===w.id;if(!sameTerrain)setup(w);if(frame%30===0&&samples.length){calls=meter.drawCallsCounter?.current||0;meanFPS=Math.round(1000*samples.length/samples.reduce((a,b)=>a+b,0));let a=samples.slice().sort((x,y)=>x-y);p95=a[Math.min(a.length-1,Math.floor(a.length*.95))];p99=a[Math.min(a.length-1,Math.floor(a.length*.99))];let slow=a.slice(-Math.max(1,Math.ceil(a.length*.01)));fps1low=1000/(slow.reduce((x,y)=>x+y,0)/slow.length)}
  if(frame>30&&now-lastChange>1800){const budget=1000/(window.classicHUD?.limit||120);if(avg>budget*1.23&&cpu<avg*.85)scale=Math.max(fast?.52:mobile?.60:.72,scale-.04);else if(avg<budget*1.05)scale=Math.min(fast?.88:1,scale+.02);if(shadowGen&&!sakuraPresetActive){if(avg>24)scene.shadowsEnabled=false;else if(avg<17.4)scene.shadowsEnabled=true}if(post&&!sakuraPresetUltra){if(avg>23)post.bloomEnabled=false;else if(avg<17.4)post.bloomEnabled=true}lastChange=now}
  if(detail)detail.setupEnd=performance.now();
  const res=settings.get('native')==='1'?1:Math.min(scale,({Low:.58,Medium:.78,High:.92,Ultra:1})[window.classicHUD?.quality]||1);const full=settings.get('native')==='1';
  let rw=Math.max(1,Math.round((full?canvas.clientWidth*devicePixelRatio:v.width*res)/2)*2),rh=Math.max(1,Math.round((full?canvas.clientHeight*devicePixelRatio:v.height*res)/2)*2);if(canvas.width!==rw||canvas.height!==rh){if(detail)detail.resized=true;engine.setSize(rw,rh,true);}if(detail)detail.resizeEnd=performance.now();
  let W=v.cw/v.scale,H=v.ch/v.scale,offset=H*.045,cx=v.cam.x,cy=-v.cam.y,d=5500;const camY=ice?ice.surface(cx,-cy):0;
  const farView=settings.get('farview')==='1'?distanceView(w.index,w.size,v.thirdPerson,fortressOn(w.index,settings)):null;
  if(v.thirdPerson){const q=v.thirdPerson;camera.mode=B.Camera.PERSPECTIVE_CAMERA;camera.fov=q.fov;camera.maxZ=farView?.far??q.far;camera.position.set(q.eye.x,q.eye.z,q.eye.y);camera.setTarget(new B.Vector3(q.target.x,q.target.z,q.target.y));}
  else{camera.mode=B.Camera.ORTHOGRAPHIC_CAMERA;camera.maxZ=13000;camera.orthoLeft=-W/2;camera.orthoRight=W/2;camera.orthoTop=H/2+offset;camera.orthoBottom=-H/2+offset;camera.position.set(cx-v.sa*v.cos*d,v.sin*d+camY,-cy+v.ca*v.cos*d);camera.setTarget(new B.Vector3(cx,camY,-cy));}
  camera.getProjectionMatrix(true);minionLighting?.syncCameraMode();rubbleLighting?.syncCameraMode();heroCameraBinding?.syncCameraMode();oniCoverBinding?.syncCameraMode();if(detail)detail.cameraEnd=performance.now();
  if(cloudSeaTex){cloudSeaTex.uOffset=v.time*.000095;cloudSeaTex.vOffset=v.time*.000043;}if(waterTex){waterTex.uOffset=v.time*.023;waterTex.vOffset=v.time*.011}const sky=skyFor(w,v);lampPilot?.update(sky);if(farView)updateDistantView(w,v,farView,sky,rw/Math.max(1,rh));if(w.index===0&&settings.get('nature2')==='1'){natureMoon??=createNatureMoon(B,scene,camera);}natureMoon?.update(w.index,v.thirdPerson,sky);thirdHorizon?.update(w.index,v.thirdPerson,rw,rh,sky,camera);if(detail)detail.distanceEnd=performance.now();if(shadowGen&&frame%2===0){
   if(ice&&sky){const d=sky.sunDirection;sun.position.set(v.cam.x-d[0]*1000,camY-d[1]*1000,v.cam.y-d[2]*1000);}
   else if(sky&&window.classicHUD?.dayNight!=='day'){const d=sky.sunDirection;sun.position.set(v.cam.x-d[0]*1000,-d[1]*1000,v.cam.y-d[2]*1000);}
   else sun.position.set(v.cam.x-450,900,v.cam.y+350)
  }if(localLight){let e=v.effects?.[0];localLight.intensity=e?e.life*.75:0;if(e)localLight.position.set(e.x,26,e.y);
   if(pulseEnabled){
    localLight.diffuse.set(.4,.7,1);
    let peak=0,winner=null,winnerPhase=0;
    for(const f of v.combatFx||[]){
     if(f.mode!=='ultimate'||!castColors[f.style]||!f.a)continue;
     const dt=(1-f.life)*f.max-f.windup;
     if(!(dt>0&&dt<.36))continue;
     const u=dt/.36;
     const envelope=cineLight&&groundPulse?Math.sin(Math.PI*Math.sqrt(u))*(1-.44*u):null;
     const power=(envelope??(groundPulse?Math.min(1,u/.12)*(1-u)*(1-u)*1.15:Math.sin(Math.PI*Math.sqrt(u))))*(v.quietLight?.22:.72);
     if(power<=peak)continue;
     peak=power;winner=f;winnerPhase=u;
    }
    if(winner){
     const f=winner,u=winnerPhase,dt=u*.36;
     localLight.diffuse.copyFrom(castColors[f.style]);
     const d=f.cone?Math.min(85,f.reach*.36)*(cineLight?u*(2-u):u):0;
     const lx=f.a.x+d*Math.cos(f.angle||0),lz=f.a.y+d*Math.sin(f.angle||0);
     const ground=groundPulse&&w.index===0&&classic?.height?classic.height(lx,lz):0;
     localLight.position.set(lx,Number.isFinite(ground)?ground+36:36,lz);
    }
    if(peak>0)localLight.intensity=peak;
   }
  }if(w.index===0&&settings.get("legacyWorld")!=="1")classic.update(v,sky);campArt.sync(w,ice?w.bosses:undefined);campArt.update({x:v.cam.x,z:v.cam.y},Math.hypot(W,H)*.72+105,v,Math.min(.1,avg*.001));atmosphere.update(v,w,classic.height,sky);lastSnowTrackTime=v.heroTime??v.time??0;snowTrackCount=snowTracks?.update(v)||0;if(detail)detail.worldEnd=performance.now();updateContacts(v.contacts||[],sameTerrain);updateHeroShadows(v.contacts||[],sky);updateEffects(v.effects||[]);let newPet=fox&&rigEnabled?v.fox:null;if(newPet){fox.setVariant?.(newPet.variant);fox.update(newPet,v.heroTime??v.time,(x,y)=>classic.height(x,y));fox.root.position.y+=classic.height(newPet.x,newPet.y)}else fox?.hide();nightHuntView.sync(w,v);wolfView.sync(w,v);scarabView.sync(w,v);lordView.sync(w,v.siegeLord?{...v,bosses:[...(v.bosses||[]),v.siegeLord]}:v);if(jungleNativeOnly&&!jungleLordRecovery&&!jungleModels.has('lord')&&!candidateJungle(w,'lord')&&(v.bosses||[]).some(z=>z.kind==='lord'&&z.hp>0&&!lordView.has(z))){
   jungleLordRecovery=withJungleArchiveBudget(archiveRequest,signal=>loadJungleArchive(['lord'],null,signal)).catch(e=>{if(!scene.isDisposed)console.warn('Jungle Lord recovery',e)});
  }plasmaView.sync(w,v);droneView.sync(w,v);const jungleHidden=updateJungle(w,v);v.poses=(v.poses||[]).filter(p=>!wolfView.has(p.neutral)&&!scarabView.has(p.neutral)&&!lordView.has(p.neutral)&&!plasmaView.has(p.neutral)&&!droneView.has(p.neutral)&&!jungleHidden.has(p.key));updatePoses(updateTowerKit(newPet?(v.poses||[]).filter(p=>!p.key.startsWith('p1:')):v.poses||[],v.time,fortressOn(w.index,settings)));updateRigs(v.heroes||[],v.heroTime??v.time,w.index===0);updatePartyFoxRender(v,w.index===0);if(w.index===0&&v.bushLife){bushInsect??=makeBushLifeVisual(B,scene);bushInsect.update(v.bushLife,v.heroTime??v.time,classic.height);}else bushInsect?.hide();characterDebug(v.characterDebug);updateRaw(data);engine.beginFrame();
 let categorySample=false,sceneStart=0;
 if(categoryProbe){try{categorySample=categoryProbe.begin(frame,now,{shadowExpected:!!shadowGen&&scene.shadowsEnabled,shadowObserved:!!categoryShadowMap&&categoryShadowMap===shadowGen?.getShadowMap()});if(categorySample)sceneStart=performance.now()}catch{categoryProbe=null;categorySample=false}}
 if(phoneOwnersEnabled){if(detail){phoneOwnerTrace??=installPhoneShaderOwners(B,scene,{enabled:true});phoneOwnerTrace.begin();}else if(phoneOwnerTrace)stopPhoneOwners();}
 const finishCompile=detail?observeShaderCompile(engine):null;if(detail)detail.actorEnd=performance.now();
 try{scene.render();ownerLifeDriver?.afterFrame()}finally{
  if(detail){detail.sceneEnd=performance.now();Object.assign(detail,finishCompile());if(phoneOwnerTrace){const o=phoneOwnerTrace.end();o.matchedObserver=o.supported===true&&o.after===detail.shaderCompiles;if(!o.matchedObserver)o.complete=false;detail.phoneShaderOwners=o;}}
  try{if(categorySample&&categoryProbe)categoryProbe.end({cameraMode:camera.mode===B.Camera.PERSPECTIVE_CAMERA?'third-person':'overhead',simulationSpeed:Number(document.getElementById('speed')?.value),quality:window.classicHUD?.quality,resolution:canvas.width+'×'+canvas.height,renderScale:Math.round(canvas.width/Math.max(1,canvas.clientWidth||canvas.width)*100),frameCap:window.classicHUD?.limit,shadows:!!shadowGen&&scene.shadowsEnabled,zoom:v.zoom,activeIndices:scene.getActiveIndices(),meterDraws:meter.drawCallsCounter?.current,rigTriangles,poseTriangles,rawTriangles,sceneWallMs:performance.now()-sceneStart})}catch{categoryProbe=null}finally{engine.endFrame()}
 }cpu=cpu*.9+(performance.now()-now)*.1;frame++;if(detail)detail.engineEnd=performance.now();return true
 }
 async function prepare(w,templates,progress,specs,timing){
  const markStartup=createStartupStageTrace(timing);
  stableFog?.prepare(stableFogFor(w));
  const tick=()=>new Promise(r=>setTimeout(r,0));
  if(phoneOwnerTrace)stopPhoneOwners();
  heroCameraBinding?.reset();oniCoverBinding?.reset();minionLighting?.reset();rubbleLighting?.reset();lampPilot?.dispose();lampPilot=null;lampPilotStatus={active:false,reason:'disabled'};heroLampStatus={active:false,reason:'disabled'};
  // Same-profile renderer can persist from the preceding match. Restore only
  // its exact cached Mayk authored visibility before selecting/warming owners.
  if(heroCoverAlpha){const prior=customHeroes.get(1);if(prior?.root?.name==='custom-hero-1'&&prior.stealthAlpha!==1&&Array.isArray(prior.stealthParts)&&prior.stealthParts.length)stealthMeshVisibility(prior,[],1);}
  if(oniCoverBinding){const prior=customHeroes.get(3);if(prior?.root?.name==='custom-hero-3'&&prior.stealthAlpha!==1&&Array.isArray(prior.stealthParts)&&prior.stealthParts.length)stealthMeshVisibility(prior,[],1);}
  if(archiveRequest.signal.aborted&&!jungleCanceled()){
   // A deadline affects this match only. A fresh match may have a healthy connection.
   archiveRequest=new AbortController();jungleReady=false;jungleLordRecovery=null;
  }
  const archive=archiveRequest;
  const final04On=final04Enabled(w.index,settings.get('final04'));
  final04Tier=final04On?final04LOD(mobile,window.classicHUD?.quality):null;
  final04FXEnabled=final04On&&window.classicHUD?.quality!=='Low'&&settings.get('final04FX')!=='0';
  if(final04Tier&&!final04Cache.has(final04Tier))final04Cache.set(final04Tier,new Map());
  final04Current=final04Tier?final04Cache.get(final04Tier):null;
  const range=!final04On&&!jungleReady&&mobile&&settings.get('classicJungleAssets')!=='original'&&typeof DecompressionStream==='function'?
   fetchJungleRange(headers=>fetch('./LAST_CITY_anatomy_v2.zip',{headers,priority:'low',signal:archive.signal})):null;
  markStartup('reset-and-archive-init');
  progress(18,'Карта и текстуры');await tick();if(w.index===0&&!engine.isWebGPU){shaderRetention??=retainPbrEffects(engine,64,{retainPerspectiveFoliage:settings.get('perspectiveRetention')==='1',maxWorldStandardEntries:settings.get('resetShaderReuse')==='1'?24:0,exactPerspectivePins:settings.get('shaderOwnerWarmup')==='1'});}else if(shaderRetention){shaderRetention.dispose();shaderRetention=null;}if(settings.get('thirdperson')!=='0'&&w.index===0&&!thirdHorizon&&B.Layer)thirdHorizon=createThirdHorizon(B,scene);if(worldId!==w.id){if(settings.get('legacyWorld')!=='1'&&w.index===0){await classic.prepare(w);setup(w)}else{if(w.index===0||w.ice||w.index===4)await prepareScenery(w);let asset=await preparedTerrain(w,neoMode(w,settings));terrainSource=asset.source;setup(w,asset.canvas)}}
  markStartup('world-terrain-textures-and-scene-setup');
  if(w.index===0&&settings.get('nature2')==='1'&&!fortArt){try{fortArtModule=await import('./nature-fortress-art.mjs?v=1');fortArt=await fortArtModule.prepareNatureFortress(B,scene)}catch(e){console.warn('Nature fortress fallback',e)}}
  prepareDistantBases(w);
  if(w.index===0&&settings.get('premiumPrecinct')==='1'&&fortArt?.trim)classic.bindVillageRuinTrim?.(fortArt.trim);
  // World-owned camp atlases are now live; instantiate current borrowers before the readiness gate.
  if(w.index===0&&(settings.get('resetCampLifecycle')==='1'||settings.get('plasmaNaturalGrowth')==='1'&&classic.mineralGlowTexture?.()))campArt.sync(w,ice?w.bosses:undefined);
  markStartup('fortress-camp-resources');
  progress(35,'Модели и кадры анимации');await tick();
  for(let i=0;i<templates.length;i++){let t=templates[i];if(!poses.has(t.key))addPose(t.key,t.build());if(i%3===0||i===templates.length-1){progress(35+Math.round(48*(i+1)/templates.length),'GPU-модели '+(i+1)+' / '+templates.length);await tick()}}
  markStartup('pose-template-creation');
  const nativeLord=lordView.prepare();
  await Promise.all([withJungleArchiveBudget(archive,signal=>final04On?prepareFinal04Jungle(nativeLord,signal):prepareJungle(range,nativeLord,signal)),prepareEnergyGolem(w),wolfView.prepare(),scarabView.prepare(),nativeLord,plasmaView.prepare(),droneView.prepare()]);markStartup('parallel-neutral-model-load-prepare');if(jungleCanceled())return;progress(83,'Подготовка скелетов героев');await tick();await prepareRigs(specs);markStartup('base-hero-rigs');await prepareCustomHeroes(w);markStartup('custom-hero-model-load-decode-setup');if(rigEnabled&&!customHeroes.has(1)&&!roninAttempt){roninAttempt=true;try{progress(84,'Ronin v109');await loadClassicRonin(B,scene).catch(e=>{console.warn('v109',e);return loadRoninGLB(B,scene)}).then(model=>{if(scene.isDisposed)model.dispose();else roninGLB=model}).catch(e=>console.warn('Ronin GLB fallback',e))}catch(e){console.warn('Ronin GLB fallback',e)}}if(settings.get('ftmhero')==='1'&&rigEnabled&&!referenceHero&&referenceStatus==='off'){referenceStatus='loading';progress(85,'FTM: загрузка оригинального героя');let expired=false,timer;try{let task=loadReferenceHero(B,scene).then(x=>{if(expired){x.dispose();throw Error('FTM timeout')}return x});referenceHero=await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('FTM timeout')),20000)})]);referenceStatus='loaded'}catch(e){expired=true;referenceStatus='fallback';console.warn('FTM hero unavailable',e)}finally{clearTimeout(timer)}}markStartup('optional-hero-fallbacks');progress(87,'Компиляция материалов и шейдеров');await tick();
  const prepareShaders=async()=>{
  const first=poses.values().next().value;if(first){first.mesh.setEnabled(true);first.mesh.thinInstanceCount=1;try{await dynamic.material.forceCompilationAsync(first.mesh,{useInstances:true})}finally{first.mesh.setEnabled(false);first.mesh.thinInstanceCount=0}}
  const variants=new Map();for(let o of objects){if(!o.material)continue;let key=o.material.uniqueId+':'+!!o.hasThinInstances+':'+o.isVerticesDataPresent(K.ColorKind);if(!variants.has(key))variants.set(key,o)}await Promise.all([...variants.values()].map(o=>o.material.forceCompilationAsync(o,{useInstances:!!o.hasThinInstances})));await shadowMat.forceCompilationAsync(shadow,{useInstances:true});await fxMat.forceCompilationAsync(fxRing,{useInstances:true});await classic.preflightPremiumArchitecture?.();await campArt.preflightNaturalGrowth?.();await atmosphere.prepare(w.index===0);
  if(shaderRetention)try{await warmPbrVariants(B,scene);if(w.index===0&&w.nightLairs?.length)await nightHuntView.preflight();await shaderRetention.withStandard(async()=>{await warmTowerShardVariants(B,scene);await classic.preflightBridgeFragments()})}catch(error){console.warn('PBR preflight unavailable',error)}
  markStartup('material-shader-preflight');
  await scene.whenReadyAsync();
  markStartup('scene-ready-wait');
  };if(shaderRetention&&settings.get('resetShaderReuse')==='1')await shaderRetention.withWorldStandard(prepareShaders);else await prepareShaders();
  if(minionLighting){
   const scope=w.index===0&&w.size===3000&&mobile&&window.classicHUD?.quality==='Ultra'&&settings.get('nature2')==='1'&&stableFogFor(w)&&scene.fogMode===B.Scene.FOGMODE_LINEAR&&!engine.isWebGPU;
   if(lampPilotRequested&&scope){const heroBody=heroLampRequested?heroCameraBinding?.select(customHeroes):null;lampPilot=createWestBridgeLampPilot(B,scene,poses,classic.westBridgeLampAnchor?.(),{heroBody});lampPilotStatus=lampPilot?{active:true}:{active:false,reason:'actual anchor or fixed light membership not validated'};if(heroLampRequested)heroLampStatus=lampPilot?.heroBodyIncluded?.()?{active:false,reason:'awaiting exact four-light body readiness'}:{active:false,reason:'exact owned body or lamp membership unavailable'};}
   let r=await minionLighting.prepare(poses,scope,{lampPilot});
   if(!r.active&&lampPilot){lampPilot.dispose();lampPilot=null;lampPilotStatus={active:false,reason:'four-light material readiness failed: '+r.reason};r=await minionLighting.prepare(poses,scope);}
   console.log('MINION_LIT '+JSON.stringify(r));
  }
  if(rubbleLighting){const scope=w.index===0&&w.size===3000&&mobile&&window.classicHUD?.quality==='Ultra'&&settings.get('nature2')==='1'&&stableFogFor(w)&&scene.fogMode===B.Scene.FOGMODE_LINEAR&&!engine.isWebGPU&&!lampPilot;const r=await rubbleLighting.prepare(poses,scope);console.log('TOWER_RUBBLE_LIT '+JSON.stringify(r));}
  markStartup('minion-lighting-preflight');
  if(heroCameraBinding){const scope=w.index===0&&w.size===3000&&mobile&&window.classicHUD?.quality==='Ultra'&&settings.get('nature2')==='1'&&stableFogFor(w)&&scene.fogMode===B.Scene.FOGMODE_LINEAR&&!engine.isWebGPU;const attempted=!!lampPilot?.heroBodyIncluded?.();let r=await heroCameraBinding.prepare(customHeroes,scope,{lampPilot:attempted?lampPilot:null});
   if(attempted&&!r.active){heroLampStatus={active:false,reason:'four-light body readiness failed: '+r.reason};if(!lampPilot.dropHeroBeforeReady()){lampPilot.dispose();lampPilot=null;lampPilotStatus={active:false,reason:'body membership rollback failed'};if(minionLighting)await minionLighting.prepare(poses,scope);}r=await heroCameraBinding.prepare(customHeroes,scope);}
   else if(attempted&&r.active&&r.localLamp)heroLampStatus={active:true,hero:1,mesh:'Mesh_0',lightBudget:4};
   console.log('HERO_CAMERA_BINDING '+JSON.stringify(r));}
  if(oniCoverBinding){const scope=w.index===0&&w.size===3000&&mobile&&window.classicHUD?.quality==='Ultra'&&settings.get('nature2')==='1'&&stableFogFor(w)&&scene.fogMode===B.Scene.FOGMODE_LINEAR&&!engine.isWebGPU;const r=await oniCoverBinding.prepare(customHeroes,scope);console.log('ONI_COVER_BINDING '+JSON.stringify(r));}
  markStartup('hero-lighting-preflight');
  lampPilot?.seal?.();
  if(settings.get('shaderOwnerWarmup')==='1'){
   if(w.index===0&&w.size===3000&&mobile&&window.classicHUD?.quality==='Ultra'&&settings.get('nature2')==='1'&&settings.get('farview')==='1'&&settings.get('farflora')==='1'&&settings.get('stableFog')==='1'&&scene.fogMode===B.Scene.FOGMODE_LINEAR&&shaderRetention&&!engine.isWebGPU&&!scene.isDisposed){
    shaderOwnerWarmupReport=await warmExactPerspectiveOwners(B,scene,camera,shaderRetention,{enabled:true});
   }else{shaderRetention?.clearExact?.();shaderOwnerWarmupReport={active:false,reason:'unvalidated world/profile'};}
   console.log('SHADER_OWNER_WARMUP '+JSON.stringify(shaderOwnerWarmupReport));
  }
  // Mineral material keys depend on final light membership and the actual camera pass.
  if(shaderRetention&&settings.get('mineralGlow')==='1')try{await shaderRetention.withStandard(()=>classic.preflightMineralGlow?.());}catch(error){console.warn('Mineral glow preflight unavailable',error);}
  markStartup('owner-and-mineral-preflight');
  progress(97,'Буферы подготовлены');await tick();last=0;frame=0;samples=[];p95=p99=fps1low=0;avg=mobile?22:16.7;markStartup('finalize-renderer-ready');
 }
 return {name:'Babylon.js',mobile,renderCategories:(from,to)=>categoryProbe?summarizeRenderCategories(categoryProbe.between(from,to)):null,legacyUnits:true,cachedUnits:true,cancelJungleLoading:()=>jungleRequest.abort(),get riggedHeroes(){return rigEnabled},get renderedFrames(){return frame},height:classic.height,disableRigs,prepare,render,heroClips,
 emberShotOrigin(x,z){
  const u=customHeroes.get(8),m=u?.weapon?.mesh;
  if(!u?.visible||!m?.isEnabled()||Math.hypot(u.root.position.x-x,u.root.position.z-z)>28)return null;
  const tip=B.Vector3.TransformCoordinates(new B.Vector3(36.5,0,0),m.computeWorldMatrix(true));
  if(!Number.isFinite(tip.x+tip.y+tip.z))return null;
  return {x:tip.x,y:tip.z,z:tip.y-classic.height(tip.x,tip.z)};
 },campOutline(w,z){
  let line=campOutlines.get(z);
  if(!line){
   const p=livingCampStyle(z),points=livingCampPerimeter(w,z),home=z.home||z,n=96,limits=new Float32Array(n);
   const edges=points.map((q,i)=>{const b=points[(i+1)%points.length];return [q.x-home.x,q.y-home.y,b.x-q.x,b.y-q.y];});
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n,x=Math.cos(a),y=Math.sin(a);let distance=Infinity;
    for(const [u,v,s,t] of edges){
     const d=x*t-y*s;if(Math.abs(d)<1e-8)continue;
     const along=(u*t-v*s)/d,onEdge=(u*y-v*x)/d;
     if(along>0&&onEdge>=0&&onEdge<=1)distance=Math.min(distance,along);
    }
    limits[i]=Number.isFinite(distance)?distance:p.radius;
   }
   line={radius:p.radius,limits};campOutlines.set(z,line);
  }
  return line;
 },monsterLabelHeight(z,fallback){return guardianLabelHeight(z,jungleUnits.get(z),fallback);
 },monsterInfo(z){
 if(!z)return null;if(z.species==='hunterdrone')return droneView.info(z);if(z.species==='cyberwolf')return wolfView.info(z);if(z.species==='scarab')return scarabView.info(z);if(z.species==='lord')return lordView.info(z);if(z.species==='plasmabeast')return plasmaView.info(z);
 const u=jungleUnits.get(z);
 return {model:u?.type==='energygolem'?'Энергоголем · оригинальная GLB':u?'Классическая GLB':'Резервная модель',bones:u?.skeletons[0]?.bones.length||0,clip:u?.active?.name||null,clips:u?u.groups.filter(g=>!u.oreDeath||!/^jungle-Death$/i.test(g.name)).map(g=>g.name):[],
 behavior:u?.guardianCast?.action||z.monsterAction||'Idle',threat:z.attacker?Math.round(Math.hypot(z.attacker.x-z.x,z.attacker.y-z.y))+' ед.':'нет цели'};
 },info(){return {...(jungleDebrisPool?{jungleDebrisPool:jungleDebrisPool.info()}:{}),...(heroLampRequested?{heroLampPilot:heroLampStatus}:{}),...(heroCameraBinding?{heroCameraBinding:heroCameraBinding.info()}:{}),...(oniCoverBinding?{oniCoverBinding:oniCoverBinding.info()}:{}),...(lampPilotRequested?{westBridgeLampPilot:{...lampPilotStatus,...(lampPilot?.info()||{})}}:{}),...(minionLighting?{minionLighting:minionLighting.info()}:{}),...(rubbleLighting?{towerRubbleLighting:rubbleLighting.info()}:{}),...(kickoffOwnerWarmup?{kickoffOwnerWarmup:kickoffOwnerWarmup.report()}:{}),...(ownerLife?{lateOwnerLife:ownerLife.report()}:{}),...(shaderOwnerWarmupReport?{shaderOwnerWarmup:shaderOwnerWarmupReport}:{}),shadowInstanceClip:shadowInstanceClip.info(),shaderRetention:shaderRetention?.info()||null,thirdHorizon:thirdHorizon?.info()||null,farView:farViewStats,cameraMode:camera.mode,cameraPosition:{x:camera.position.x,y:camera.position.y,z:camera.position.z},winterMaterialReference:ice?{atlasReady:!!winterAppliedAtlas,landscape:iceLandscapeInfo,drifts:iceDriftInfo,authoredRock:scene.textures.some(t=>t.name==='alpine-authored-strata'&&t.isReady()),surfaceMaps:scene.textures.filter(t=>/^winter-aligned-/.test(t.name)).map(t=>({name:t.name,width:t.getSize().width,ready:t.isReady()})),sharedShrineTextures:[...winterSharedTextures.values()].filter(t=>t.isReady()).length}:undefined,snowTrackCount,snowTrackAudit:settings.get('trackAudit')==='1'&&snowTracks?snowTracks.audit(lastSnowTrackTime):undefined,deathAudit:settings.get('deathAudit')==='1'?[...customHeroes].filter(([,u])=>u.visible&&u.deathContact).map(([id,u])=>({id,age:u.deathAge,opacity:u.stealthAlpha,...u.deathContact})):undefined,heroShadows:{...heroShadowStats},graphicsPreset:sakuraPresetActive?{tier:sakuraPresetTier,shadows:!!shadowGen&&scene.shadowsEnabled,shadowMapSize:shadowGen?.getShadowMap()?.getSize()?.width||0,customHeroShadowCasters:sakuraPresetActive&&shadowGen?[...customHeroes.values()].reduce((n,u)=>n+u.a.meshes.filter(m=>shadowGen.getShadowMap().renderList?.includes(m)).length,0):0,bloom:!!post?.bloomEnabled,fxaa:!!post?.fxaaEnabled,abilityLight:!!localLight}:null,engine:'Babylon.js '+B.Engine.Version,api:engine.isWebGPU?'WebGPU':'WebGL',riggedHeroes:rigEnabled?heroRigs.size:0,customHeroAssets:customHeroes.size,classicJungleAssets:new Set([...jungleModels.keys(),...(final04Current?.keys()||[])]).size-Number(jungleModels.has('energygolem')),final04:{lod:final04Tier,loaded:[...(final04Current?.keys()||[])],fxEnabled:final04FXEnabled,fxAssets:[...final04FX.keys()],mayk:customHeroes.get(1)?.finalMayk?{candidate:true,bones:customHeroes.get(1)?.rigs[0]?.sk.bones.length,scarf:customHeroes.get(1)?.rigs[0]?.scarf?.count,clip:customHeroes.get(1)?.active?.name}:null,units:[...jungleUnits.values()].filter(u=>u.final04).map(u=>({type:u.type,clip:u.active?.name,reviveUntil:u.reviveUntil,fx:u.monsterFX?.animationGroups.find(g=>g.isPlaying)?.name||null,visualHeight:u.visualHeight}))},energyGolemLoaded:jungleModels.has('energygolem'),fortresses:[...towerModels.values()].filter(o=>o.fortress).map(o=>({name:o.fortress,visible:o.root.isEnabled(),destroying:!!o.debris,sections:o.debris?.length||5})),rigTriangles,roninAction:customHeroes.get(1)?.active?.name||roninGLB?.action,renderedFrames:frame,sakuraNative:customHeroes.get(0)?.a.skeletons[0]?.bones.length||0,sakuraAction:customHeroes.get(0)?.active?.name||null,campArt:campArt.stats(),towerDustParticles:atmosphere.dustCount(),morningMist:atmosphere.mistCount(),dayNight:skySample?{phase:skySample.phase,sun:skySample.sunIntensity,hemi:skySample.hemiIntensity,lamp:skySample.lamp,mist:skySample.mist}:null,drawCalls:calls,meanFPS,resolution:canvas.width+'×'+canvas.height,animations:scene.animatables.length,nightHunt:nightHuntView.info(),partyFoxStats:partyFoxRenderer?.info?.(),foxAction:fox?.action,foxClips:fox?.clips?.size,foxVisible:fox?.root.isEnabled(),roninMetrics:roninGLB?.metrics,fps:Math.round(1000/avg),scale:Math.round(canvas.width/Math.max(1,canvas.clientWidth||canvas.width)*100),mobile,shadows:!!shadowGen&&scene.shadowsEnabled,art:paint?'hand-painted':studio?'studio':'classic',referenceStatus,surfaceTextures:paint?.textureCount||studio?.textureCount||0,terrainSource,waterCount,worldBatches,worldInstances,sceneryGLB:sceneryLibrary.size,sceneryPlaced,sceneryErrors:sceneryFailures.size,...(classic.info().worldInstances?classic.info():{}),particles:atmosphere.count(),bloom:!!post?.bloomEnabled,p95:Math.round(p95*10)/10,p99:Math.round(p99*10)/10,fps1low:Math.round(fps1low),samples:samples.length,cpu:Math.round(cpu*10)/10,gpuMs:instrumentation?Math.round(instrumentation.gpuFrameTimeCounter.average/1e5)/10:null,frameMs:Math.round(avg*10)/10,activeMeshes:scene.getActiveMeshes().length,quality:high?'high':fast?'performance':'balanced',activeIndices:scene.getActiveIndices(),cachedModels:poses.size,instanceCount:poseCount,cachedGeometryMiB:Math.round(poseBytes/104857.6)/10,poseTriangles,rawTriangles}},dispose(){stableFog?.release();if(phoneOwnerTrace)stopPhoneOwners();heroCameraBinding?.dispose();oniCoverBinding?.dispose();minionLighting?.dispose();rubbleLighting?.dispose();lampPilot?.dispose();lampPilot=null;if(settings.get('shaderOwnerWarmup')==='1')shaderRetention?.clearExact?.();for(const u of jungleUnits.values())stopMonsterFX(u);nightHuntView.dispose();wolfView.dispose();scarabView.dispose();lordView.dispose();plasmaView.dispose();droneView.dispose();clearWorld();for(const a of sceneryLibrary.values())a.dispose();sceneryLibrary.clear();poses.clear();activePoses.clear();for(let r of heroRigs.values())r.dispose();heroRigs.clear();instrumentation?.dispose();atmosphere.dispose();fox?.dispose();referenceHero?.dispose();roninGLB?.dispose();armorTex.dispose();paint?.dispose();studio?.dispose();post?.dispose();shadowGen?.dispose();natureMoon?.dispose();natureMoon=null;jungleDebrisPool?.dispose();scene.dispose();engine.dispose()}};
}
async function createAsync(canvas,allowGpu=true){
 const B=window.BABYLON,p=new URLSearchParams(location.search);if(allowGpu&&p.get('gpu')!=='0'&&B.WebGPUEngine&&await B.WebGPUEngine.IsSupportedAsync){let e;try{e=new B.WebGPUEngine(canvas,{antialias:false,adaptToDeviceRatio:false});await e.initAsync();return create(canvas,e)}catch(err){console.warn('WebGPU initialization failed',err);e?.dispose();const replacement=canvas.cloneNode();canvas.replaceWith(replacement);return create(replacement)}}
 return create(canvas)
}
window.LCBabylon={create,createAsync};

async function loadRoninGLB(B,scene){if(!B.SceneLoader.IsPluginForExtensionAvailable('.glb'))throw Error('GLB loader unavailable');const a=await B.SceneLoader.LoadAssetContainerAsync('./','Ronin_v105_Game.glb',scene);a.addAllToScene();const root=new B.TransformNode('ronin105-world',scene),offset=new B.TransformNode('ronin105-offset',scene);offset.parent=root;let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity),tri=0;for(const m of a.meshes){if(!m.getTotalVertices())continue;m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,b.minimumWorld);max=B.Vector3.Maximize(max,b.maximumWorld);tri+=m.getTotalIndices()/3;m.isPickable=false}if(!Number.isFinite(min.y)||max.y-min.y<.001){a.dispose();root.dispose();throw Error('Invalid model bounds')}for(const n of a.rootNodes)n.parent=offset;offset.position.set(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);root.scaling.setAll(45/(max.y-min.y));const groups=a.animationGroups;groups.forEach(g=>g.stop());const find=re=>groups.find(g=>re.test(g.name));const idle=groups.find(g=>/idle|stand|breath/i.test(g.name)&&!/draw|sheath|equip|transition/i.test(g.name))||groups[0],walk=find(/walk/i),run=find(/run|sprint|jog/i),attack=find(/attack|slash|strike/i)||idle,dash=find(/^Roll$|dash|dodge/i)||attack,cast=find(/^SpinAttack$|heavy|skill|cast/i)||attack;
for(const m of a.materials||[]){if(m.albedoColor){m.albedoColor.scaleInPlace(1.25);m.metallic=Math.min(m.metallic??0,.45);m.roughness=Math.max(m.roughness??.5,.48);m.emissiveTexture=m.albedoTexture;m.emissiveColor=new B.Color3(.24,.24,.24);m.emissiveIntensity=.8;}}
const legs=[];for(const name of ['thigh-1','thigh1','shin-1','shin1','foot-1','foot1']){const n=a.transformNodes.find(n=>n.name===name)||a.skeletons.flatMap(s=>s.bones).find(b=>b.name===name)?.getTransformNode();if(n?.rotationQuaternion)legs.push({n,q:n.rotationQuaternion.clone(),name});}
let active=null,combo=0,wasAttack=false,lastAttack=0,prev=null,action='Idle',metrics={},started=0,phase=0,wasCast=false,wasDash=false,walking=false;root.setEnabled(false);
function play(g,loop,restart=false){if(!g)return;if(g!==active||restart){active?.stop();active=g;g.start(loop);action=g.name;started=performance.now();}}
function resetLegs(){for(const l of legs)l.n.rotationQuaternion.copyFrom(l.q);}
return {triangles:tri,get action(){return action},get metrics(){return metrics},update(h,ground=0){const now=performance.now();let dt=prev?Math.min(.1,(now-prev.t)/1000):0,speed=dt>0?Math.hypot(h.x-prev.x,h.y-prev.y)/dt:0;prev={x:h.x,y:h.y,t:now};root.setEnabled(true);root.position.set(h.x,ground,h.y);root.rotation.y=-h.angle+Math.PI/2;
let attacking=h.attack>.01,casting=h.cast>.05,dashing=!!h.dash,edge=attacking&&!wasAttack;if(edge){combo=now-lastAttack>1800?0:(combo+1)%3;lastAttack=now}let idx=((Number(h.combo)||combo)%3+3)%3+1;let strike=find(new RegExp('^Combo0'+idx+'$','i'))||find(new RegExp('^Attack0'+idx+'$','i'))||attack;
let moving=(h.walk||speed>12)&&!attacking&&!casting&&!dashing;
if(walking&&!moving){resetLegs();walking=false;}
if(dashing)play(dash,false,!wasDash);else if(casting)play(cast,false,!wasCast);else if(attacking)play(strike,false,edge);else if(moving&&(walk||run)){play(speed>65?(run||walk):(walk||run),true);}else if(false&&moving&&legs.length>=4){if(!walking){active?.stop();active=null;resetLegs();walking=true;}phase+=dt*Math.max(5,Math.min(13,speed*.10));for(const l of legs){let p=phase+(l.name.endsWith('-1')?Math.PI:0),v=l.name.startsWith('thigh')?Math.sin(p)*.52:l.name.startsWith('shin')?Math.max(0,-Math.sin(p))*.8:Math.sin(p)*.18;l.n.rotationQuaternion.copyFrom(l.q.multiply(B.Quaternion.RotationAxis(B.Axis.X,v)));}action='Procedural walk';}else if(idle){if(idle===groups[0]&&!/idle|stand|breath/i.test(idle.name)){if(active!==idle){play(idle,false);idle.goToFrame(idle.to);idle.pause();}}else play(idle,true);}
wasAttack=attacking;wasCast=casting;wasDash=dashing;
if(false&&active&&attacking&&!casting&&!dashing){active.pause();active.goToFrame(active.from+(active.to-active.from)*Math.min(1,(now-lastAttack)/340));}
if(dt>0&&dt<.15&&now-started>100){let m=metrics[action]||(metrics[action]={n:0,ms:0,max:0});m.n++;m.ms+=dt*1000;m.max=Math.max(m.max,dt*1000)}},hide(){root.setEnabled(false);active?.stop();active=null;resetLegs();walking=false;prev=null;wasAttack=wasCast=wasDash=false},dispose(){a.dispose();root.dispose()}}}


