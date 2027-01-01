// Browser injectable, scoped around genuine Scene.isReady calls; no extra readiness calls.
module.exports = function installReadinessObserver({maxEvents=160,maxDetails=32}={}) {
  const B=window.BABYLON;
  if(!B?.Scene?.prototype?.isReady)throw Error('Babylon Scene unavailable');
  const original=B.Scene.prototype.isReady, started=performance.now(), trace=[], last=new WeakMap();
  const label=o=>({name:String(o?.name??o?.id??''),id:o?.uniqueId??null,type:o?.constructor?.name??''});
  const textures=m=>(m?.getActiveTextures?.()||[]).map(t=>{const i=t.getInternalTexture?.();return {...label(t),internal:!!i,internalId:i?.uniqueId??null,internalReady:i?.isReady??null,blocking:t.isBlocking??null};});
  let discarded=0;
  function record(row){
    if(trace.length>=maxEvents){discarded++;return;}
    trace.push(row);
    console.info('[qa-readiness] '+JSON.stringify(row));
  }
  function wrapped(...args){
    const scene=this,engine=scene.getEngine(),restore=[],fail=[],skip=[];
    const add=(kind,obj,extra={})=>{fail.push({kind,...label(obj),...extra});};
    const hook=(obj,key,kind,describe=()=>({}))=>{
      if(!obj||typeof obj[key]!=='function')return;
      const own=Object.getOwnPropertyDescriptor(obj,key),fn=obj[key];
      if(own&&!own.configurable){skip.push({kind,...label(obj),key});return;}
      try{
        Object.defineProperty(obj,key,{configurable:true,writable:true,value:function(...a){
          const out=fn.apply(this,a);
          if(out===false){let detail={};try{detail=describe(this,a)}catch{}add(kind,this,detail);}
          return out;
        }});
        restore.push(()=>own?Object.defineProperty(obj,key,own):delete obj[key]);
      }catch{skip.push({kind,...label(obj),key})}
    };
    if(scene._isDisposed)add('scene-disposed',scene);
    for(const d of scene._pendingData||[])add('pending-data',d);
    for(const g of scene.geometries||[])if(g.delayLoadState===2)add('geometry-loading',g);
    for(const m of scene.meshes||[])hook(m,'isReady','mesh',(q)=>({material:label(q.material),enabled:q.isEnabled?.(),textures:textures(q.material),geometry:label(q.geometry),subMeshEffects:(q.subMeshes||[]).slice(0,8).map(sm=>{const e=sm.effect;return{effectId:e?.uniqueId??null,effectReady:e?._isReady??null,error:e?._compilationError??null}})}));
    for(const c of scene.activeCameras?.length?scene.activeCameras:[scene.activeCamera])hook(c,'isReady','camera');
    for(const q of scene.particleSystems||[])hook(q,'isReady','particle');
    for(const q of scene.proceduralTextures||[])hook(q,'isReady','procedural-texture');
    for(const q of scene.layers||[])hook(q,'isReady','layer');
    for(const q of scene.effectLayers||[])hook(q,'isLayerReady','effect-layer');
    for(const q of scene._isReadyChecks||[])hook(q,'isReady','custom-check');
    for(const q of scene._isReadyForMeshStage||[])hook(q,'action','mesh-stage',(_,a)=>({mesh:label(a[0])}));
    hook(scene.depthPeelingRenderer,'isReady','depth-peeling');
    hook(engine,'areAllEffectsReady','engine-effects',q=>({effects:Object.entries(q._compiledEffects||{}).filter(([,e])=>e._isReady===false).slice(0,maxDetails).map(([key,e])=>({key:key.slice(0,120),error:e._compilationError||null}))}));
    let result;
    try {result=original.apply(scene,args);return result;} finally {
      for(const f of restore.reverse())f();
      const row={elapsed:Math.round(performance.now()-started),scene:label(scene),result:result??null,failCount:fail.length,fail:fail.slice(0,maxDetails),unobserved:skip.slice(0,maxDetails)};
      const signature=JSON.stringify([row.result,row.fail,row.failCount,row.unobserved]);const prev=last.get(scene);
      if(!prev||prev.signature!==signature||row.elapsed-prev.elapsed>=2000){last.set(scene,{signature,elapsed:row.elapsed});record(row);}
    }
  }
  B.Scene.prototype.isReady=wrapped;
  window.__qaReadiness={snapshot:()=>({trace:trace.slice(),discarded}),stop:()=>{if(B.Scene.prototype.isReady===wrapped)B.Scene.prototype.isReady=original;return {trace:trace.slice(),discarded};}};
};
