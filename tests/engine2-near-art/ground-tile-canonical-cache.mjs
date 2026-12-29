// Lab-only exact native 044 tile-cache gate. No texture or render-pass changes.
// A source/size/period/mean/hash mismatch returns null; caller uses original path.
export async function sha256Bytes(bytes){if(!globalThis.crypto?.subtle)throw Error('SHA256 unavailable');const d=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('')}
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export function canonicalKeyMatches(meta,{W,H,S,periods,meanLuma,atlasSHA256}){return W===2048&&H===2048&&S===3000&&same(periods,meta.periods)&&same(meanLuma,meta.meanLuma)&&atlasSHA256===meta.atlasSHA256}
export async function reconstructCanonicalTiles(meta,base64,opts){
 if(!canonicalKeyMatches(meta,opts))return {ok:false,reason:'cache key mismatch'};
 try{const rgb=Uint8Array.from(atob(base64),x=>x.charCodeAt(0));if(rgb.length!==meta.rgbBytes||await sha256Bytes(rgb)!==meta.rgbSHA256)return {ok:false,reason:'cache RGB integrity mismatch'};
  const tiles=[],hashes=[];let offset=0;
  for(let i=0;i<opts.periods.length;i++){const n=opts.periods[i],t=new Float32Array(n*n*3);for(let j=0;j<t.length;j++)t[j]=rgb[offset++]/(255*opts.meanLuma[i]);const hash=await sha256Bytes(t);if(hash!==meta.tileHashes[i])return {ok:false,reason:'cache tile hash mismatch '+i};tiles.push(t);hashes.push(hash)}
  if(offset!==rgb.length)return {ok:false,reason:'cache RGB length mismatch'};return {ok:true,tiles,hashes,rgbBytes:rgb.length};
 }catch(e){return {ok:false,reason:String(e.message||e)}}
}
export async function tryCanonicalAtlasTiles(atlas,opts,{enabled=false,signal,timeoutMs=4500}={}){
 const start=performance.now(),miss=reason=>({ok:false,reason,totalMs:performance.now()-start});
 if(!enabled)return miss('lab flag disabled');
 if(!globalThis.crypto?.subtle||typeof fetch!=='function'||signal?.aborted)return miss('cache unavailable');
 if(opts.W!==2048||opts.H!==2048||opts.S!==3000||!same(opts.periods,[29,39,35,35,35,35])||!same(opts.meanLuma,[.40882,.33733,.52188,.54992,.36856,.65224]))return miss('dimensions/period/mean key mismatch');
 let source;try{source=new URL(atlas.currentSrc||atlas.src);if(source.origin!==location.origin||!source.pathname.endsWith('/terrain-albedo-atlas.jpg')||(atlas.naturalWidth||atlas.width)!==1024||(atlas.naturalHeight||atlas.height)!==512)return miss('atlas source/size mismatch')}catch{return miss('atlas source invalid')}
 let timer,abort;const controller=new AbortController();try{
  // Hash the actual current source URL bytes, not an assumed filename or
  // stale asset metadata. The same exact source used in Image.decode.
  abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});timer=setTimeout(abort,timeoutMs);
  const fetchStart=performance.now(),r=await fetch(source.href,{cache:'force-cache',signal:controller.signal,credentials:'same-origin'});if(!r.ok)return miss('atlas fetch failed '+r.status);
  const atlasBytes=await r.arrayBuffer(),atlasSHA256=await sha256Bytes(atlasBytes),atlasFetchMs=performance.now()-fetchStart;
  if(atlasSHA256!=='3b488b556f5d14006a1f3f9e44be8cdee749fde8a63ccbd838df272e534a2c43')return miss('atlas SHA mismatch');
  // Artifact imported only after explicitly opted in AND exact source hash.
  const {TILE_CACHE_META,TILE_CACHE_RGB_BASE64}=await import('./terrain-atlas-canonical-044.mjs');
  const t=performance.now(),q=await reconstructCanonicalTiles(TILE_CACHE_META,TILE_CACHE_RGB_BASE64,{...opts,atlasSHA256});if(!q.ok)return miss(q.reason);
  return {...q,atlasSHA256,atlasFetchMs,decodeAndVerifyMs:performance.now()-t,totalMs:performance.now()-start};
 }catch(e){return miss(String(e.message||e))}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
