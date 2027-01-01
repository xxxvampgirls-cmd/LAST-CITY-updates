// Private exact-owner warmup. No rendered frames or speculative program keys.
// Resolve existing authored owners only; preflight uses detached SubMesh as
// Babylon forceCompilation does, but explicitly cleans up its draw cache.
import {shaderOwnerManifest} from './shader-owner-manifest.mjs';
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')};
const fail=(row,reason,extra={})=>({mesh:row.mesh,material:row.material,keyHash:row.keyHash,programKey:row.programKey,...(row.observed?{cameraDefine:row.cameraDefine,definesHash:row.definesHash}:{}),status:'skipped',reason,...extra});
export function exactEffectKey(engine,args){
 const n=args[0],o=args[1],v=typeof n==='string'?n:n?.vertexToken||n?.vertexSource||n?.vertexElement||n?.vertex,f=typeof n==='string'?n:n?.fragmentToken||n?.fragmentSource||n?.fragmentElement||n?.fragment;
 let defines=args[4]??o?.defines??'';const global=engine._getGlobalDefines();if(global)defines+=global;
 return v+'+'+f+'@'+defines;
}
const sameArray=(a,b)=>a?.length===b?.length&&Array.from(a||[]).every((x,i)=>Object.is(x,b[i]));
function resolve(scene,row){
 const matches=scene.meshes.filter(m=>m.name===row.mesh);if(matches.length!==1)return {reason:matches.length?'ambiguous owner name':'owner not loaded before ready'};
 const mesh=matches[0],sub=mesh.subMeshes?.find(s=>s._id===row.submesh&&s.materialIndex===row.materialIndex);
 if(!sub||mesh.isDisposed?.()||!(mesh.getTotalVertices?.()>0))return {reason:'exact submesh unavailable'};
 const base=mesh.material,material=Array.isArray(base?.subMaterials)?base.subMaterials[sub.materialIndex]:base;
 if(material?.name!==row.material||material.getClassName?.()!==row.materialClass||typeof material.isReadyForSubMesh!=='function')return {reason:'owner material identity mismatch'};
 if(mesh.receiveShadows!==row.receiveShadows||mesh.visibility!==row.visibility)return {reason:'owner render flags differ'};
 const count=mesh.thinInstanceCount,storage=mesh._thinInstanceDataStorage,buffer=storage?.matrixData;
 if(row.thinInstances&&(!Number.isInteger(count)||count<0||!storage?.matrixBuffer||!(buffer?.length>=16)))return {reason:'authored thin-instance buffer absent'};
 if(!row.thinInstances&&mesh.hasThinInstances)return {reason:'owner thin-instance flags differ'};
 return {mesh,sub,material,count,buffer};
}
function withNoFallback(args){const a=args.slice(),o=a[1];if(o&&typeof o==='object'&&!Array.isArray(o)&&o.attributes!==undefined)a[1]={...o,fallbacks:null};else a[5]=null;return a}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function warmExactPerspectiveOwners(B,scene,camera,retention,{enabled=false,manifest=shaderOwnerManifest,maxTotalMs=8000,allowObservedDeviceHashes=false,clock=()=>performance.now(),pause=wait}={}){
 const engine=scene?.getEngine?.();
 if(!enabled||B?.Engine?.Version!=='9.39.0'||engine?.isWebGPU||scene.activeCamera!==camera||camera.mode!==B.Camera.ORTHOGRAPHIC_CAMERA||typeof retention?.withExactAttempt!=='function'||typeof engine?._getGlobalDefines!=='function')return {active:false,reason:'disabled or unsupported exact pre-ready profile',rows:[]};
 const pass=camera.renderPassId,passName=engine.getRenderPassNames?.()?.[pass];
 if(!Number.isInteger(pass)||passName!=='Camera MOBA camera')return {active:false,reason:'exact camera pass unavailable',rows:[]};
 const start=clock(),mode=camera.mode,oldPass=engine.currentRenderPassId,rows=[],before=retention.info();
 try{
  camera.mode=B.Camera.PERSPECTIVE_CAMERA;camera.getProjectionMatrix(true);engine.currentRenderPassId=pass;
  for(const row of manifest){
   if(clock()-start>=maxTotalMs){rows.push(fail(row,'pre-ready time budget exhausted'));continue;}
   const observed=row.observed===true;
   if(observed&&(!allowObservedDeviceHashes||row.group!=='static'||row.family!=='default'||row.passName!==passName||!['CAMERA_PERSPECTIVE','CAMERA_ORTHOGRAPHIC'].includes(row.cameraDefine)||!(/^[a-f0-9]{8}$/).test(row.keyHash)||!(/^[a-f0-9]{8}$/).test(row.definesHash))){rows.push(fail(row,'observed device scope rejected'));continue;}
   if(!observed&&!retention.canPinExact(row.key,row.family)){rows.push(fail(row,'exact pin pool full'));continue;}
   const requestedMode=observed&&row.cameraDefine==='CAMERA_ORTHOGRAPHIC'?B.Camera.ORTHOGRAPHIC_CAMERA:B.Camera.PERSPECTIVE_CAMERA;
   if(camera.mode!==requestedMode){camera.mode=requestedMode;camera.getProjectionMatrix(true);}
   const found=resolve(scene,row);if(found.reason){rows.push(fail(row,found.reason));continue;}
   const {mesh,material,count,buffer}=found,original=engine.createEffect,submeshes=mesh.subMeshes.slice(),bufferSnapshot=buffer?.slice(),visibility=mesh.visibility,enabledState=mesh.isEnabled?.(),hot=material.allowShaderHotSwapping;
   let temp=null,effect=null,pinned=false,mismatch=null,attempted=0,reason=null,actualKey=null,actualDefines=null,started=clock();
   function guarded(...args){
    const k=exactEffectKey(engine,args),prefix=row.family+'+'+row.family+'@',d=k.startsWith(prefix)?k.slice(prefix.length):null;
    const keyMatches=observed?d!==null&&hash(k)===row.keyHash&&hash(d)===row.definesHash:k===row.key;
    if(!keyMatches){mismatch={actualHash:hash(k),expectedHash:row.keyHash,...(observed?{actualDefinesHash:d===null?null:hash(d),expectedDefinesHash:row.definesHash}:{})};throw Error('unexpected exact key (not compiled)');}
    if(attempted++)throw Error('multiple effect requests (not compiled)');
    if(observed&&!retention.canPinExact(k,row.family))throw Error('exact pin pool full (not compiled)');
    const actual=withNoFallback(args);actualKey=k;actualDefines=observed?d:row.defines;effect=original.apply(this,actual);
    // The hashes only select an observed device variant. The real runtime
    // generated full program key and full defines are always checked exactly.
    if(effect?.key!==actualKey||effect?.defines!==actualDefines)throw Error('returned effect variant differs');
    pinned=retention.pinExact(effect,actual,row.family,actualKey);if(!pinned)throw Error('exact pin failed');
    return effect;
   }
   try{
    if(row.thinInstances&&count===0)mesh.thinInstanceCount=1;
    material.allowShaderHotSwapping=false;
    // As in Babylon forceCompilation: detached, no bounds work, not registered.
    temp=new B.SubMesh(row.materialIndex,0,0,0,0,mesh,undefined,false,false);
    engine.createEffect=guarded;
    try{retention.withExactAttempt(()=>material.isReadyForSubMesh(mesh,temp,row.useInstances));}finally{engine.createEffect=original;}
    if(!attempted||!effect||!pinned)reason='readiness did not request exact effect';
    else while(!effect.isReady?.()&&clock()-start<maxTotalMs&&clock()-started<2500&&!effect.getCompilationError?.())await pause(16);
    if(!reason&&(!effect.isReady?.()||effect.getCompilationError?.()))reason='exact effect readiness timeout/error';
    if(!reason&&(effect.key!==actualKey||effect.defines!==actualDefines))reason='final effect defines drift';
   }catch(e){reason=String(e.message||e);}
   finally{
    if(engine.createEffect===guarded)engine.createEffect=original;
    material.allowShaderHotSwapping=hot;if(row.thinInstances&&mesh.thinInstanceCount!==count)mesh.thinInstanceCount=count;
    // Detached SubMesh.dispose() would splice(-1,1) from real mesh.subMeshes
    // in Babylon9.39. Dispose only its draw wrappers (immediate ref release).
    const owned=effect&&temp?._drawWrappers?.some(x=>x?.effect===effect);
    temp?.resetDrawCache?.(undefined,true);if(effect&&!owned)effect.dispose?.();
    if(reason&&pinned)retention.dropExact(effect);
   }
   if(!sameArray(mesh.subMeshes,submeshes)||mesh.visibility!==visibility||mesh.isEnabled?.()!==enabledState||mesh.thinInstanceCount!==count||buffer&&(!sameArray(mesh._thinInstanceDataStorage?.matrixData,bufferSnapshot)||mesh._thinInstanceDataStorage?.matrixData!==buffer)){
    if(pinned&&!reason)retention.dropExact(effect);reason='owner state changed during preflight';
   }
   rows.push(reason?fail(row,reason,{attempted,mismatch,actualKeyHash:actualKey?hash(actualKey):null}):{mesh:row.mesh,material:row.material,keyHash:row.keyHash,programKey:row.programKey,status:'ready-exact',actualKeyHash:hash(actualKey),...(observed?{cameraDefine:row.cameraDefine,definesHash:row.definesHash,actualDefinesHash:hash(actualDefines)}:{}),wallMs:clock()-started});
  }
 }finally{engine.currentRenderPassId=oldPass;camera.mode=mode;camera.getProjectionMatrix(true);}
 const after=retention.info();return {active:true,rows,ready:rows.filter(r=>r.status==='ready-exact').length,elapsedMs:clock()-start,retentionBefore:before,retentionAfter:after,ordinaryEvictionsDelta:after.evicted-before.evicted,verifiedNativeProgramKeys:false};
}
