// Isolated 181.1 diagnostic and preflight helper. No default runtime integration.
// Exact target shader source hashes observed in matched 181.0/181.1 PR220 trace.
export const perspectiveTargets=Object.freeze(['56fe5769/cfa08918','2db941af/54571d70']);
const targetSet=new Set(perspectiveTargets);
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)};
const className=x=>x?.getClassName?.()||x?.constructor?.name||'';
const shaderName=x=>typeof x==='string'?x:x?.vertex===x?.fragment?x.vertex:null;
function describeOwner(mat,mesh,useInstances){
 if(!mat||!mesh)return null;
 return {meshName:mesh.name,materialName:mat.name,materialClass:className(mat),useInstances:!!useInstances,thinInstances:!!mesh.hasThinInstances,visibility:mesh.visibility,receiveShadows:!!mesh.receiveShadows,vertexColor:!!mesh.useVertexColors,vertexAlpha:!!mesh.hasVertexAlpha};
}
function defineOptions(args){const opts=args[1],modern=opts&&typeof opts==='object'&&!Array.isArray(opts);return {family:shaderName(args[0]),defines:String(modern?opts.defines??'':args[4]??''),attributes:(modern?opts.attributes:args[1])||[],samplers:(modern?opts.samplers:args[3])||[]};}
// One controlled native camera toggle only, then dispose. Attach after scene prepare.
// Hooks only this engine/context and existing scene materials; no ongoing production trace.
export function installPerspectiveOwnerTrace(scene){
 const engine=scene?.getEngine?.(),gl=engine?._gl;if(!engine||!gl||typeof engine.createEffect!=='function')return {active:false,rows:[],dispose(){}};
 const shaders=new WeakMap(),attached=new WeakMap(),rows=[],restore=[];let owner=null,effectContext=null,active=true;
 const wrap=(o,k,make)=>{const original=o[k];if(typeof original!=='function')return false;const had=Object.prototype.hasOwnProperty.call(o,k),fn=make(original);try{o[k]=fn;if(o[k]!==fn)return false}catch{return false}
  restore.push(()=>{if(o[k]!==fn)return;try{if(had)o[k]=original;else delete o[k]}catch{}});return true;};
 const materialSet=new Set([...(scene.materials||[]),...(scene.meshes||[]).flatMap(m=>m.material?.subMaterials||[m.material]).filter(Boolean)]);
 for(const m of materialSet){
  wrap(m,'isReadyForSubMesh',orig=>function(mesh,subMesh,useInstances,...tail){const old=owner;owner=describeOwner(this,mesh,useInstances);try{return orig.call(this,mesh,subMesh,useInstances,...tail)}finally{owner=old}});
  wrap(m,'isReady',orig=>function(mesh,useInstances,...tail){const old=owner;owner=describeOwner(this,mesh,useInstances)||old;try{return orig.call(this,mesh,useInstances,...tail)}finally{owner=old}});
 }
 if(!wrap(engine,'createEffect',orig=>function(...args){const old=effectContext;effectContext={owner,options:defineOptions(args)};try{return orig.apply(this,args)}finally{effectContext=old}})||
 !wrap(gl,'shaderSource',orig=>function(shader,source){if(active)shaders.set(shader,hash(String(source)));return orig.call(this,shader,source)})||
 !wrap(gl,'attachShader',orig=>function(program,shader){if(active){const a=attached.get(program)||[];a.push(shader);attached.set(program,a)}return orig.call(this,program,shader)})||
 !wrap(gl,'linkProgram',orig=>function(program){const signature=(attached.get(program)||[]).map(s=>shaders.get(s)||'unknown').join('/');const before=performance.now();try{return orig.call(this,program)}finally{if(active&&targetSet.has(signature))rows.push({signature,owner:effectContext?.owner||owner,options:effectContext?.options||null,callMs:performance.now()-before})}})){
  active=false;for(const f of restore.reverse())f();return {active:false,rows:[],dispose(){}};
 }
 return {active:true,rows,dispose(){if(!active)return;active=false;for(const f of restore.reverse())f()}};
}
// Requires both exact observed target signatures and actual owner records, not guessed families.
export function validatePerspectiveManifest(rows){
 if(!Array.isArray(rows))return null;const found=[];
 for(const signature of perspectiveTargets){
  const family=signature===perspectiveTargets[0]?'default':'pbr';
  const rowsFor=rows.filter(r=>r.signature===signature&&r.owner?.meshName&&r.owner?.materialName&&r.options?.family===family&&/(?:^|\n)\s*#define\s+CAMERA_PERSPECTIVE(?:\s|$)/.test(String(r.options.defines)));
  const keys=new Set(rowsFor.map(r=>JSON.stringify(r.owner)));if(keys.size!==1)return null;
  found.push(rowsFor[0]);
 }return found;
}
// Use existing match-local retention.withStandard scope; no new textures/material/meshes.
// Exact target SHA verification is mandatory in subsequent native boot; helper itself makes no hash claims.
export async function warmPerspectiveMaterialOwners(B,scene,camera,retention,rows){
 const manifest=validatePerspectiveManifest(rows);
 if(!manifest||!B?.Camera||!scene||!camera||camera.mode!==B.Camera.ORTHOGRAPHIC_CAMERA||scene.activeCamera!==camera||scene.getEngine?.().isWebGPU||typeof retention?.withStandard!=='function')
  return {active:false,reason:'exact owner manifest and WebGL orthographic prepare required',attempted:0};
 const resolved=[];
 for(const r of manifest){
  const d=r.owner,meshes=(scene.meshes||[]).filter(m=>m.name===d.meshName&&m.material?.name===d.materialName&&className(m.material)===d.materialClass);
  if(meshes.length!==1)return {active:false,reason:'missing/ambiguous material owner '+d.meshName,attempted:0};
  const mesh=meshes[0],mat=mesh.material;
  // Do not manufacture unsupported/effected owner configuration.
  if(mesh.isDisposed?.()||typeof mat.forceCompilationAsync!=='function'||!!mesh.receiveShadows!==d.receiveShadows||!!mesh.useVertexColors!==d.vertexColor||!!mesh.hasVertexAlpha!==d.vertexAlpha||!Number.isFinite(d.visibility))
   return {active:false,reason:'owner render flags differ at startup '+d.meshName,attempted:0};
  if(d.thinInstances&&(!Number.isFinite(mesh.thinInstanceCount)||!mesh.hasThinInstances&&!(mesh._thinInstanceDataStorage?.matrixData?.length>=16)))
   return {active:false,reason:'owner has no existing thin-instance buffer '+d.meshName,attempted:0};
  if(!d.thinInstances&&mesh.hasThinInstances)return {active:false,reason:'owner thin-instance state differs '+d.meshName,attempted:0};
  resolved.push({r,mesh,mat});
 }
 const mode=camera.mode;let attempted=0;const errors=[];
 try{
  camera.mode=B.Camera.PERSPECTIVE_CAMERA;camera.getProjectionMatrix?.(true);
  await retention.withStandard(async()=>{
   for(const {r,mesh,mat} of resolved){
    const visibility=mesh.visibility,thin=mesh.thinInstanceCount;
    try{mesh.visibility=r.owner.visibility;if(r.owner.thinInstances&&!mesh.hasThinInstances)mesh.thinInstanceCount=1;attempted++;
     await mat.forceCompilationAsync(mesh,{useInstances:r.owner.useInstances});
    }catch(e){errors.push({signature:r.signature,reason:String(e?.message||e)})}
    finally{mesh.visibility=visibility;if(r.owner.thinInstances&&Number.isFinite(thin))mesh.thinInstanceCount=thin;}
   }
  });
 }finally{camera.mode=mode;camera.getProjectionMatrix?.(true)}
 return {active:true,attempted,errors,expected:manifest.map(x=>x.signature),verified:false};
}
