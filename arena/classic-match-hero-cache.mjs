// Optional, content-verified cache of existing mobile battle-hero GLBs only.
import {MATCH_HERO_ASSETS,MATCH_HERO_REVISION} from './classic-match-hero-manifest.mjs?v=1';
export const MAX_CACHE_BYTES=32*1024*1024;
const PREFIX='lc-classic-match-hero-v1-';
const safe=fn=>{try{return fn()}catch{return undefined}};
async function bounded(task,ms=750){
 let timer;
 try{return await Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Asset cache timeout')),ms)})])}
 finally{clearTimeout(timer)}
}
export function createVerifiedHeroLoader({manifest,revision,base,storage=safe(()=>globalThis.caches),crypto=safe(()=>globalThis.crypto),request=globalThis.fetch?.bind(globalThis)}){
 const total=Object.values(manifest).reduce((sum,[n])=>sum+n,0),name=PREFIX+revision;
 let opening;
 const valid=async(bytes,[size,hash])=>{
  if(bytes.byteLength!==size)return false;
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')===hash;
 };
 async function open(){
  if(!opening)opening=(async()=>{
   const cache=await bounded(storage.open(name));
   // Only retire our own previous content revisions, never other site storage.
   try{const keys=await bounded(storage.keys());await bounded(Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==name).map(k=>storage.delete(k))))}catch{}
   return cache;
  })().catch(()=>null);
  return opening;
 }
 return async function loadVerified(path,load){
  const relative=path.split('?')[0],expected=manifest[relative];
  if(!Object.hasOwn(manifest,relative)||!expected||!Number.isFinite(total)||total>MAX_CACHE_BYTES||!storage||!crypto?.subtle||!request)return load(path);
  const cache=await open();if(!cache)return load(path);
  const asset=new URL(path,base),key=new URL(relative,base);key.searchParams.set('lc-sha256',expected[1]);
  let bytes=null,cold=false;
  try{
   const stored=await bounded(cache.match(key.href));
   // A verified cached response can wait behind Babylon GLB decode work (measured ~3s).
   // Keep quick cache-opening/lookup deadlines, but allow a bounded body read before network fallback.
   if(stored){const candidate=await bounded(stored.arrayBuffer(),4000);if(await valid(candidate,expected))bytes=candidate;else await bounded(cache.delete(key.href))}
  }catch{return load(path)}
  if(!bytes){
   const r=await request(asset.href);
   if(!r.ok)throw Error('Hero asset '+r.status+' '+relative);
   bytes=await r.arrayBuffer();
   // Deployment races and changed source files preserve the original direct loader, never stale bytes.
   try{if(!await valid(bytes,expected))return load(path)}catch{return load(path)}
   cold=true;
  }
  let blobURL;try{blobURL=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))}catch{return load(path)}let result;
  try{result=await load(blobURL,true)}finally{URL.revokeObjectURL(blobURL)}
  if(cold)try{await bounded(cache.put(key.href,new Response(bytes,{headers:{'Content-Type':'model/gltf-binary'}})))}catch{}
  return result;
 };
}
export const loadCachedMatchHero=createVerifiedHeroLoader({manifest:MATCH_HERO_ASSETS,revision:MATCH_HERO_REVISION,base:import.meta.url});
