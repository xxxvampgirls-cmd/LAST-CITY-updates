// Opt-in diagnostic only: wall-clock spans can overlap; never infer GPU time or sum overlapping spans.
export function intervalUnion(rows,lo,hi){
 const intervals=rows.filter(r=>Number.isFinite(r.start)&&Number.isFinite(r.end)&&r.end>=r.start).map(r=>[Math.max(lo,r.start),Math.min(hi,r.end)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
 let sum=0,a=null,b=null;for(const [x,y] of intervals){if(a===null){a=x;b=y;}else if(x>b){sum+=b-a;a=x;b=y;}else b=Math.max(b,y)}return sum+(a===null?0:b-a);
}
export function createStartupTrace({B,engine,scene,clock=()=>performance.now(),resourcePerf=globalThis.performance,maxRows=512,maxCriticalRows=128,maxAggregateIntervals=4096,onDone=()=>{}}={}){
 const start=clock(),rows=[],criticalRows=[],marks=[],cleanup=[],pending=new Set(),counter={},plugins=[],faults=[],aggregates=new Map();let dropped=0,droppedCritical=0,droppedMarks=0,closed=false;
 const count=k=>counter[k]=(counter[k]||0)+1;
 // Reserve the small authoritative stage stream independent of noisy per-mesh events.
 const critical=(category,name)=>['stage','world','hero','creature','sceneReady','textureDecode'].includes(category)||(category==='objectConstruction'&&name==='setup');
 function finishRow(row,t,status){
  pending.delete(row);row.end=t;row.status=status;
  let a=aggregates.get(row.category);if(!a)aggregates.set(row.category,a={count:0,incomplete:0,sumWallMs:0,intervals:[],coverageDropped:0});
  a.count++;if(status==='incomplete')a.incomplete++;a.sumWallMs+=Math.max(0,t-row.start);
  // Exact union under the explicit bound, reported as a lower bound if exceeded.
  if(a.intervals.length<maxAggregateIntervals)a.intervals.push({start:row.start,end:t});else a.coverageDropped++;
 }
 function begin(category,name){if(closed)return ()=>{};const row={category,name,start:clock(),end:null,status:'pending'};count(category+':'+name);pending.add(row);
  if(critical(category,name)){if(criticalRows.length<maxCriticalRows)criticalRows.push(row);else droppedCritical++;}
  else if(rows.length<maxRows)rows.push(row);else dropped++;
  let done=false;return(status='ok')=>{if(done||closed)return;done=true;finishRow(row,clock(),status)}}
 function call(category,name,fn){const end=begin(category,name);try{const v=fn();if(v&&typeof v.then==='function'){v.then(()=>end(),()=>end('rejected'));return v}end();return v}catch(e){end('threw');throw e}}
 function mark(name,fields={}){if(marks.length<maxRows)marks.push({name,t:clock(),...fields});else droppedMarks++}
 function observe(obs,cb){if(!obs?.add||!obs?.remove)return false;try{const token=obs.add(cb);cleanup.push(()=>obs.remove(token));return true}catch{faults.push('observable attach failed');return false}}
 function wrap(obj,key,category,label=key){if(typeof obj?.[key]!=='function')return false;const prior=obj[key],own=Object.getOwnPropertyDescriptor(obj,key);
 const replacement=function(...args){return call(category,label,()=>prior.apply(this,args))};
 try{obj[key]=replacement;if(obj[key]!==replacement)return false;cleanup.push(()=>{if(obj[key]===replacement){if(own)Object.defineProperty(obj,key,own);else delete obj[key]}});return true}catch{faults.push('wrapper unavailable '+key);return false}}
 const supported={loader:wrap(B?.SceneLoader,'LoadAssetContainerAsync','glbLoader','container promise'),materialCompile:wrap(B?.Material?.prototype,'forceCompilationAsync','shaderPrepare','forceCompilationAsync'),textures:[]};
 for(const key of ['createTexture','createRawTexture','updateRawTexture','createDynamicTexture','updateDynamicTexture','createCubeTexture'])if(wrap(engine,key,'textureApi',key))supported.textures.push(key);
 const shaderStack=[];supported.shaderBefore=observe(engine?.onBeforeShaderCompilationObservable,()=>shaderStack.push(begin('shaderCallback','compile callback')));
 supported.shaderAfter=observe(engine?.onAfterShaderCompilationObservable,()=>{const end=shaderStack.pop();if(end)end();else count('shaderCallback:unpairedAfter')});
 supported.imageDecode=wrap(globalThis.HTMLImageElement?.prototype,'decode','textureDecode','Image.decode');
 supported.imageBitmap=wrap(globalThis,'createImageBitmap','textureDecode','createImageBitmap');
 supported.plugin=observe(B?.SceneLoader?.OnPluginActivatedObservable,plugin=>{
  if(plugins.length>=128){dropped++;return}
  const p={name:String(plugin?.name||'unknown'),activated:clock(),parsed:null,firstMesh:null,lastMesh:null,firstTexture:null,lastTexture:null,meshCount:0,textureCount:0,materialCount:0,complete:null,error:null};plugins.push(p);
  observe(plugin?.onParsedObservable,()=>{p.parsed??=clock()});
  observe(plugin?.onMeshLoadedObservable,()=>{p.meshCount++;p.firstMesh??=clock();p.lastMesh=clock()});
  observe(plugin?.onTextureLoadedObservable,()=>{p.textureCount++;p.firstTexture??=clock();p.lastTexture=clock()});
  observe(plugin?.onMaterialLoadedObservable,()=>p.materialCount++);
  observe(plugin?.onCompleteObservable,()=>{p.complete??=clock()});
  observe(plugin?.onErrorObservable,()=>{p.error??=clock()});
 });
 function finish(status='complete'){if(closed)return null;const end=clock();for(const row of pending)finishRow(row,end,'incomplete');closed=true;
 for(const fn of cleanup.reverse())try{fn()}catch{faults.push('cleanup failed')}
 const resources=(resourcePerf?.getEntriesByType?.('resource')||[]).filter(r=>r.responseEnd>=start&&r.startTime<=end).map(r=>{let name='unknown';try{const u=new URL(r.name,globalThis.location?.href||'http://local/');name=u.protocol==='blob:'?'[blob]':u.pathname.slice(-180)}catch{}return {name,initiator:r.initiatorType,start:r.startTime,end:r.responseEnd,responseStart:r.responseStart,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,decodedBodySize:r.decodedBodySize}});
 const allRows=criticalRows.concat(rows).sort((a,b)=>a.start-b.start);
 const categories={};for(const [category,a] of aggregates){categories[category]={count:a.count,retainedRows:allRows.filter(r=>r.category===category).length,incomplete:a.incomplete,wallUnionMs:intervalUnion(a.intervals,start,end),sumWallMs:a.sumWallMs,coverageDropped:a.coverageDropped,coverageExact:a.coverageDropped===0};}
 const primary=criticalRows.filter(r=>r.category==='stage'),report={start,end,wallMs:end-start,status,rows:allRows,marks,counter,categories,plugins,supported,dropped,droppedCritical,droppedMarks,faults,resources:resources.slice(0,512),resourceCount:resources.length,resourceWallUnionMs:intervalUnion(resources,start,end),stageUnattributedMs:droppedCritical?null:end-start-intervalUnion(primary,start,end),sceneCounts:{meshes:scene?.meshes?.length,materials:scene?.materials?.length,textures:scene?.textures?.length},note:'API durations are wall time, not CPU/GPU; loader promise includes network/decode/object/texture awaits; plugin milestones are notifications, not exact isolated GLB decode duration; ResourceTiming may be truncated or cross-origin masked; categories overlap, do not sum. Category aggregates cover all completed/incomplete spans up to maxAggregateIntervals, separate from retained row limits; if coverageDropped>0 union is a lower bound.'};
 onDone(report);return report}
 return {begin,call,mark,finish};
}
