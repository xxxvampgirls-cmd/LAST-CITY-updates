// Diagnostic-only timestamps. All stages are exclusive; observed compile time
// is nested inside sceneRenderMs and never added to the draw total.
export function summarizeRenderDetail(phase){
  const p=phase?.renderDetail;if(!p)return null;
  const a=[phase.simEnd,p.engineBegin,p.setupEnd,p.resizeEnd,p.cameraEnd,p.distanceEnd,p.worldEnd,p.actorEnd,p.sceneEnd,p.engineEnd,phase.drawEnd];
  if(!a.every(Number.isFinite)||a.some((v,i)=>i&&v<a[i-1]))return null;
  const [b,c,d,e,f,g,h,i,j,k,l]=a;
  return {drawBeforeEngineMs:c-b,engineSetupMs:d-c,resizeMs:e-d,cameraMs:f-e,distanceHorizonMs:g-f,
    worldPrepMs:h-g,actorPrepMs:i-h,sceneRenderMs:j-i,engineTailMs:k-j,drawAfterEngineMs:l-k,
    resized:!!p.resized,shaderCompiles:p.shaderCompiles??null,shaderCompileMs:p.shaderCompileMs??null};
}
export function observeShaderCompile(engine,clock=()=>performance.now()){
  const before=engine?.onBeforeShaderCompilationObservable,after=engine?.onAfterShaderCompilationObservable;
  const unavailable=()=>({shaderCompiles:null,shaderCompileMs:null});
  if(!before?.add||!after?.add||!before?.remove||!after?.remove)return unavailable;
  let first=null,count=0,total=0,invalid=false,b,a;
  try{
    b=before.add(()=>{if(first!==null){invalid=true;return;}first=clock()});
    a=after.add(()=>{if(first===null){invalid=true;return;}const elapsed=clock()-first;if(elapsed<0||!Number.isFinite(elapsed))invalid=true;else{total+=elapsed;count++;}first=null;});
  }catch{if(b)try{before.remove(b)}catch{};return unavailable;}
  return ()=>{
    try{before.remove(b);}catch{invalid=true;}
    try{after.remove(a);}catch{invalid=true;}
    return invalid||first!==null?unavailable():{shaderCompiles:count,shaderCompileMs:total};
  };
}

// The index already supplies its own startup timing object as prepare's fifth
// argument. These are exclusive CPU wall intervals, never GPU execution or
// added to their parent index renderer-prepare duration.
export function createStartupStageTrace(timing,clock=()=>performance.now()){
  if(!Array.isArray(timing?.engineStages))return ()=>{};
  timing.engineStageScope='Exclusive CPU wall stage boundaries within renderer-prepare; concurrent resource work is not additive; not GPU time';
  let last=clock(),invalid=!Number.isFinite(last);
  if(invalid)timing.engineStageInvalid=true;
  return name=>{
    if(invalid)return;
    const at=clock();
    if(!Number.isFinite(at)||at<last){invalid=true;timing.engineStageInvalid=true;return;}
    timing.engineStages.push({name,ms:at-last});last=at;
  };
}
