// Installed only by the native browser regression immediately before reset.
// Does not change reset, timeouts, asset state, or rendering.
module.exports = function installResetReadinessAudit() {
  const start=performance.now(),events=[],limit=320;
  let dropped=0,phaseObject,restorePhase=null;
  function mark(stage,details={}) {
    if(events.length>=limit){dropped++;return;}
    const event={ms:Math.round((performance.now()-start)*10)/10,stage,...details};
    events.push(event);
    console.info("[reset-audit] "+JSON.stringify(event));
  }
  const previous=Object.getOwnPropertyDescriptor(window,'__turboPrep');
  phaseObject=window.__turboPrep;
  function observePhase(next){
    restorePhase?.();restorePhase=null;
    phaseObject=next;
    if(!next||typeof next!=='object')return;
    let phase=next.phase;
    const initial=Object.getOwnPropertyDescriptor(next,'phase');
    if(initial?.configurable===false)return;
    mark('world-phase',{phase});
    Object.defineProperty(next,'phase',{configurable:true,enumerable:true,get(){return phase},set(v){phase=v;mark('world-phase',{phase:v})}});
    restorePhase=()=>Object.defineProperty(next,'phase',{configurable:true,enumerable:true,writable:true,value:phase});
  }
  if(!previous||previous.configurable!==false){
    Object.defineProperty(window,'__turboPrep',{configurable:true,enumerable:true,get(){return phaseObject},set(next){observePhase(next)}});
  }
  const proto=CanvasRenderingContext2D.prototype,original=proto.getImageData;
  let id=0;
  const wrapped=function(...args){
    const n=++id,w=args[2],h=args[3],begin=performance.now();
    const record=n<=12||w*h>=262144;
    if(record)mark('canvas-read-begin',{n,w,h,canvasW:this.canvas.width,canvasH:this.canvas.height});
    try{return original.apply(this,args)}finally{
      const elapsed=performance.now()-begin;
      if(record||elapsed>=40)mark('canvas-read-end',{n,w,h,elapsed:Math.round(elapsed*10)/10});
    }
  };
  proto.getImageData=wrapped;
  const step=document.getElementById('assetStep'),pct=document.getElementById('assetPct');
  let last='';
  const observer=new MutationObserver(()=>{
    const text=step?.textContent||'',progress=pct?.textContent||'';
    const s=text.replace(/\d+\s*\/\s*\d+/g,'…')+':'+(Number.parseInt(progress)>=83?progress:'');
    if(s!==last){last=s;mark('loading-progress',{text,progress})}
  });
  if(step)observer.observe(step,{childList:true,subtree:true,characterData:true});
  if(pct)observer.observe(pct,{childList:true,subtree:true,characterData:true});
  // Read names and timestamps only, never alter readiness or invoke any additional compilation.
  const disposers=[];
  function traceAsync(proto,name,stage,describe) {
    if(!proto||typeof proto[name]!=='function')return;
    const original=proto[name];let calls=0;
    const wrapper=function(...args){
      const n=++calls,begin=performance.now(),details=describe(this,args);
      mark(stage+'-begin',{n,...details});
      let result;try{result=original.apply(this,args)}catch(e){mark(stage+'-error',{n,...details,message:String(e?.message||e)});throw e}
      Promise.resolve(result).then(()=>mark(stage+'-end',{n,...details,elapsed:Math.round((performance.now()-begin)*10)/10}),e=>mark(stage+'-error',{n,...details,elapsed:Math.round((performance.now()-begin)*10)/10,message:String(e?.message||e)}));
      return result;
    };
    proto[name]=wrapper;disposers.push(()=>{if(proto[name]===wrapper)proto[name]=original});
  }
  traceAsync(window.BABYLON?.Material?.prototype,'forceCompilationAsync','material-compile',(m,args)=>({material:m.name,mesh:args[0]?.name,instances:!!args[1]?.useInstances}));
  traceAsync(window.BABYLON?.Scene?.prototype,'whenReadyAsync','scene-ready',(s)=>({meshes:s.meshes?.length,materials:s.materials?.length,textures:s.textures?.length}));
  window.__finishResetReadinessAudit=()=>{
    observer.disconnect();for(const dispose of disposers)dispose();if(proto.getImageData===wrapped)proto.getImageData=original;
    restorePhase?.();
    if(!previous||previous.configurable!==false)Object.defineProperty(window,'__turboPrep',{configurable:true,enumerable:true,writable:true,value:phaseObject});
    const result={events:events.slice(),dropped,elapsed:Math.round((performance.now()-start)*10)/10};
    delete window.__finishResetReadinessAudit;return result;
  };
  mark('reset-start');
};
