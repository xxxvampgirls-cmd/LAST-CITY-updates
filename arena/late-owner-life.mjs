// Private diagnostics only. Never call material/mesh/effect isReady() or compile.
const owners=new Map([['jungle-Mesh_0','Sunstone | Gilded carapace'],['Buran_LOD1','Buran painted coat mobile LOD']]);
export function createLateOwnerLifecycle(scene,{enabled=false,clock=()=>performance.now(),maxOwners=8}={}){
 if(!enabled)return null;
 const engine=scene.getEngine(),tracked=new Map(),rows=[];let current={},closed=false,dropped=0,error=null;
 function context(c){if(!closed)current={matchSeconds:c?.matchSeconds??null,kickoffActive:c?.kickoffActive??null,kickoffElapsed:c?.kickoffElapsed??null,assetLoading:c?.assetLoading??null};}
 function record(m,stage){const pass=scene.activeCamera?.renderPassId??engine.currentRenderPassId,wrappers=m.subMeshes?.map(s=>s._drawWrappers?.[pass]?.effect)||[];
  rows.push({stage,mesh:m.name,meshId:m.uniqueId,material:m.material.name,wallMs:clock(),...current,pass,currentRenderPassId:engine.currentRenderPassId,passName:engine.getRenderPassNames?.()?.[pass]??null,enabled:m.isEnabled?.()??null,visible:m.isVisible??null,visibility:m.visibility??null,effectPresent:wrappers.some(Boolean),effectReady:wrappers.some(e=>e?._isReady===true)});}
 function observe(root,stage){
  if(closed||scene.isDisposed||!root||!['registered','visible'].includes(stage))return;
  for(const m of root.getChildMeshes()){
   if(m.getScene?.()!==scene||m.isDisposed?.()||owners.get(m.name)!==m.material?.name||!owners.has(m.name))continue;
   let s=tracked.get(m);if(!s){if(tracked.size>=maxOwners){dropped++;continue;}s=new Set();tracked.set(m,s);}
   if(s.has(stage))continue;
   if(stage==='visible'&&(!m.isEnabled?.()||m.isVisible===false||m.visibility===0))continue;
   s.add(stage);record(m,stage);
  }
 }
 function afterFrame(){if(closed||scene.isDisposed)return;const a=scene.getActiveMeshes?.();if(!a?.data)return;const pass=scene.activeCamera?.renderPassId??engine.currentRenderPassId;
  for(const[m,s]of tracked){if(m.isDisposed?.()||s.has('active-ready'))continue;let active=false;for(let i=0;i<a.length;i++)if(a.data[i]===m){active=true;break;}if(!active)continue;
   if(!m.subMeshes?.some(sub=>sub._drawWrappers?.[pass]?.effect?._isReady===true))continue;
   s.add('active-ready');record(m,'active-ready');}
 }
 function seal(){closed=true;tracked.clear();current={};}
 function close(){seal();rows.length=0;}
 scene.onDisposeObservable.addOnce(close);
 const safe=fn=>(...args)=>{if(error)return;try{return fn(...args)}catch(e){error=String(e?.message||e)}};
 return{context:safe(context),observe:safe(observe),afterFrame:safe(afterFrame),representatives:()=>{if(closed)return[];const a=scene.getActiveMeshes?.();if(!a?.data)return[];const out=[];for(const[m,s]of tracked){if(!s.has('active-ready')||m.isDisposed?.())continue;for(let i=0;i<a.length;i++)if(a.data[i]===m){out.push(m);break;}}return out},report:()=>({rows:rows.map(r=>({...r})),dropped,closed,error}),seal,close};
}
