// Call during async map preparation before native setup. If unsupported/aborted,
// retain the original terrain, never fall back to blocking the active match.
export async function prepareNatureGround(canvas,atlas,{S,meanLuma,strength=.82,chroma=0,signal,workerURL=new URL('./nature-ground-worker.mjs',import.meta.url),timeoutMs=12000}){
 let worker,timer;const start=performance.now();if(typeof Worker!=='function'||signal?.aborted)return {applied:false,reason:'worker unavailable'};
 try{
 const {width:W,height:H}=canvas,ctx=canvas.getContext('2d'),periods=[43,57,51,51,51,51].map(q=>Math.max(12,Math.round(q*W/S)));
 if(!ctx||!Array.isArray(meanLuma)||meanLuma.length!==6||meanLuma.some(v=>!Number.isFinite(v)||v<=0))throw Error('ground input invalid');
 const tiles=periods.map((step,i)=>{const c=document.createElement('canvas');c.width=c.height=step;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(atlas,i%4*256+8,Math.floor(i/4)*256+8,240,240,0,0,step,step);
 const rgba=g.getImageData(0,0,step,step).data,t=new Float32Array(step*step*3);for(let j=0,k=0;j<rgba.length;j+=4)for(let c=0;c<3;c++)t[k++]=rgba[j+c]/(255*meanLuma[i]);return t});
 const data=ctx.getImageData(0,0,W,H).data;worker=new Worker(workerURL,{type:'module'});const preparedMs=performance.now()-start;
 const result=await new Promise((resolve,reject)=>{
  let done=false;const finish=(f,v)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);f(v)};const abort=()=>finish(reject,Error('ground aborted'));
  worker.onmessage=({data})=>data.ok?finish(resolve,data):finish(reject,Error(data.error||'ground worker failed'));worker.onerror=()=>finish(reject,Error('ground worker error'));
  timer=setTimeout(()=>finish(reject,Error('ground worker timeout')),timeoutMs);signal?.addEventListener('abort',abort,{once:true});
  if(signal?.aborted)return abort();worker.postMessage({rgba:data.buffer,W,H,S,periods,tiles,strength,chroma},[data.buffer,...tiles.map(t=>t.buffer)])
 });
 if(signal?.aborted)return {applied:false,reason:'ground aborted'};
 const applyStart=performance.now();ctx.putImageData(new ImageData(new Uint8ClampedArray(result.rgba),W,H),0,0);
 return {applied:true,preparedMs,workerMs:result.workerMs,applyMs:performance.now()-applyStart,totalMs:performance.now()-start};
 }catch(e){return {applied:false,reason:String(e.message||e)}}finally{clearTimeout(timer);worker?.terminate()}
}
