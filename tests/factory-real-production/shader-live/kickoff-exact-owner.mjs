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

// Distinct live-context path for actual phone-observed static owners. It runs
// only after a real completed render, synchronously, never while camera/pass
// are changed across an await. Full actual key comes from Babylon readiness.
const observedHash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')};
export function warmObservedLiveOwner(B,scene,camera,retention,mesh,row,{afterRenderedFrame=false}={}){
 const engine=scene?.getEngine?.(),pass=camera?.renderPassId,mode=camera?.mode,oldPass=engine?.currentRenderPassId;
 const fail=(reason,extra={})=>({status:'skipped',reason,...extra});
 if(!afterRenderedFrame||row?.observed!==true||row.group!=='static'||row.family!=='default'||row.passName!=='Camera MOBA camera'||!['CAMERA_PERSPECTIVE','CAMERA_ORTHOGRAPHIC'].includes(row.cameraDefine)||!/^[a-f0-9]{8}$/.test(row.keyHash)||!/^[a-f0-9]{8}$/.test(row.definesHash)||scene?.isDisposed||B?.Engine?.Version!=='9.39.0'||engine?.isWebGPU||scene.activeCamera!==camera||engine.getRenderPassNames?.()?.[pass]!==row.passName||!retention)return fail('scope unsupported');
 if(scene.meshes.filter(x=>x.name===row.mesh).length!==1||mesh?.getScene?.()!==scene||mesh.isDisposed?.()||!scene.meshes.includes(mesh)||mesh.name!==row.mesh||mesh.receiveShadows!==row.receiveShadows||mesh.visibility!==row.visibility||!(mesh.getTotalVertices?.()>0))return fail('actual owner flags differ');
 const sub=mesh.subMeshes?.find(s=>s._id===row.submesh&&s.materialIndex===row.materialIndex),material=mesh.material,count=mesh.thinInstanceCount,storage=mesh._thinInstanceDataStorage,buffer=storage?.matrixData;
 if(!sub||material?.name!==row.material||material.getClassName?.()!==row.materialClass||typeof material.isReadyForSubMesh!=='function'||row.thinInstances&&(!Number.isInteger(count)||count<0||!storage?.matrixBuffer||!(buffer?.length>=16))||!row.thinInstances&&mesh.hasThinInstances)return fail('actual submesh/material/instance mismatch');
 const original=engine.createEffect,hot=material.allowShaderHotSwapping,start=performance.now(),initial=mesh.subMeshes.slice(),wrappers=initial.map(s=>Array.from(s._drawWrappers||[],w=>w?.effect)),matrix=buffer?.slice(),enabled=mesh.isEnabled?.();
 let temp,effect,pinned=false,requested=false,reason=null,key=null,defines=null,mismatch=null;
 function guarded(...args){
  const k=exactEffectKey(engine,args),prefix='default+default@',d=k.startsWith(prefix)?k.slice(prefix.length):null;
  if(requested||d===null||observedHash(k)!==row.keyHash||observedHash(d)!==row.definesHash){
   mismatch={actualHash:observedHash(k),actualDefinesHash:d===null?null:observedHash(d),expectedHash:row.keyHash,expectedDefinesHash:row.definesHash};throw Error('unexpected live exact key (not compiled)');
  }
  if(!retention.canPinExact(k,row.family))throw Error('pin pool full (not compiled)');
  requested=true;key=k;defines=d;const a=args.slice(),o=a[1];if(o&&typeof o==='object'&&!Array.isArray(o)&&o.attributes!==undefined)a[1]={...o,fallbacks:null};else a[5]=null;
  effect=original.apply(this,a);if(effect?.key!==key||effect?.defines!==defines)throw Error('returned effect differs');
  pinned=retention.pinExact(effect,a,row.family,key);if(!pinned)throw Error('exact pin failed');return effect;
 }
 try{
  camera.mode=row.cameraDefine==='CAMERA_PERSPECTIVE'?B.Camera.PERSPECTIVE_CAMERA:B.Camera.ORTHOGRAPHIC_CAMERA;camera.getProjectionMatrix(true);engine.currentRenderPassId=pass;
  if(row.thinInstances&&count===0)mesh.thinInstanceCount=1;
  material.allowShaderHotSwapping=false;temp=new B.SubMesh(row.materialIndex,0,0,0,0,mesh,undefined,false,false);engine.createEffect=guarded;
  retention.withExactAttempt(()=>material.isReadyForSubMesh(mesh,temp,row.useInstances));
  if(!requested||!pinned)reason='no exact request';
 }catch(e){reason=String(e?.message||e);}
 finally{
  try{engine.createEffect=original;material.allowShaderHotSwapping=hot;if(row.thinInstances&&mesh.thinInstanceCount!==count)mesh.thinInstanceCount=count;
   const owned=effect&&temp?._drawWrappers?.some(w=>w?.effect===effect);temp?.resetDrawCache?.(undefined,true);if(effect&&!owned)effect.dispose?.();
  }catch(e){reason=String(e?.message||e)}finally{engine.currentRenderPassId=oldPass;camera.mode=mode;camera.getProjectionMatrix(true);}
 }
 const stateOk=mesh.subMeshes.length===initial.length&&initial.every((s,i)=>s===mesh.subMeshes[i]&&(s._drawWrappers||[]).length===wrappers[i].length&&wrappers[i].every((e,k)=>e===s._drawWrappers?.[k]?.effect))&&mesh.visibility===row.visibility&&mesh.isEnabled?.()===enabled&&mesh.thinInstanceCount===count&&(!buffer||mesh._thinInstanceDataStorage?.matrixData===buffer&&matrix.length===buffer.length&&matrix.every((v,i)=>Object.is(v,buffer[i])));
 if(!stateOk)reason='live owner state changed';
 if(reason&&pinned)retention.dropExact(effect);
 return reason?fail(reason,{mismatch,wallMs:performance.now()-start}):{status:effect._isReady===true?'ready-exact':'pinned-exact-pending',actualKeyHash:observedHash(key),actualDefinesHash:observedHash(defines),wallMs:performance.now()-start};
}
// Bounded one attempt per actual kickoff frame, no work in match time>0.
export function createObservedKickoffWarmup({enabled=false,manifest=[],enqueue=queueMicrotask,attempt,maxTotalWallMs=1200}={}){
 if(!enabled)return null;const tried=new Set(),rows=[];let context=null,queued=false,entered=false,closed=false,wall=0;
 const id=r=>[r.mesh,r.material,r.cameraDefine,r.keyHash].join('|');
 function afterFrame(c,scene,profile){context=c;if(closed||queued)return;const eligible=profile===true&&eligibleKickoff(c);if(!eligible){if(entered)closed=true;return;}entered=true;
  const row=manifest.find(r=>!tried.has(id(r)));if(!row||wall>=maxTotalWallMs){closed=true;return;}
  queued=true;enqueue(()=>{queued=false;if(closed||context!==c||!eligibleKickoff(context))return;tried.add(id(row));
   const matches=scene.meshes.filter(m=>m.name===row.mesh),mesh=matches.length===1?matches[0]:null;
   try{const result=mesh?attempt(mesh,row):{status:'skipped',reason:'owner absent/ambiguous'};wall+=Number.isFinite(result.wallMs)?result.wallMs:0;rows.push({mesh:row.mesh,material:row.material,cameraDefine:row.cameraDefine,keyHash:row.keyHash,definesHash:row.definesHash,kickoffElapsed:c.kickoffElapsed,...result})}catch(e){rows.push({mesh:row.mesh,status:'skipped',reason:String(e?.message||e)})}
  });
 }
 return{afterFrame,report:()=>({rows:rows.map(r=>({...r})),attempted:tried.size,wallMs:wall,closed}),close(){closed=true;context=null}};
}
