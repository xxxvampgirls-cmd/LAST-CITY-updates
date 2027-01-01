import {createNeutralMinionPigment} from './minion-neutral-pigment.mjs';
import {prepareMinionTexture} from './minion-texture.mjs';
// Isolated mobile Sakura minion material. Existing baked pigments, mesh and
// thin-instance buffers stay identical. No new lights, shadows or draws.
export const isCachedMinionKey=k=>/^m[01]:(idle|walk|run|attack):\d+$/.test(k);
export const isCachedTowerWreckKey=k=>/^tower:[01]:0:0$/.test(k);
const flags=d=>new Set(String(d||'').split('\n').map(l=>l.trim().replace(/^#define\s+/,'')));
export function minionLitDefines(d,perspective,budget=3,textured=false){
 const f=flags(d);return ['NORMAL','INSTANCES','THIN_INSTANCES','MAXLIGHTCOUNT '+budget,'HEMILIGHT0','DIRLIGHT1'].every(k=>f.has(k))&&(textured?['UV1','ALBEDO','EMISSIVE'].every(k=>f.has(k))&&!f.has('VERTEXCOLOR'):f.has('VERTEXCOLOR'))&&!f.has('UNLIT')&&!f.has('SHADOWS')&&f.has('CAMERA_PERSPECTIVE')===perspective&&(budget===4?f.has('LIGHTCOUNT 4')&&f.has('POINTLIGHT3')&&f.has('LIGHT_FALLOFF_GLTF3'):[2,3].some(n=>f.has('LIGHTCOUNT '+n)));
}
const pause=()=>new Promise(r=>setTimeout(r,16));
export function createMinionLighting(B,scene,camera,source,{neutralPigment=false,textureRequested=false,poseKind='minion'}={}){
 // Reuse the exact same pre-ready vertex-colour camera binding only for the two non-living tower poses.
 const rubble=poseKind==='tower-wreck',poseFilter=rubble?isCachedTowerWreckKey:isCachedMinionKey;
 if(rubble&&(neutralPigment||textureRequested))throw Error('tower wreck cannot use minion texture or pigment');
 const pigment=neutralPigment?createNeutralMinionPigment(B,scene,source):null;
 let material=null,held=[],assigned=[],lastMode=null,lightBudget=3,textureControl=null,textureActive=false,textureReport=null,report={active:false,reason:'disabled'};
 function disposeHeld(h){const owned=h.effect&&h.temp?._drawWrappers?.some(w=>w?.effect===h.effect);h.temp?.resetDrawCache?.(undefined,true);if(h.effect&&!owned)h.effect.dispose?.();}
 function reset(){if(textureControl&&!textureControl.reset())throw Error('minion texture rollback unavailable');textureControl=null;textureActive=false;textureReport=null;if(pigment&&!pigment.reset())throw Error('minion neutral pigment rollback unavailable');for(const m of assigned)if(!m.isDisposed?.()&&m.material===material)m.material=source;assigned=[];for(const h of held)disposeHeld(h);held=[];material?.dispose(false,false);material=null;lastMode=null;report={active:false,reason:'disabled'};}
 async function prepare(poses,enabled,{lampPilot=null,skipTexture=false,textureHold=null}={}){
  reset();lightBudget=lampPilot?4:3;const fail=reason=>{reset();return report={active:false,reason}};
  const engine=scene.getEngine(),K=B.VertexBuffer,pass=camera.renderPassId;
  if(!enabled)return report;
  if(scene.isDisposed||B.Engine.Version!=='9.39.0'||engine.isWebGPU||scene.activeCamera!==camera||engine.getRenderPassNames?.()?.[pass]!=='Camera MOBA camera'||source?.name!=='painted-battle'||source.getClassName?.()!=='PBRMaterial'||source.unlit!==true||source.albedoTexture||source.emissiveTexture||Math.max(source.emissiveColor?.r??0,source.emissiveColor?.g??0,source.emissiveColor?.b??0)>0)return fail('unsupported exact profile/material');
  const entries=[...poses].filter(([k])=>poseFilter(k)).map(([k,v])=>[k,v.mesh]);
  if(!entries.length||rubble&&entries.length!==2||entries.some(([k,m])=>!m||m.name!=='cached-'+k||m.material!==source||m.receiveShadows||m.hasVertexAlpha||!m.useVertexColors||!Number.isInteger(m.thinInstanceCount)||m.thinInstanceCount<0||!m._thinInstanceDataStorage?.matrixBuffer||m._thinInstanceDataStorage?.matrixData?.length<Math.max(16,m.thinInstanceCount*16)||m.subMeshes?.length!==1||![K.PositionKind,K.NormalKind,K.ColorKind].every(a=>m.isVerticesDataPresent?.(a))))return fail('actual cached minion ownership or vertex flags differ');
  try{material=source.clone(rubble?'painted-battle-tower-rubble-lit':'painted-battle-minion-lit')}catch(e){return fail('PBR clone unavailable: '+String(e?.message||e))}if(!material)return fail('PBR clone unavailable');
  material.unlit=false;material.disableLighting=false;material.maxSimultaneousLights=lightBudget;
  if(textureRequested&&!skipTexture){textureControl=prepareMinionTexture(B,scene,entries,material);textureActive=textureControl.active;textureReport=textureControl.info();}
  else if(textureRequested&&textureHold)textureReport={active:false,reason:textureHold};
  const mesh=entries[0][1],rows=[];
  try{
   for(const perspective of [false,true]){
    const h={temp:null,effect:null};held.push(h);
    const original=engine.createEffect,mode=camera.mode,oldPass=engine.currentRenderPassId,hot=material.allowShaderHotSwapping,oldCount=mesh.thinInstanceCount;let attempted=false;
    try{
     camera.mode=perspective?B.Camera.PERSPECTIVE_CAMERA:B.Camera.ORTHOGRAPHIC_CAMERA;camera.getProjectionMatrix(true);engine.currentRenderPassId=pass;
     mesh.material=material;mesh.thinInstanceCount=Math.max(1,oldCount);material.allowShaderHotSwapping=false;h.temp=new B.SubMesh(0,0,0,0,0,mesh,undefined,false,false);
     engine.createEffect=function(...args){
      const name=args[0],d=args[4]??args[1]?.defines;
      if(attempted||!(name==='pbr'||name?.vertex==='pbr'&&name?.fragment==='pbr')||!minionLitDefines(d,perspective,lightBudget,textureActive))throw Error('unexpected lit minion shader defines (not compiled)');
      attempted=true;const a=args.slice(),o=a[1];if(o&&typeof o==='object'&&!Array.isArray(o)&&o.attributes!==undefined)a[1]={...o,fallbacks:null};else a[5]=null;
      h.effect=original.apply(this,a);if(!minionLitDefines(h.effect?.defines,perspective,lightBudget,textureActive))throw Error('returned material shader drift');return h.effect;
     };
     material.isReadyForSubMesh(mesh,h.temp,true);
    }finally{engine.createEffect=original;material.allowShaderHotSwapping=hot;mesh.thinInstanceCount=oldCount;mesh.material=source;engine.currentRenderPassId=oldPass;camera.mode=mode;camera.getProjectionMatrix(true);}
    if(!attempted||!h.effect)throw Error('actual pose did not request shader');
    const deadline=performance.now()+2500;while(!h.effect.isReady?.()&&!scene.isDisposed&&performance.now()<deadline&&!h.effect.getCompilationError?.())await pause();
    if(scene.isDisposed||!h.effect.isReady?.()||h.effect.getCompilationError?.()||!minionLitDefines(h.effect.defines,perspective,lightBudget,textureActive))throw Error('lit minion shader not ready');
    rows.push({camera:perspective?'third-person':'overhead',key:h.effect.key,defines:h.effect.defines,ready:true});
   }
   for(const [,m] of entries){if(m.isDisposed?.()||m.material!==source)throw Error('pose changed after readiness');m.material=material;assigned.push(m);}
   lastMode=camera.mode;
   const neutralReport=textureActive?null:pigment?.apply(poses,material,true);
   if(neutralReport?.reason==='rollback failed')throw Error(neutralReport.reason);
   return report={active:true,count:assigned.length,material:material.name,lightBudget,rows,nativeProgramKeysVerified:false,...(pigment?{neutralPigment:neutralReport}:{}),...(textureRequested?{texture:textureReport||{active:false,reason:'not requested'}}:{}),cameraSync:{switches:0,holdReason:null,lastMode}};
  }catch(e){const reason=String(e.message||e);if(textureActive&&!skipTexture){reset();return await prepare(poses,enabled,{lampPilot,skipTexture:true,textureHold:'pre-ready shader guard: '+reason});}return fail(reason);}
 }
 function syncCameraMode(){
  if(!report.active||!material||camera.mode===lastMode)return;
  const mode=camera.mode;lastMode=mode;const r=report.cameraSync,engine=scene.getEngine();
  r.lastMode=mode;
  // Babylon 9.39 camera define update may be overwritten by clip-plane dirty
  // result. Dirty only the dedicated cached-minion material at mode changes,
  // and only if both actual warmed effects remain cache-owned and ready.
  if(scene.isDisposed||scene.activeCamera!==camera||![B.Camera.PERSPECTIVE_CAMERA,B.Camera.ORTHOGRAPHIC_CAMERA].includes(mode)||engine.getRenderPassNames?.()?.[camera.renderPassId]!=='Camera MOBA camera'||held.length!==2||held.some((h,i)=>!h.effect||engine._compiledEffects?.[h.effect.key]!==h.effect||h.effect._isReady!==true||!minionLitDefines(h.effect.defines,i===1,lightBudget,textureActive))||typeof material.markAsDirty!=='function'){
   r.holdReason='exact prepared camera effects unavailable; no dirty requested';return;
  }
  try{material.markAsDirty(B.Material.MiscDirtyFlag);r.switches++;r.holdReason=null;}catch(e){r.holdReason='scoped camera dirty failed: '+String(e?.message||e);}
 }
 return {prepare,reset,dispose:reset,info:()=>report,syncCameraMode};
}
