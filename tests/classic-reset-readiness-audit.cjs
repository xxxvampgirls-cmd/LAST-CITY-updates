// Installed only by the native browser regression immediately before reset.
// Does not change reset, timeouts, asset state, or rendering.
module.exports = function installResetReadinessAudit() {
  const start=performance.now(),events=[],limit=100;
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
  window.__finishResetReadinessAudit=()=>{
    observer.disconnect();if(proto.getImageData===wrapped)proto.getImageData=original;
    restorePhase?.();
    if(!previous||previous.configurable!==false)Object.defineProperty(window,'__turboPrep',{configurable:true,enumerable:true,writable:true,value:phaseObject});
    const result={events:events.slice(),dropped,elapsed:Math.round((performance.now()-start)*10)/10};
    delete window.__finishResetReadinessAudit;return result;
  };
  mark('reset-start');
};
