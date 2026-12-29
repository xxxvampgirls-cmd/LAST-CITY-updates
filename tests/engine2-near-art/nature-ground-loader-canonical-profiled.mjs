import {tryCanonicalAtlasTiles} from './ground-tile-canonical-cache.mjs';
// Call during async map preparation before native setup. If unsupported/aborted,
// retain the original terrain, never fall back to blocking the active match.
async function digestBytes(bytes){
 if(!globalThis.crypto?.subtle)return null;
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function prepareNatureGround(canvas,atlas,{S,meanLuma,strength=.82,chroma=0,signal,workerURL=new URL('./nature-ground-worker.mjs',import.meta.url),timeoutMs=12000}){
 let worker,timer;const start=performance.now();if(typeof Worker!=='function'||signal?.aborted)return {applied:false,reason:'worker unavailable'};
 try{
 const {width:W,height:H}=canvas,ctx=canvas.getContext('2d'),periods=[43,57,51,51,51,51].map(q=>Math.max(12,Math.round(q*W/S)));
 if(!ctx||!Array.isArray(meanLuma)||meanLuma.length!==6||meanLuma.some(v=>!Number.isFinite(v)||v<=0))throw Error('ground input invalid');
 const nativeProfile=canvas.__lcTerrainPaintProfile||null,profile={context:ctx.getContextAttributes?.()||null,W,H,S,periods,strength,chroma,terrainPaint:nativeProfile,paintToLoaderMs:nativeProfile?start-nativeProfile.end:null};
 const tileStart=performance.now(),cacheEnabled=typeof location!=='undefined'&&new URLSearchParams(location.search).get('groundTileCache')==='1';
 const cache=await tryCanonicalAtlasTiles(atlas,{W,H,S,periods,meanLuma},{enabled:cacheEnabled,signal});
 const {tiles:cachedTiles,...cacheReport}=cache;profile.canonicalTileCache=cacheReport;
 const tiles=cache.ok?cachedTiles:periods.map((step,i)=>{const c=document.createElement('canvas');c.width=c.height=step;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(atlas,i%4*256+8,Math.floor(i/4)*256+8,240,240,0,0,step,step);
 const rgba=g.getImageData(0,0,step,step).data,t=new Float32Array(step*step*3);for(let j=0,k=0;j<rgba.length;j+=4)for(let c=0;c<3;c++)t[k++]=rgba[j+c]/(255*meanLuma[i]);return t});
 profile.atlasTilesMs=performance.now()-tileStart;
 const readStart=performance.now(),data=ctx.getImageData(0,0,W,H).data;profile.canvasReadbackMs=performance.now()-readStart;
 const workerStart=performance.now();worker=new Worker(workerURL,{type:'module'});profile.workerCreateMs=performance.now()-workerStart;
 const preparedMs=performance.now()-start;
 const captureHashes=typeof location!=='undefined'&&new URLSearchParams(location.search).get('groundBakeHash')==='1';
 if(captureHashes){const t=performance.now();profile.inputRGBA=await digestBytes(data);profile.tileRGBA=await Promise.all(tiles.map(digestBytes));profile.inputHashMs=performance.now()-t;}
 
 const result=await new Promise((resolve,reject)=>{
  let done=false;const finish=(f,v)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);f(v)};const abort=()=>finish(reject,Error('ground aborted'));
  worker.onmessage=({data})=>data.ok?finish(resolve,data):finish(reject,Error(data.error||'ground worker failed'));worker.onerror=()=>finish(reject,Error('ground worker error'));
  timer=setTimeout(()=>finish(reject,Error('ground worker timeout')),timeoutMs);signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)return abort();worker.postMessage({rgba:data.buffer,W,H,S,periods,tiles,strength,chroma},[data.buffer,...tiles.map(t=>t.buffer)])
 });
 if(signal?.aborted)return {applied:false,reason:'ground aborted'};
 const applyStart=performance.now();ctx.putImageData(new ImageData(new Uint8ClampedArray(result.rgba),W,H),0,0);const applyMs=performance.now()-applyStart;
 if(captureHashes){const t=performance.now();profile.outputRGBA=await digestBytes(result.rgba);profile.outputHashMs=performance.now()-t;}
 return {applied:true,preparedMs,workerMs:result.workerMs,applyMs,totalMs:performance.now()-start,profile};
 }catch(e){return {applied:false,reason:String(e.message||e)}}finally{clearTimeout(timer);worker?.terminate()}
}
