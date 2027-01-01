// Compact opt-in phone trace derived from validated 9.39 owner lifecycle.
// No GL source capture, compile, asset, hidden frame or GPU timer. While a
// measured scene.render runs, retain direct readiness stack pointers only;
// allocate compact evidence only on observed compiler callbacks.
const hash=s=>{if(typeof s!=='string')return null;let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')};
const str=x=>typeof x==='string'?x.slice(0,128):null;
const int=x=>Number.isInteger(x)?x:null;
function ownerInfo(mesh,sub,mat,instances,kind){if(!mesh)return null;mat??=Array.isArray(mesh.material?.subMaterials)?mesh.material.subMaterials[sub?.materialIndex]:mesh.material;
 return{kind,mesh:str(mesh.name),meshId:int(mesh.uniqueId),material:str(mat?.name),materialId:int(mat?.uniqueId),materialClass:str(mat?.getClassName?.()),submesh:int(sub?._id),materialIndex:int(sub?.materialIndex),instances:typeof instances==='boolean'?instances:null,thinCount:int(mesh.thinInstanceCount),receiveShadows:typeof mesh.receiveShadows==='boolean'?mesh.receiveShadows:null};
}
export function installPhoneShaderOwners(B,scene,{enabled=false,capacity=16,clock=()=>performance.now()}={}){
 const inactive=reason=>({active:false,begin(){},end(){return {supported:false,reason,rows:[]}},dispose(){}});
 if(!enabled)return inactive('disabled');
 const engine=scene?.getEngine?.(),bo=engine?.onBeforeShaderCompilationObservable,ao=engine?.onAfterShaderCompilationObservable;
 if(B?.Engine?.Version!=='9.39.0'||engine?.isWebGPU||!engine?._gl||typeof engine.createEffect!=='function'||typeof engine.createShaderProgram!=='function'||typeof B.Effect?.prototype?._prepareEffect!=='function'||!bo?.add||!ao?.add||!bo?.remove||!ao?.remove)return inactive('exact WebGL hooks unavailable');
 capacity=Math.max(1,Math.min(24,Math.floor(capacity)||16));
 const undo=[],patched=new WeakMap(),pipelineMeta=new WeakMap(),effectMeta=new WeakMap();
 let active=false,disposed=false,mesh=null,sub=null,mat=null,instances=null,kind=null,request=null,effect=null,program=null,rows=[],pending=new Map(),ignored=new Set(),overflow=0,errors=0,beforeCount=0,afterCount=0,orphans=0;
 const snapshot=()=>ownerInfo(mesh,sub,mat,instances,kind);
 const safe=f=>{try{return f()}catch{errors++;return null}};
 function wrap(obj,key,make,required=true){
  if(!obj||typeof obj[key]!=='function'){if(required)throw Error('missing hook '+key);return}
  let seen=patched.get(obj);if(!seen){seen=new Set();patched.set(obj,seen)}if(seen.has(key))return;seen.add(key);
  const d=Object.getOwnPropertyDescriptor(obj,key),old=obj[key],fn=make(old);if(d&&!('value'in d))throw Error('accessor');
  Object.defineProperty(obj,key,d?{...d,value:fn}:{configurable:true,writable:true,value:fn});
  undo.push(()=>{if(obj[key]===fn){if(d)Object.defineProperty(obj,key,d);else delete obj[key]}else errors++});
 }
 function withOwner(m,s,a,i,k,old,self,args){
  const pm=mesh,ps=sub,pa=mat,pi=instances,pk=kind;
  mesh=m;sub=s;mat=a;instances=i;kind=k;
  try{return old.apply(self,args)}finally{mesh=pm;sub=ps;mat=pa;instances=pi;kind=pk}
 }
 function materialHook(k,old){return function(...a){const m=a[0];if(!active||m?.getScene?.()!==scene)return old.apply(this,a);return withOwner(m,k==='isReadyForSubMesh'?a[1]:null,this,k==='isReadyForSubMesh'?a[2]:a[1],'material-readiness',old,this,a)}}
 function subHook(k,select,old){return function(...a){if(!active)return old.apply(this,a);const s=select.call(this,a),m=s?.getMesh?.()||s?.getRenderingMesh?.();if(m?.getScene?.()!==scene)return old.apply(this,a);return withOwner(m,s,null,a[1],k,old,this,a)}}
 function metadata(){return{owner:safe(snapshot)||effectMeta.get(effect)?.owner||null,request,effect}}
 function compact(p){
  const e=effect||p?.meta?.effect||null,r=request||p?.meta?.request||null;
  const opts=r?.[1],d=e?.defines??(opts&&typeof opts==='object'&&!Array.isArray(opts)&&opts.attributes!==undefined?opts.defines:r?.[4]),key=e?.key??e?._key;
  const direct=safe(snapshot),associated=p?.meta?.owner||null,owner=direct||associated||null;
  const pass=engine.currentRenderPassId,passNames=engine.getRenderPassNames?.(),defines=typeof d==='string'?d.split('\n'):null;
  return{owner,ownership:direct?'direct-stack':associated?'associated-async':'unscoped',pass:int(pass),passName:str(passNames?.[pass]),effectKeyHash:hash(key),definesHash:hash(d),shaderFamily:typeof r?.[0]==='string'?str(r[0]):str(r?.[0]?.vertexToken??r?.[0]?.vertex),cameraDefine:defines?.includes('#define CAMERA_PERSPECTIVE')?'CAMERA_PERSPECTIVE':defines?.includes('#define CAMERA_ORTHOGRAPHIC')?'CAMERA_ORTHOGRAPHIC':null,shaderUnlit:defines?defines.includes('#define UNLIT'):null,compileWallMs:null};
 }
 try{
  const prototypes=new Set([B.Material?.prototype,B.StandardMaterial?.prototype,B.PBRBaseMaterial?.prototype,B.PBRMaterial?.prototype,B.ShaderMaterial?.prototype,B.MultiMaterial?.prototype]);
  for(const m of scene.materials||[]){let p=Object.getPrototypeOf(m);while(p&&p!==Object.prototype){prototypes.add(p);p=Object.getPrototypeOf(p)}}
  for(const p of prototypes)for(const k of ['isReadyForSubMesh','isReady'])if(p&&Object.hasOwn(p,k)&&typeof p[k]==='function')wrap(p,k,old=>materialHook(k,old));
  wrap(B.SubMesh?.prototype,'render',old=>subHook('submesh-render',function(){return this},old),false);
  wrap(B.Mesh?.prototype,'render',old=>subHook('mesh-render',a=>a[0],old),false);
  for(const [klass,k] of [[B.ShadowGenerator,'shadow'],[B.DepthRenderer,'depth'],[B.GeometryBufferRenderer,'geometry-buffer']])for(const method of ['isReady','_renderSubMeshForShadowMap'])wrap(klass?.prototype,method,old=>subHook(k+'-'+method,a=>a[0],old),false);
  wrap(engine,'createEffect',old=>function(...a){if(!active||this!==engine)return old.apply(this,a);const prior=request;request=a;try{const out=old.apply(this,a);if(out&&typeof out==='object'&&out._isReady!==true&&!effectMeta.has(out))effectMeta.set(out,{owner:safe(snapshot),request:a,effect:out});return out}finally{request=prior}});
  wrap(B.Effect.prototype,'_prepareEffect',old=>function(...a){if(!active||this.getEngine?.()!==engine)return old.apply(this,a);const pe=effect,pr=request;effect=this;request??=effectMeta.get(this)?.request||null;try{return old.apply(this,a)}finally{effect=pe;request=pr}});
  wrap(engine,'_preparePipelineContextAsync',old=>function(...a){if(active&&a[0]&&typeof a[0]==='object')pipelineMeta.set(a[0],metadata());return old.apply(this,a)},false);
  for(const k of ['createShaderProgram','createRawShaderProgram'])wrap(engine,k,old=>function(...a){if(!active||this!==engine)return old.apply(this,a);const oldProgram=program;program={pipeline:a[0],meta:pipelineMeta.get(a[0])||null};try{return old.apply(this,a)}finally{program=oldProgram}},k==='createShaderProgram');
  const b=bo.add((_,st)=>{if(!active)return;beforeCount++;const target=st?.target;if(!target||pending.has(target)||ignored.has(target)){orphans++;return}if(rows.length>=capacity){overflow++;ignored.add(target);return}
   const p=program?.pipeline===target?program:{meta:pipelineMeta.get(target)||null},r=safe(()=>compact(p));if(!r){ignored.add(target);return}rows.push(r);pending.set(target,{row:r,start:clock()});
  });undo.push(()=>bo.remove(b));
  const a=ao.add((_,st)=>{if(!active)return;afterCount++;const target=st?.target;if(ignored.delete(target))return;const p=pending.get(target);if(!p){orphans++;return}pending.delete(target);p.row.compileWallMs=clock()-p.start});undo.push(()=>ao.remove(a));
 }catch(e){for(const f of undo.reverse())safe(f);return inactive('install failed: '+String(e?.message||e))}
 return{active:true,begin(){if(disposed)return;rows=[];pending=new Map();ignored=new Set();overflow=errors=beforeCount=afterCount=orphans=0;active=true},end(){active=false;return{supported:true,complete:!overflow&&!errors&&!orphans&&!pending.size&&beforeCount===afterCount,rows,before:beforeCount,after:afterCount,overflow,errors,orphans,pending:pending.size,note:'Same-frame compiler callback wall time only; actual effect/cache hash FNV32, no GL link or GPU completion. Direct owner only triggering proof.'}},dispose(){if(disposed)return;active=false;disposed=true;for(const f of undo.reverse())safe(f)}};
}
