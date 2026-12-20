// Byte ranges of the existing LAST_CITY_anatomy_v2.zip, not copies of its art.
// Frozen offsets/CRC identify the checked-in archive; CDN or revision mismatches
// use the ordinary ZIP loader. Entries are DEFLATE-compressed, without encryption.
export const CLASSIC_JUNGLE_TYPES=Object.freeze(['juk','lord','lord2','cherepaha']);
const archiveSize=21775022,start=4787030,end=21774750;
export const JUNGLE_PACK_RANGE=Object.freeze({
 start,end,header:'bytes='+start+'-'+end,
 types:Object.freeze(['juk','lord2','cherepaha'])
});
const members=Object.freeze({
 lord2:[4787030,5670172,7664292,0x06b49443],
 juk:[10457246,5558265,6486032,0x0413bfc0],
 cherepaha:[16015561,5759190,7438080,0xc996c0e1]
});
export async function fetchJungleRange(fetcher){
 try{
  const r=await fetcher({Range:JUNGLE_PACK_RANGE.header});
  // Some local servers and browser caches respond with the entire object.
  // Reuse it instead of making another full download.
  if(r.status===200)return {kind:'full',bytes:await r.arrayBuffer()};
  if(r.status!==206||r.headers.get('content-range')!=='bytes '+start+'-'+end+'/'+archiveSize)return null;
  const bytes=await r.arrayBuffer();
  return bytes.byteLength===end-start+1?{kind:'range',bytes}:null;
 }catch{return null}
}
export async function unpackJungleMember(bytes,type){
 if(!Object.hasOwn(members,type))throw Error('Unknown jungle range member: '+type);
 const [offset,length,size,crc]=members[type],relative=offset-start;
 const sub=ArrayBuffer.isView(bytes)?bytes.subarray(relative,relative+length):new Uint8Array(bytes,relative,length);
 if(sub.byteLength!==length)throw Error('Incomplete jungle member '+type);
 // Gzip wraps the same DEFLATE bytes. The browser validates the original
 // member's CRC and uncompressed size; no texture, geometry or animation is changed.
 const header=new Uint8Array([31,139,8,0,0,0,0,0,0,255]),endBytes=new DataView(new ArrayBuffer(8));
 endBytes.setUint32(0,crc,true);endBytes.setUint32(4,size,true);
 const raw=await new Response(new Blob([header,sub,endBytes.buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(raw.byteLength!==size||new DataView(raw).getUint32(0,true)!==0x46546c67)throw Error('Invalid jungle GLB '+type);
 return raw;
}
export function jungleArchiveFallback(loaded,nativeLord){
 return CLASSIC_JUNGLE_TYPES.filter(type=>!loaded.has(type)&&!(type==='lord'&&nativeLord));
}

// The old optional pack must not keep a playable 3D match behind the loader.
export const LEGACY_JUNGLE_BUDGET_MS=24000;
export async function withJungleArchiveBudget(controller,work,limit=LEGACY_JUNGLE_BUDGET_MS){
 const {signal}=controller;
 if(signal.aborted)return;
 let done;
 const interrupted=new Promise(resolve=>{done=()=>resolve(undefined);signal.addEventListener('abort',done,{once:true});});
 const timer=setTimeout(()=>controller.abort(new DOMException('Legacy jungle archive deadline','TimeoutError')),limit);
 try{return await Promise.race([Promise.resolve().then(()=>signal.aborted?undefined:work(signal)),interrupted]);}
 finally{clearTimeout(timer);signal.removeEventListener('abort',done);}
}
