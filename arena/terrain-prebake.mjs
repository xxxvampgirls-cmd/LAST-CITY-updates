// Static pre-bake for the existing Sakura base terrain; never owns gameplay or later overlays.
// Opt-in only. No artifact is accepted without exact source/input/profile/decoded-pixel identity.
const controls=new Set(['terrainPrebake','terrainPrebakeCapture','terrainLocalCache','groundTilesEarly','groundTilesAudit']);
const MAX_BYTES=24*1024*1024,MAX_TEXT=5*1024*1024;
const SOURCE_PATHS=Object.freeze([
 'index.html','classic-world.mjs?v=lab046101','classic-layout.js?v=sakura-world1','classic-river.js?v=sakura-bridges1','classic-battleground.mjs?v=1','classic-terrain.mjs?v=sakura-river-depth1-nature3','classic-premium-terrain.mjs?v=1',
 'classic-energy-quarry.mjs?v=1','classic-scarab-ruins.mjs?v=1','classic-cyberwolf-foundry.mjs?v=1','classic-plasma-reactor.mjs?v=1','classic-living-camps.mjs?v=sakura-world1','nature-contact.mjs?v=nature2-3','nature-edge-band.mjs?v=1','nature-landscape-composition.mjs?v=1','world-composition-system.mjs?v=1','precinct-composition.mjs?v=1','river-surface-art.mjs?v=1',
 'integrated-nature.mjs?v=1','grove-garden-v2.mjs?v=1','village-precinct.mjs','village-precinct-premium.mjs?v=1','western-precinct-garden.mjs','shore-motif-variation.mjs?v=1','smart-river-shader-v1.1.mjs?v=1','riverbank-natural-v1.1.mjs?v=1','focal-bridge-art.mjs?v=1','nature-pack.mjs?v=nature2-1','classic-nature-hybrid-pack.bin.gz?v=nature2-5',
 'terrain-albedo-atlas.jpg?v=nature2-1','nature-ground-loader.mjs?v=nature2-1','nature-ground-worker.mjs','nature-ground-kernel.mjs','terrain-prebake.mjs?v=1'
]);
export const sourcePaths=()=>SOURCE_PATHS.slice();
const fail=reason=>({ok:false,reason});
const bytes=val=>val instanceof ArrayBuffer?new Uint8Array(val):ArrayBuffer.isView(val)?new Uint8Array(val.buffer,val.byteOffset,val.byteLength):new TextEncoder().encode(val);
export async function digest(val){if(!globalThis.crypto?.subtle)throw Error('digest unavailable');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(val))),b=>b.toString(16).padStart(2,'0')).join('')}
export function canonical(value){
 const stack=new Set();let nodes=0;
 function visit(x){
  if(++nodes>250000)throw Error('identity too large');
  if(x===undefined)return ['u'];if(x===null)return ['null'];if(typeof x==='boolean')return ['b',x];if(typeof x==='string')return ['s',x];if(typeof x==='number'){if(!Number.isFinite(x))throw Error('non-finite identity');return ['n',Object.is(x,-0)?'-0':String(x)]}
  if(typeof x!=='object'||stack.has(x))throw Error('unsafe input identity');
  stack.add(x);let r;
  if(Array.isArray(x))r=['a',x.map(visit)];
  else if(ArrayBuffer.isView(x)&&!(x instanceof DataView))r=['t',x.constructor.name,Array.from(x,visit)];
  else if(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)r=['o',Object.keys(x).sort().map(k=>[k,visit(x[k])])];
  else throw Error('non-plain input identity');
  stack.delete(x);return r;
 }
 const text=JSON.stringify(visit(value));if(text.length>MAX_TEXT)throw Error('identity exceeds bound');return text;
}
const pointKeys=['x','y','r','zone','kind','team','type','name','species','owner','rank','lane','angle','home','gate','phase','id'];
function actor(a){const r={};for(const k of pointKeys)if(Object.hasOwn(a,k)&&a[k]!==undefined){const v=a[k];r[k]=k==='home'||k==='gate'?v?{x:v.x,y:v.y}:null:v;}return r}
export async function buildInputIdentity({w,v,layout,originalLayout,hierarchyLayout,decor,patches,integrated,params,res,meanLuma,chroma,strength=.82,mobile,fast,quality,profile,sourceRows}){
 if(w.index!==0||w.size!==3000||res!==2048||!mobile||quality!=='Ultra'||!v.battleground||!Array.isArray(layout)||!Array.isArray(originalLayout)||!Array.isArray(hierarchyLayout)||!Array.isArray(decor)||!Array.isArray(sourceRows)||sourceRows.length!==SOURCE_PATHS.length||!sourceRows.every((r,i)=>r.path===SOURCE_PATHS[i]&&/^[0-9a-f]{64}$/.test(r.sha256)&&Number.isSafeInteger(r.bytes)&&r.bytes>0)||!profile?.ua||!profile?.platform||!profile?.renderer||!profile?.vendor||profile.webGPU||!/^[0-9a-f]{64}$/.test(profile.canvasSHA))throw Error('unsupported terrain profile');
 const flags=[...params].filter(([k])=>!controls.has(k)); // preserve duplicate values and their order, fail closed even on harmless flag drift
 const world={index:w.index,size:w.size};for(const key of ['rocks','bush','bases','camps','bosses','towers','lamps','nightLairs'])world[key]=(w[key]||[]).map(actor);
 world.paths=w.paths.map(l=>l.map(actor));world.cross=w.cross.map(l=>l.map(actor));world.bridgeState=w.river?.bridgeState?.bridges?.map(a=>({id:a.id,phase:a.phase,passable:!!w.river.bridgeState.isPassable(a)}))??null;
 if(world.bridgeState?.some(b=>!b.passable))throw Error('noncanonical bridge state');
 const terrain={S:v.S,n:v.n,step:v.step,samplesSHA:await digest(v.samples),bridges:v.bridges.map(a=>({x:a.x,y:a.y,c:a.c,s:a.s,dir:a.dir})),stream:Array.from({length:181},(_,i)=>v.stream(w.size*i/180))};
 const inputs={world,terrain,layoutSHA:await digest(canonical(layout)),originalLayoutSHA:await digest(canonical(originalLayout)),hierarchyLayoutSHA:await digest(canonical(hierarchyLayout)),decorSHA:await digest(canonical(decor)),patchesSHA:await digest(canonical(patches)),integratedSHA:await digest(canonical(integrated?{focus:integrated.focus,groups:integrated.groups,version:integrated.version}:null)),
  flags,res,meanLuma,chroma,strength,profile:{...profile,mobile:!!mobile,fast:!!fast,quality},sources:sourceRows};
 const identityCanonical=canonical(inputs);return {sha256:await digest(identityCanonical),identityCanonical,inputs:JSON.parse(JSON.stringify(inputs))};
}
export async function browserProfile(engine){
 const info=engine?.getGlInfo?.()||{};
 // Small deterministic renderer signature, never a replacement for actual device acceptance.
 const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d',{alpha:false});g.fillStyle='#719555';g.fillRect(0,0,32,32);g.save();g.translate(14.2,17.3);g.rotate(.67);g.scale(10.3,5.7);const gradient=g.createRadialGradient(0,0,0,0,0,1);gradient.addColorStop(0,'#c8ab8c92');gradient.addColorStop(1,'#c8ab8c00');g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();g.fillStyle='rgba(42,79,52,.42)';g.beginPath();g.ellipse(15.7,11.1,9.2,4.3,.78,0,Math.PI*2);g.fill();const canvasSHA=await digest(g.getImageData(0,0,32,32).data);
 return {canvasSHA,ua:navigator.userAgent,platform:navigator.platform,language:navigator.language,cores:navigator.hardwareConcurrency??null,memory:navigator.deviceMemory??null,dpr:devicePixelRatio,depth:screen.colorDepth,renderer:info.renderer??null,vendor:info.vendor??null,version:info.version??null,webGPU:!!engine?.isWebGPU,webGL:engine?.webGLVersion??null};
}
export async function sourceIdentity({base=import.meta.url,fetcher=fetch}={}){
 const out=[];let total=0;
 // Fixed local source closure, never fetch sound/media or a manifest-supplied URL.
 for(let offset=0;offset<SOURCE_PATHS.length;offset+=6){
  const rows=await Promise.all(SOURCE_PATHS.slice(offset,offset+6).map(async path=>{
   const url=new URL(path==='index.html'?'./':'./'+path,base),r=await fetcher(url,{cache:'force-cache'});if(!r.ok||r.redirected||new URL(r.url||url).origin!==url.origin)throw Error('source unavailable '+path);
   const b=await r.arrayBuffer();if(b.byteLength<1||b.byteLength>2*1024*1024)throw Error('source size '+path);return {path,bytes:b.byteLength,sha256:await digest(b)};
  }));for(const row of rows){total+=row.bytes;if(total>MAX_BYTES)throw Error('source closure too large');out.push(row)}
 }return out;
}
const metaKeys=['compositionStats','precinctStats','meadowPatches','shorePoints'];
export function paintMetadata(natureArt,integrated){
 const values={};for(const k of metaKeys)if(Object.hasOwn(natureArt,k))values[k]=natureArt[k];return {values,foundation:{present:!!integrated&&Object.hasOwn(integrated,'foundationCount'),value:integrated?.foundationCount??null}};
}
export function restorePaintMetadata(meta,natureArt,integrated){
 if(!meta||!meta.values||Object.keys(meta.values).some(k=>!metaKeys.includes(k))||!meta.foundation||typeof meta.foundation.present!=='boolean'||meta.foundation.present&&(!integrated||!Number.isInteger(meta.foundation.value)||meta.foundation.value<0))throw Error('invalid paint metadata');
 for(const k of metaKeys){if(Object.hasOwn(meta.values,k))natureArt[k]=k==='compositionStats'&&meta.values[k]&&typeof meta.values[k]==='object'?{...meta.values[k],captureMs:meta.values[k].ms??null,ms:null,staticPrebake:true}:meta.values[k];else delete natureArt[k];}
 if(integrated){if(meta.foundation.present)integrated.foundationCount=meta.foundation.value;else delete integrated.foundationCount;}
}
export async function createCapture(identity,rgba,W,H,paint){
 const copy=bytes(rgba);if(W!==2048||H!==2048||copy.length!==W*H*4)throw Error('capture dimensions');
 for(let i=3;i<copy.length;i+=4)if(copy[i]!==255)throw Error('nonopaque terrain');
 const paintSafe=JSON.parse(JSON.stringify(paint));const meta={version:1,origin:'canonical-native-worker',paintSHA:await digest(canonical(paintSafe)),identitySHA:identity.sha256,identityCanonical:identity.identityCanonical,identityInputs:identity.inputs,W,H,rgbaSHA:await digest(copy),paint:paintSafe};
 let pending=copy;return {meta:()=>meta,chunk(offset,size=196608){if(!pending||!Number.isSafeInteger(offset)||offset<0||offset>=pending.length||!Number.isSafeInteger(size)||size<1||size>262144)throw Error('capture range');const a=pending.subarray(offset,offset+size);let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)},release:()=>{pending=null}};
}
export async function decodeGroundPNG(blob,W,H){
 const image=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});try{if(image.width!==W||image.height!==H)throw Error('PNG dimensions');
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d',{alpha:false});ctx.drawImage(image,0,0);return {canvas,rgba:ctx.getImageData(0,0,W,H).data};
 }finally{image.close?.()}
}
export async function loadPrebake({identity,base=import.meta.url,fetcher=fetch,decoder=decodeGroundPNG}){
 try{
  const url=new URL('./terrain-prebake/sakura-ultra2048.json',base),r=await fetcher(url,{cache:'force-cache'});if(!r.ok||r.redirected)return fail('manifest unavailable');const text=await r.text();if(text.length>MAX_TEXT)return fail('manifest too large');const m=JSON.parse(text);
  if(m.version!==1||typeof m.paintSHA!=='string'||await digest(canonical(m.paint))!==m.paintSHA||m.fixtureOnly===true||m.origin!=='canonical-native-worker'||m.identitySHA!==identity.sha256||m.W!==2048||m.H!==2048||typeof m.rgbaSHA!=='string'||typeof m.pngSHA!=='string'||m.identityCanonical!==identity.identityCanonical||await digest(m.identityCanonical)!==identity.sha256)return fail('manifest identity mismatch');
  const p=await fetcher(new URL('./terrain-prebake/sakura-ultra2048.png',base),{cache:'force-cache'});if(!p.ok||p.redirected)return fail('PNG unavailable');const png=await p.arrayBuffer();if(!png.byteLength||png.byteLength>MAX_BYTES||await digest(png)!==m.pngSHA)return fail('PNG bytes mismatch');
  const decoded=await decoder(new Blob([png],{type:'image/png'}),m.W,m.H);
  if(decoded.rgba.length!==m.W*m.H*4||await digest(decoded.rgba)!==m.rgbaSHA)return fail('decoded pixel mismatch');
  return {ok:true,canvas:decoded.canvas,paint:m.paint,rgbaSHA:m.rgbaSHA,pngSHA:m.pngSHA,bytes:png.byteLength,identitySHA:m.identitySHA};
 }catch(e){return fail(String(e.message||e))}
}


// Existing canonical pre-bake identity extended to one device-local cache slot.
// No cross-device or cross-input replay, no alternate paint algorithm.
const LOCAL_DB='last-city-terrain-prebake-v1',LOCAL_STORE='canonical',LOCAL_KEY='active';
async function localTransaction(mode,action){
 if(!globalThis.indexedDB)throw Error('local cache unavailable');
 let db;
 try{
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open(LOCAL_DB,1);let done=false;
   const stop=()=>{if(!done){done=true;clearTimeout(timer);reject(Error('local cache open timeout'));}};
   const timer=setTimeout(stop,1500);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(LOCAL_STORE))req.result.createObjectStore(LOCAL_STORE)};
   req.onsuccess=()=>{if(done){req.result.close();return}done=true;clearTimeout(timer);resolve(req.result)};
   req.onerror=()=>{if(!done){done=true;clearTimeout(timer);reject(req.error||Error('local cache open'))}};
   req.onblocked=stop;
  });
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(LOCAL_STORE,mode),store=tx.objectStore(LOCAL_STORE);let req,done=false;
   const timer=setTimeout(()=>{if(done)return;done=true;try{tx.abort()}catch{}reject(Error('local cache transaction timeout'))},2000);
   const fail=()=>{if(!done){done=true;clearTimeout(timer);reject(tx.error||req?.error||Error('local cache transaction'))}};
   tx.onabort=tx.onerror=fail;tx.oncomplete=()=>{if(!done){done=true;clearTimeout(timer);resolve(req.result)}};
   try{req=action(store)}catch(e){done=true;clearTimeout(timer);try{tx.abort()}catch{}reject(e)}
  });
 }finally{db?.close()}
}
const readLocal=()=>localTransaction('readonly',s=>s.get(LOCAL_KEY));
const writeLocal=record=>localTransaction('readwrite',s=>s.put(record,LOCAL_KEY));
export async function createLocalPrebakeRecord(identity,rgba,W,H,paint){
 const a=bytes(rgba);if(W!==2048||H!==2048||a.length!==W*H*4)throw Error('capture dimensions');
 for(let i=3;i<a.length;i+=4)if(a[i]!==255)throw Error('nonopaque terrain');
 const safe=JSON.parse(JSON.stringify(paint));return {version:1,origin:'canonical-native-worker-local',identitySHA:identity.sha256,identityCanonical:identity.identityCanonical,paintSHA:await digest(canonical(safe)),paint:safe,W,H,rgbaSHA:await digest(a),rgba:a};
}
export async function saveLocalPrebake(record,{write=writeLocal}={}){
 try{await write(record);return true}catch{return false}
}
export async function decodeLocalGround(raw,W,H){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d',{alpha:false});ctx.putImageData(new ImageData(new Uint8ClampedArray(raw),W,H),0,0);
 return {canvas,rgba:ctx.getImageData(0,0,W,H).data};
}
export async function loadLocalPrebake({identity,read=readLocal,decoder=decodeLocalGround}){
 try{
  const m=await read();if(!m)return fail('local cache miss');
  if(m.version!==1||m.origin!=='canonical-native-worker-local'||m.identitySHA!==identity.sha256||m.identityCanonical!==identity.identityCanonical||await digest(m.identityCanonical)!==identity.sha256||m.W!==2048||m.H!==2048)return fail('local identity mismatch');
  if(typeof m.paintSHA!=='string'||await digest(canonical(m.paint))!==m.paintSHA)return fail('local paint mismatch');
  if(!ArrayBuffer.isView(m.rgba)||m.rgba.byteLength!==m.W*m.H*4||typeof m.rgbaSHA!=='string'||await digest(m.rgba)!==m.rgbaSHA)return fail('local RGBA mismatch');
  const decoded=await decoder(m.rgba,m.W,m.H);
  if(decoded.rgba.length!==m.W*m.H*4||await digest(decoded.rgba)!==m.rgbaSHA)return fail('local decoded pixel mismatch');
  return {ok:true,canvas:decoded.canvas,paint:m.paint,rgbaSHA:m.rgbaSHA,identitySHA:m.identitySHA,bytes:m.rgba.byteLength,localPrebake:true};
 }catch(e){return fail(String(e.message||e))}
}
