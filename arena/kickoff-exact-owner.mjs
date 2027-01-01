import {exactEffectKey} from './shader-owner-warmup.mjs';
import {shaderOwnerManifest} from './shader-owner-manifest.mjs';
const lateRows=shaderOwnerManifest.filter(r=>r.mesh==='jungle-Mesh_0'||r.mesh==='Buran_LOD1');
export const eligibleKickoff=c=>c?.kickoffActive===true&&c?.assetLoading===false&&c?.matchSeconds===0&&Number.isFinite(c?.kickoffElapsed)&&c.kickoffElapsed>=0&&c.kickoffElapsed<=3;
export function createKickoffOwnerWarmup({enabled=false,manifest=lateRows,enqueue=queueMicrotask,attempt}={}){
 if(!enabled)return null;
 const tried=new Set(),rows=[];let queued=false,context=null,closed=false;
 function afterFrame(c,meshes){context=c;if(closed||queued||!eligibleKickoff(context))return;
 const row=manifest.find(r=>!tried.has(r.key)&&meshes.some(m=>m.name===r.mesh&&m.material?.name===r.material));if(!row)return;
 const mesh=meshes.find(m=>m.name===row.mesh&&m.material?.name===row.material);
 queued=true;enqueue(()=>{queued=false;if(closed||context!==c||!eligibleKickoff(context)||tried.has(row.key))return;tried.add(row.key);
 try{rows.push({mesh:row.mesh,meshId:mesh.uniqueId,keyHash:row.keyHash,programKey:row.programKey,...attempt(mesh,row),kickoffElapsed:c.kickoffElapsed});}
 catch(e){rows.push({mesh:row.mesh,keyHash:row.keyHash,status:'skipped',reason:String(e?.message||e)});}
 });
 }
 return {afterFrame,report:()=>({rows:rows.map(r=>({...r})),attempted:tried.size}),close(){closed=true;context=null}};
}
// Exact single synchronous attempt. Same strict detached Babylon SubMesh and pin
// policy as pre-ready path, but absolutely no yield while camera/pass is changed.
export function warmKickoffOwner(B,scene,camera,retention,mesh,row){
 const engine=scene.getEngine(),pass=camera.renderPassId,mode=camera.mode,oldPass=engine.currentRenderPassId;
 const fail=reason=>({status:'skipped',reason});
 if(!lateRows.some(x=>x.key===row.key)||scene.isDisposed||B.Engine.Version!=='9.39.0'||engine.isWebGPU||scene.activeCamera!==camera||mode!==B.Camera.ORTHOGRAPHIC_CAMERA||engine.getRenderPassNames?.()?.[pass]!=='Camera MOBA camera'||!retention?.canPinExact(row.key,row.family))return fail('unsupported current profile/pass/pin pool');
 if(mesh.getScene?.()!==scene||mesh.isDisposed?.()||!scene.meshes.includes(mesh)||!mesh.isEnabled?.()||mesh.isVisible===false||mesh.name!==row.mesh||mesh.receiveShadows!==row.receiveShadows||mesh.visibility!==row.visibility||mesh.hasThinInstances||row.useInstances||!(mesh.getTotalVertices?.()>0))return fail('actual owner flags differ');
 const active=scene.getActiveMeshes?.();if(!active?.data||!Array.prototype.includes.call(active.data.slice(0,active.length),mesh))return fail('owner no longer active');
 const sub=mesh.subMeshes?.find(s=>s._id===row.submesh&&s.materialIndex===row.materialIndex),material=mesh.material;
 if(!sub||material?.name!==row.material||material.getClassName?.()!==row.materialClass||sub._drawWrappers?.[pass]?.effect?._isReady!==true)return fail('no exact active-ready submesh');
 const original=engine.createEffect,hot=material.allowShaderHotSwapping,start=performance.now(),initial=mesh.subMeshes.slice();let temp,effect,pinned=false,requested=false,reason=null;
 function guarded(...args){
  if(requested||exactEffectKey(engine,args)!==row.key)throw Error('unexpected effect key (not compiled)');
  requested=true;const a=args.slice(),o=a[1];if(o&&typeof o==='object'&&!Array.isArray(o)&&o.attributes!==undefined)a[1]={...o,fallbacks:null};else a[5]=null;
  effect=original.apply(this,a);if(effect?.key!==row.key||effect?.defines!==row.defines)throw Error('effect differs');
  pinned=retention.pinExact(effect,a,row.family,row.key);if(!pinned)throw Error('exact pin failed');return effect;
 }
 try{camera.mode=B.Camera.PERSPECTIVE_CAMERA;camera.getProjectionMatrix(true);engine.currentRenderPassId=pass;
 material.allowShaderHotSwapping=false;temp=new B.SubMesh(row.materialIndex,0,0,0,0,mesh,undefined,false,false);engine.createEffect=guarded;
 retention.withExactAttempt(()=>material.isReadyForSubMesh(mesh,temp,false));
 if(!requested||!pinned)reason='no exact request';}
 catch(e){reason=String(e?.message||e)}
 finally{try{engine.createEffect=original;material.allowShaderHotSwapping=hot;
 const owned=effect&&temp?._drawWrappers?.some(x=>x?.effect===effect);temp?.resetDrawCache?.(undefined,true);if(effect&&!owned)effect.dispose?.();}
 catch(e){reason=String(e?.message||e)}finally{engine.currentRenderPassId=oldPass;camera.mode=mode;camera.getProjectionMatrix(true);}}
 if(mesh.subMeshes.length!==initial.length||initial.some((s,i)=>s!==mesh.subMeshes[i]))reason='owner submeshes changed';
 if(reason&&pinned)retention.dropExact(effect);
 return reason?fail(reason):{status:effect._isReady===true?'ready-exact':'pinned-exact-pending',wallMs:performance.now()-start};
}

// Keep diagnostics independent from temporary kickoff warmup. Seal warm-only
// observation immediately when eligibility lapses; retain bounded reports.
export function createKickoffLifecycleDriver(life,warmup,diagnostic=false){
 if(!life)return null;
 let warmOpen=!!warmup,entered=false,scan=false,warming=false,context=null;
 function beforeFrame(c,profile){
  warming=warmOpen&&profile===true&&eligibleKickoff(c);
  if(warming)entered=true;
  // A renderer can outlive a no-kickoff match. Stay dormant until the
  // first actual eligible window, then permanently seal on its exit.
  if(warmOpen&&entered&&!warming){warmOpen=false;warmup.close();if(!diagnostic)life.seal();}
  scan=diagnostic||warming;context=warming?c:null;
  if(scan)life.context(c);
 }
 return {beforeFrame,observe(root,stage){if(scan)life.observe(root,stage)},afterFrame(){
  if(scan)life.afterFrame();
  if(warming)warmup.afterFrame(context,life.representatives());
 }};
}
