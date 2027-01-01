import {MAYK_CAMERA_MANIFEST} from './mayk-camera-manifest.mjs';
const sleep=()=>new Promise(r=>setTimeout(r,16));
export function cameraExpected(manifest,perspective){
 const d=manifest.defines;
 if(typeof d!=='string'||manifest.key!=='pbr+pbr@'+d||d.split('\n').filter(x=>x==='#define CAMERA_ORTHOGRAPHIC').length!==1||d.includes('#define CAMERA_PERSPECTIVE'))return null;
 const defines=perspective?d.replace('#define CAMERA_ORTHOGRAPHIC','#define CAMERA_PERSPECTIVE'):d;
 return{defines,key:'pbr+pbr@'+defines};
}
export function fadeExpected(intact){const d=intact?.defines,anchor='#define ALPHATESTVALUE 0.4\n';if(typeof d!=='string'||d.includes('#define ALPHABLEND\n')||d.includes('#define PREMULTIPLYALPHA\n')||d.split(anchor).length!==2||intact.key!=='pbr+pbr@'+d)return null;const defines=d.replace(anchor,'#define ALPHABLEND\n'+anchor);return{defines,key:'pbr+pbr@'+defines};}
const BASE_LIGHTS=['sky','sun','ability-light'];
export const HERO_LAMP_NAME='West bridge lantern — minion pilot';
export function lampBodyManifest(manifest){const d=manifest.defines,tail='#define LIGHTCOUNT 3\n#define MAXLIGHTCOUNT 4\n';if(!cameraExpected(manifest,false)||!d.endsWith(tail)||d.includes('#define LIGHT3')||d.includes('#define POINTLIGHT3')||d.includes('#define LIGHT_FALLOFF_GLTF3'))return null;const defines=d.slice(0,-tail.length)+'#define LIGHT3\n#define POINTLIGHT3\n#define LIGHT_FALLOFF_GLTF3\n#define LIGHTCOUNT 4\n#define MAXLIGHTCOUNT 4\n';return {...manifest,defines,key:'pbr+pbr@'+defines};}
export function createHeroCameraBinding(B,scene,camera,{manifest=MAYK_CAMERA_MANIFEST,retention=null,coverAlpha=false,ownerLocal=false}={}){
 let owner=null,held=[],fadeHeld=[],fadeActive=false,lastMode=null,lightNames=BASE_LIGHTS,report={active:false,reason:'disabled'};
 const cacheReady=(engine,h)=>h.effect?._isReady===true&&engine._compiledEffects?.[h.effect.key]===h.effect&&h.effect.defines===h.expected.defines&&h.effect.key===h.expected.key;
 const matchOwner=(m,mat)=>m&&!m.isDisposed?.()&&m.name===manifest.mesh&&mat?.name===manifest.material&&m.material===mat&&mat.getClassName?.()==='PBRMaterial'&&!mat.unlit&&!mat.disableLighting&&mat.transparencyMode===(fadeActive?B.Material.MATERIAL_ALPHABLEND:B.Material.MATERIAL_OPAQUE)&&mat.alpha===1&&mat.needAlphaBlendingForMesh(m)===fadeActive&&mat.maxSimultaneousLights===4&&m.receiveShadows===false&&m.subMeshes?.length===1&&m.subMeshes[0].getMaterial?.()===mat&&m.subMeshes[0].indexCount===manifest.indices&&m.skeleton?.bones?.length===manifest.bones&&m.numBoneInfluencers===manifest.influencers&&m.computeBonesUsingShaders===manifest.gpuSkin&&(m.morphTargetManager?.numInfluencers??0)===manifest.morphs&&JSON.stringify((m.lightSources||m._lightSources||[]).map(l=>l.name))===JSON.stringify(lightNames);
 function releaseLiveWrapper(){
  if(!report.coverAlpha?.active||!owner)return true;
  const pass=camera.renderPassId,sub=owner.mesh.subMeshes?.[0],wrapper=sub?._drawWrappers?.[pass];
  if(!wrapper)return true;
  if(typeof sub.resetDrawCache!=='function'||(wrapper.effect&&![...held,...fadeHeld].some(h=>h.effect===wrapper.effect)))return false;
  sub.resetDrawCache(pass,true);return !sub._drawWrappers?.[pass];
 }
 function release(list){for(const h of list){const owned=h.effect&&h.temp?._drawWrappers?.some(w=>w?.effect===h.effect);h.temp?.resetDrawCache?.(undefined,true);if(h.effect&&!owned)h.effect.dispose?.();}}
 function reset(){releaseLiveWrapper();if(fadeActive&&owner?.mat?.transparencyMode===B.Material.MATERIAL_ALPHABLEND)owner.mat.transparencyMode=B.Material.MATERIAL_OPAQUE;fadeActive=false;release(held);release(fadeHeld);held=[];fadeHeld=[];owner=null;lastMode=null;lightNames=BASE_LIGHTS;report={active:false,reason:'disabled'};}
 function select(heroes){const u=heroes?.get(manifest.hero);if(u?.root?.name!=='custom-hero-'+manifest.hero)return null;const found=u.a?.meshes?.filter(m=>m.name===manifest.mesh)||[];if(found.length!==1)return null;const mesh=found[0],mat=mesh.material;if(!matchOwner(mesh,mat)||mesh.visibility!==1||scene.meshes.some(m=>m!==mesh&&(m.material===mat||m.subMeshes?.some(s=>s.getMaterial?.()===mat))))return null;return{mesh,mat};}
 async function prepare(heroes,enabled,{lampPilot=null}={}){
  reset();if(!enabled)return report;const fail=reason=>{reset();return report={active:false,reason}};
  const engine=scene.getEngine(),pass=camera.renderPassId,u=heroes.get(manifest.hero);
  if(B.Engine.Version!=='9.39.0'||scene.isDisposed||engine.isWebGPU||scene.activeCamera!==camera||engine.getRenderPassNames?.()?.[pass]!=='Camera MOBA camera'||u?.root?.name!=='custom-hero-'+manifest.hero)return fail('unsupported exact camera/owner profile');
  const withLamp=!!lampPilot?.heroBodyIncluded?.();if(withLamp)lightNames=[...BASE_LIGHTS,HERO_LAMP_NAME];const actualManifest=withLamp?lampBodyManifest(manifest):manifest;if(!actualManifest)return fail('four-light actual manifest unavailable');
  const found=select(heroes);if(!found)return fail('exact exclusive actual body differs');const {mesh,mat}=found;if(withLamp&&!lampPilot.includesHero?.(mesh))return fail('actual lamp body membership changed');
  const pinOwner=typeof retention==='function'?retention():retention;if(!pinOwner?.withExactAttempt)return fail('exact retention guard unavailable');
  try{
   async function compilePair(target,fade){for(const perspective of [false,true]){
    const intact=cameraExpected(actualManifest,perspective),expected=fade?fadeExpected(intact):intact;if(!expected)throw Error('invalid observed shader manifest');const h={expected,temp:null,effect:null};target.push(h);
    const original=engine.createEffect,mode=camera.mode,oldPass=engine.currentRenderPassId,hot=mat.allowShaderHotSwapping,oldTransparency=mat.transparencyMode;let attempted=false;
    try{if(fade)mat.transparencyMode=B.Material.MATERIAL_ALPHABLEND;camera.mode=perspective?B.Camera.PERSPECTIVE_CAMERA:B.Camera.ORTHOGRAPHIC_CAMERA;camera.getProjectionMatrix(true);engine.currentRenderPassId=pass;mat.allowShaderHotSwapping=false;h.temp=new B.SubMesh(0,0,0,0,0,mesh,undefined,false,false);
     engine.createEffect=function(...args){const name=args[0],d=args[4]??args[1]?.defines;if(attempted||!(name==='pbr'||name?.vertex==='pbr'&&name?.fragment==='pbr')||d!==expected.defines)throw Error('unexpected actual body defines; no compile');attempted=true;
      const a=args.slice(),o=a[1];if(o&&typeof o==='object'&&!Array.isArray(o)&&o.attributes!==undefined)a[1]={...o,fallbacks:null};else a[5]=null;
      h.effect=pinOwner.withExactAttempt(()=>original.apply(this,a),{ownerLocal});if(h.effect?.key!==expected.key||h.effect?.defines!==expected.defines)throw Error('actual effect key drift');return h.effect;};
     mat.isReadyForSubMesh(mesh,h.temp,false);
    }finally{engine.createEffect=original;mat.allowShaderHotSwapping=hot;if(fade)mat.transparencyMode=oldTransparency;engine.currentRenderPassId=oldPass;camera.mode=mode;camera.getProjectionMatrix(true);}
    if(!attempted||!h.effect)throw Error('actual body did not request exact shader');const deadline=performance.now()+2500;
    while(!h.effect.isReady?.()&&!scene.isDisposed&&performance.now()<deadline&&!h.effect.getCompilationError?.())await sleep();if(!cacheReady(engine,h)||h.effect.getCompilationError?.())throw Error('actual body effect not retained/ready');
   }}
   await compilePair(held,false);
   let fadeStatus=null;if(coverAlpha){if(mat.alphaMode!==B.Engine.ALPHA_COMBINE)fadeStatus={active:false,reason:"unsupported exact body alpha mode"};else try{await compilePair(fadeHeld,true);fadeStatus={active:true,rows:fadeHeld.map((h,i)=>({camera:i?"third-person":"overhead",key:h.expected.key,ready:true}))};}catch(e){release(fadeHeld);fadeHeld=[];fadeStatus={active:false,reason:String(e.message||e)};}}
   if(!matchOwner(mesh,mat))throw Error('actual body changed during preparation');
   // Existing 3-light camera wrapper appends new LIGHT3 fields after its old
   // LIGHTCOUNT entries, producing a different cache key than a fresh wrapper.
   // Reset ONLY this body's camera pass before any live frame; other passes
   // (including shadow) and every other actor stay untouched. Fresh actual
   // defines then use same canonical ordering as the two detached holds.
   if(withLamp||fadeStatus?.active){const sub=mesh.subMeshes[0];if(typeof sub.resetDrawCache!=='function')throw Error('actual body camera cache reset unavailable');sub.resetDrawCache(pass,true);if(sub._drawWrappers?.[pass])throw Error('actual body camera cache reset failed');}
   owner={mesh,mat};lastMode=camera.mode;return report={active:true,hero:manifest.hero,mesh:mesh.name,material:mat.name,rows:held.map((h,i)=>({camera:i?'third-person':'overhead',key:h.expected.key,ready:true})),switches:0,holdReason:null,lastMode,...(withLamp?{localLamp:true,lightBudget:4}:{}),...(fadeStatus?{coverAlpha:fadeStatus}:{})};
  }catch(e){return fail(String(e.message||e))}
 }
 function syncCameraMode(){if(!report.active||camera.mode===lastMode)return;const engine=scene.getEngine(),mode=camera.mode;lastMode=mode;report.lastMode=mode;
  if(scene.isDisposed||scene.activeCamera!==camera||![B.Camera.PERSPECTIVE_CAMERA,B.Camera.ORTHOGRAPHIC_CAMERA].includes(mode)||engine.getRenderPassNames?.()?.[camera.renderPassId]!=='Camera MOBA camera'||!matchOwner(owner.mesh,owner.mat)||held.length!==2||held.some(h=>!cacheReady(engine,h))||(fadeActive&&(fadeHeld.length!==2||fadeHeld.some(h=>!cacheReady(engine,h))))){report.holdReason='exact body/cache profile changed; no dirty requested';return;}
  // Same Babylon 9.39 scoped camera-define repair as minion controller,
  // but only the single actual exclusive glTF body material. No live warmup.
  try{if(!releaseLiveWrapper())throw Error("unexpected actual body wrapper; no dirty");owner.mat.markAsDirty(B.Material.MiscDirtyFlag);lastMode=mode;report.lastMode=mode;report.switches++;report.holdReason=null;}catch(e){report.holdReason=String(e?.message||e)}
 }
 function syncCoverAlpha(h){
  if(!report.active||!report.coverAlpha?.active||h?.id!==manifest.hero)return;
  const target=h.player===true&&!h.dead&&Number.isFinite(h.stealthAlpha)&&h.stealthAlpha>0&&h.stealthAlpha<.999&&Math.abs(owner.mesh.visibility-h.stealthAlpha)<1e-6;
  if(target===fadeActive)return;
  const engine=scene.getEngine(),next=target?fadeHeld:held;
  if(scene.isDisposed||!matchOwner(owner.mesh,owner.mat)||next.length!==2||next.some(x=>!cacheReady(engine,x))){report.coverAlpha.holdReason='exact fade cache or owner changed; no mutation';return;}
  if(!releaseLiveWrapper()){report.coverAlpha.holdReason="unexpected actual body wrapper; no mutation";return;}
  owner.mat.transparencyMode=target?B.Material.MATERIAL_ALPHABLEND:B.Material.MATERIAL_OPAQUE;fadeActive=target;report.coverAlpha.live=target;report.coverAlpha.holdReason=null;
 }
 return{select,prepare,syncCameraMode,syncCoverAlpha,reset,dispose:reset,info:()=>report};
}
