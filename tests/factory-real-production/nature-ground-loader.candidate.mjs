// One-use sampled atlas. The exact original six default-context Canvas crops and Float32 conversion run here.
const issuedTiles=new WeakSet();
const validLuma=m=>Array.isArray(m)&&m.length===6&&m.every(v=>Number.isFinite(v)&&v>0);
export function sampleNatureGroundTiles(atlas,{W,S,meanLuma,trace=false,audit=false}={}){
 const start=performance.now(),detail=trace?{tiles:[]}:null,rgbaTiles=audit?[]:null;
 if(!Number.isFinite(W)||W<=0||!Number.isFinite(S)||S<=0||!validLuma(meanLuma))throw Error('ground input invalid');
 const periods=[43,57,51,51,51,51].map(q=>Math.max(12,Math.round(q*W/S)));
 const tiles=periods.map((step,i)=>{const c=document.createElement('canvas');c.width=c.height=step;const g=c.getContext('2d');g.imageSmoothingQuality='high';const t0=detail?performance.now():0;g.drawImage(atlas,i%4*256+8,Math.floor(i/4)*256+8,240,240,0,0,step,step);const t1=detail?performance.now():0;
 const rgba=g.getImageData(0,0,step,step).data,t2=detail?performance.now():0,t=new Float32Array(step*step*3);for(let j=0,k=0;j<rgba.length;j+=4)for(let c=0;c<3;c++)t[k++]=rgba[j+c]/(255*meanLuma[i]);if(audit)rgbaTiles.push(rgba);if(detail)detail.tiles.push({size:step,drawMs:t1-t0,readMs:t2-t1,convertMs:performance.now()-t2});return t});
 const sample={atlas,src:atlas.src,naturalWidth:atlas.naturalWidth,naturalHeight:atlas.naturalHeight,W,S,meanLuma:meanLuma.slice(),periods,tiles,detail,rgbaTiles,sampleMs:performance.now()-start,used:false};issuedTiles.add(sample);return sample;
}
function matchesTiles(sample,atlas,W,S,meanLuma,audit){
 return sample&&issuedTiles.has(sample)&&!sample.used&&sample.atlas===atlas&&sample.src===atlas.src&&sample.naturalWidth===atlas.naturalWidth&&sample.naturalHeight===atlas.naturalHeight&&sample.W===W&&sample.S===S&&sample.meanLuma.every((v,i)=>Object.is(v,meanLuma[i]))&&sample.tiles.length===6&&sample.tiles.every((t,i)=>t instanceof Float32Array&&t.length===sample.periods[i]**2*3)&&(!audit||sample.rgbaTiles?.length===6);
}
async function hashBytes(bytes){
 if(!globalThis.crypto?.subtle)throw Error('digest unavailable');
 return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}

// The optional witness runs AFTER readiness when explicitly requested by QA.
// It never reads/repaints the live terrain canvas. Only the six tiny atlas crops
// are re-read, and an isolated worker receives the saved exact source pixels.
function lateWitness({atlas,W,H,S,meanLuma,strength,chroma,workerURL,timeoutMs,source,fingerprints,earlyUsed}){
 let pendingSource=source;
 return async function verifyLate(){
  if(!pendingSource)return {ok:false,reason:'witness already consumed'};
  const rgba=pendingSource;pendingSource=null;const start=performance.now();let worker,timer;
  try{
   if(!earlyUsed||!fingerprints?.sourceRGBA||!fingerprints?.finalRGBA||fingerprints.error)return {ok:false,reason:'early audited sample unavailable'};
   const sample=sampleNatureGroundTiles(atlas,{W,S,meanLuma,trace:true,audit:true}),sampleMs=performance.now()-start;
   const rgbaTiles=await Promise.all(sample.rgbaTiles.map(hashBytes)),floatTiles=await Promise.all(sample.tiles.map(hashBytes)),sourceRGBA=await hashBytes(rgba);
   const equal=(a,b)=>a?.length===b?.length&&a.every((v,i)=>v===b[i]),tileRGBAEqual=equal(rgbaTiles,fingerprints.rgbaTiles),tileFloatEqual=equal(floatTiles,fingerprints.floatTiles),sourceEqual=sourceRGBA===fingerprints.sourceRGBA;
   if(!tileRGBAEqual||!tileFloatEqual||!sourceEqual)return {ok:false,reason:'byte mismatch',tileRGBAEqual,tileFloatEqual,sourceEqual,rgbaTiles,floatTiles,sourceRGBA,periods:sample.periods,canvas:[W,H],atlas:[atlas.naturalWidth,atlas.naturalHeight],lateReadMs:sample.detail.tiles};
   const workerStart=performance.now();worker=new Worker(workerURL,{type:'module'});
   const result=await new Promise((resolve,reject)=>{let done=false;const finish=(f,v)=>{if(done)return;done=true;clearTimeout(timer);f(v)};worker.onmessage=({data})=>data.ok?finish(resolve,data):finish(reject,Error(data.error||'ground audit worker failed'));worker.onerror=()=>finish(reject,Error('ground audit worker error'));timer=setTimeout(()=>finish(reject,Error('ground audit worker timeout')),timeoutMs);worker.postMessage({rgba:rgba.buffer,W,H,S,periods:sample.periods,tiles:sample.tiles,strength,chroma},[rgba.buffer,...sample.tiles.map(t=>t.buffer)]);});
   const workerWallMs=performance.now()-workerStart,finalRGBA=await hashBytes(result.rgba),finalEqual=finalRGBA===fingerprints.finalRGBA;
   return {ok:finalEqual,tileRGBAEqual,tileFloatEqual,sourceEqual,finalEqual,rgbaTiles,floatTiles,sourceRGBA,finalRGBA,canvas:[W,H],atlas:[atlas.naturalWidth,atlas.naturalHeight],periods:sample.periods,sampleMs,lateReadMs:sample.detail.tiles,workerMs:result.workerMs,workerWallMs,totalMs:performance.now()-start,note:'Explicit post-readiness verification, private copied input only; not startup timing or gameplay work'};
  }catch(e){return {ok:false,reason:String(e.message||e)}}finally{clearTimeout(timer);worker?.terminate()}
 };
}

// Call during async map preparation before native setup. If unsupported/aborted,
// retain the original terrain, never fall back to blocking the active match.
export async function prepareNatureGround(canvas,atlas,{S,meanLuma,strength=.82,chroma=0,signal,workerURL=new URL('./nature-ground-worker.mjs',import.meta.url),timeoutMs=12000,trace=false,earlyTiles=null,audit=false}){
 let worker,timer;const start=performance.now();if(typeof Worker!=='function'||signal?.aborted)return {applied:false,reason:'worker unavailable'};
 try{
 const detail=trace===true?{tiles:[]}:null;
 const {width:W,height:H}=canvas,ctx=canvas.getContext('2d');
 if(!ctx||!validLuma(meanLuma))throw Error('ground input invalid');
 const earlyUsed=matchesTiles(earlyTiles,atlas,W,S,meanLuma,audit);
 const sample=earlyUsed?earlyTiles:sampleNatureGroundTiles(atlas,{W,S,meanLuma,trace,audit});
 sample.used=true;const {periods,tiles}=sample;
 if(detail){detail.tiles=sample.detail?.tiles||[];detail.earlyTilesUsed=!!earlyUsed;detail.tileSamplingMs=sample.sampleMs;}
 const fullStart=detail?performance.now():0;const data=ctx.getImageData(0,0,W,H).data;const fullEnd=detail?performance.now():0;if(detail){detail.fullReadMs=fullEnd-fullStart;detail.canvas=[W,H];}
 let fingerprints=null,auditSource=null;
 if(audit){const h=performance.now();try{if(earlyUsed)auditSource=data.slice();fingerprints={rgbaTiles:await Promise.all(sample.rgbaTiles.map(hashBytes)),floatTiles:await Promise.all(tiles.map(hashBytes)),sourceRGBA:await hashBytes(data)};}catch(e){fingerprints={error:String(e.message||e)}}if(detail)detail.hashInputMs=performance.now()-h;}
 if(signal?.aborted)return {applied:false,reason:'ground aborted'};
 const workerStart=detail?performance.now():0;worker=new Worker(workerURL,{type:'module'});const preparedMs=performance.now()-start;if(detail)detail.workerCreateMs=preparedMs+start-workerStart;
 const result=await new Promise((resolve,reject)=>{
  let done=false;const finish=(f,v)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);f(v)};const abort=()=>finish(reject,Error('ground aborted'));
  worker.onmessage=({data})=>data.ok?finish(resolve,data):finish(reject,Error(data.error||'ground worker failed'));worker.onerror=()=>finish(reject,Error('ground worker error'));
  timer=setTimeout(()=>finish(reject,Error('ground worker timeout')),timeoutMs);signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)return abort();const postStart=detail?performance.now():0;worker.postMessage({rgba:data.buffer,W,H,S,periods,tiles,strength,chroma},[data.buffer,...tiles.map(t=>t.buffer)]);if(detail){detail.postMs=performance.now()-postStart;detail.postEnd=postStart+detail.postMs;}
 });
 if(signal?.aborted)return {applied:false,reason:'ground aborted'};
 const resultAt=performance.now();if(detail){detail.workerWaitMs=Math.max(0,resultAt-detail.postEnd);delete detail.postEnd;}
 if(audit){const h=performance.now();try{fingerprints.finalRGBA=await hashBytes(result.rgba);}catch(e){fingerprints.error=String(e.message||e)}if(detail)detail.hashOutputMs=performance.now()-h;}
 if(signal?.aborted)return {applied:false,reason:'ground aborted'};
 const applyStart=performance.now();ctx.putImageData(new ImageData(new Uint8ClampedArray(result.rgba),W,H),0,0);
 const metrics={applied:true,preparedMs,workerMs:result.workerMs,applyMs:performance.now()-applyStart,totalMs:performance.now()-start};if(detail)metrics.detail=detail;if(audit){metrics.fingerprints=fingerprints;if(auditSource&&!fingerprints.error)Object.defineProperty(metrics,'verifyLate',{enumerable:false,value:lateWitness({atlas,W,H,S,meanLuma:meanLuma.slice(),strength,chroma,workerURL,timeoutMs,source:auditSource,fingerprints,earlyUsed})});}return metrics;
 }catch(e){return {applied:false,reason:String(e.message||e)}}finally{clearTimeout(timer);worker?.terminate()}
}
