// QA-only snapshot of one ACTUAL native final prepared terrain canvas.
// Never a production texture or substitute for gameplay terrain. Strict key,
// verified source manifest, raw RGBA hash, fail-open to original preparation.
const VERSION='lc-qa-static-ground-v1',hex=/^[0-9a-f]{64}$/;
const CONTROL=new Set(['qaGroundCapture','qaGroundRestore','qaGroundSnapshot']);
export const REQUIRED_GROUND_SOURCES_044=Object.freeze([
 'index.html','classic-world-ground-pipeline','qa-static-ground-snapshot.mjs','nature-pack.mjs','architecture-terrain-placement.mjs','architecture-foundation-material.mjs','shrine-entry-precinct.mjs','classic-terrain.mjs','classic-battleground.mjs','classic-premium-terrain.mjs','nature-contact.mjs','nature-edge-band.mjs','nature-landscape-composition.mjs','integrated-nature.mjs','grove-garden-v2.mjs','village-precinct-premium.mjs','western-precinct-garden.mjs','world-composition-system.mjs','precinct-composition.mjs','river-surface-art.mjs','nature-ground-loader.mjs','nature-ground-kernel.mjs','nature-ground-worker.mjs','grove-garden-ground.mjs','architecture-terrain-reference.mjs','architect-terrain-foundation.mjs','terrain-ground-contact-paint.mjs','tree-ground-integration.mjs','tree-ground-material.mjs','village-courtyard-premium-mosaic.mjs','village-courtyard-premium-paint.mjs','village-precinct.mjs','riverbank-natural-v1.1.mjs','focal-bridge-art.mjs','quarry-world-kit.mjs','quarry-landmark-kit.mjs','classic-energy-quarry.mjs','classic-living-camps.mjs','classic-plasma-reactor.mjs','classic-cyberwolf-foundry.mjs','classic-scarab-ruins.mjs','terrain-albedo-atlas.jpg','stone-moss-albedo-atlas.jpg','classic-nature-hybrid-pack.bin.gz'
]);
export async function sha256(bytes){if(!globalThis.crypto?.subtle)throw Error('SHA256 unavailable');const d=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('')}
function canonical(value,{functions=false}={},seen=new Set()){
 if(value===null)return null;if(value===undefined)return {$undefined:true};
 if(typeof value==='number'){if(!Number.isFinite(value))throw Error('nonfinite key input');return Object.is(value,-0)?{$negativeZero:true}:value}
 if(typeof value==='string'||typeof value==='boolean')return value;
 if(typeof value==='function'){if(!functions)throw Error('unexpected function in paint plan');return {$function:String(value)}}
 if(typeof value!=='object')throw Error('unsupported key input '+typeof value);
 if(seen.has(value))throw Error('cyclic key input');seen.add(value);
 let out;if(Array.isArray(value))out=value.map(x=>canonical(x,{functions},seen));
 else if(ArrayBuffer.isView(value)){if(value instanceof DataView)throw Error('unsupported DataView');out={$typed:value.constructor.name,values:Array.from(value,x=>canonical(x,{functions},seen))}}
 else if(value instanceof Map){out={$map:Array.from(value,([k,v])=>[canonical(k,{functions},seen),canonical(v,{functions},seen)]).sort((a,b)=>JSON.stringify(a[0]).localeCompare(JSON.stringify(b[0])))}}
 else if(value instanceof Set){out={$set:Array.from(value,x=>canonical(x,{functions},seen)).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))}}
 else{const proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null)throw Error('unsupported object '+(value.constructor?.name||''));out={};for(const k of Object.keys(value).sort())out[k]=canonical(value[k],{functions},seen)}
 seen.delete(value);return out
}
const stringify=(x,functions=false)=>JSON.stringify(canonical(x,{functions}));
const hashJSON=(x,functions=false)=>sha256(new TextEncoder().encode(stringify(x,functions)));
function pick(o,keys){if(!o)return null;return Object.fromEntries(keys.map(k=>[k,o[k]]))}
// Explicit semantic projections: measured timings/paint stats are NEVER key
// inputs, but every planner field read by existing painters is retained.
export function groundPaintInputs044({originalLayout,patches,integrated,village,westGarden,treePlan,ruinCandidate,quarryInputs}){
 if(!Array.isArray(originalLayout)||!Array.isArray(patches)||!integrated||!village||!westGarden||!treePlan||!ruinCandidate?.ok||!quarryInputs)throw Error('incomplete 044 ground paint inputs');
 const ruin={target:ruinCandidate.target,matrix:ruinCandidate.matrix,localFoot:ruinCandidate.report?.localFoot};
 if(!Array.isArray(ruin.localFoot)||!ruin.matrix||!ruin.target)throw Error('missing architecture contact input');
 return {originalLayout,patches,
  integrated:pick(integrated,['version','focus','mirror','layout','decor','groups','changes','moved']),
  village:pick(village,['version','focus','decor','routes','groups','stones','groundPatches','moved']),
  westGarden:pick(westGarden,['version','bounds','doors','routes','groups','rootBeds','decor','changes','moved','added','counts','donorCount']),
  treePlan:pick(treePlan,['version','sites','patches','layout','decor','failed','moved']),
  ruinContact:ruin,quarryInputs
 }
}
function queryKey(params){const p=params instanceof URLSearchParams?params:new URLSearchParams(params);return [...p.entries()].filter(([k])=>!CONTROL.has(k)).sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]))}
function worldInput(w){
 // PaintValley plus every 044 painter reads these authoritative collections;
 // include all fields of every record, function sources preserved (their
 // implementations separately pinned by source manifest).
 for(const k of ['size','index','paths','cross','rocks','bush','bases','towers','bosses','camps'])if(w[k]===undefined)throw Error('missing world input '+k);
 return pick(w,['id','size','index','paths','cross','rocks','bush','bases','towers','bosses','camps','nightLairs','duelPocket','river','groves','nightLamps'])
}
function valleyInput(v){if(!v?.samples||!Number.isFinite(v.S+v.n+v.step)||typeof v.land!=='function'||typeof v.bank!=='function'||typeof v.stream!=='function')throw Error('missing exact valley input');return pick(v,['S','n','step','samples','bridges','battleground','stream','bank','land','height'])}
export async function fingerprintQAGroundRuntime({w,v,layout,paintInputs,params,seed,res,engine,profile}){
 if(w?.index!==0||w?.size!==3000||!Array.isArray(layout)||!layout.length||!Number.isInteger(seed)||!Number.isInteger(res)||res<1||res>4096||!engine||!profile||!paintInputs)throw Error('invalid 044 QA snapshot key');
 if(!engine.browserVersion||!engine.engineVersion||!engine.backend||!Number.isFinite(engine.dpr)||!Array.isArray(engine.viewport)||engine.viewport.length!==2)throw Error('incomplete backend identity');
 const sections={identity:{version:VERSION,seed,res,profile,layoutLength:layout.length,params:queryKey(params),engine},world:worldInput(w),valley:valleyInput(v),layout,paintInputs};
 const hashes={};for(const k of Object.keys(sections))hashes[k]=await hashJSON(sections[k],k==='world'||k==='valley');
 return {version:VERSION,sections:hashes,inputSHA256:await hashJSON(hashes),width:res,height:res,seed,profile,engine}
}
export async function fingerprintQAGroundSources(manifest){
 if(!manifest||!Array.isArray(manifest.files)||!hex.test(manifest.pinnedIndexSHA256||'')||!hex.test(manifest.groundPipelineSHA256||''))throw Error('missing verified source manifest');
 const names=new Set(),files=[];for(const a of manifest.files){if(typeof a.name!=='string'||!hex.test(a.sha256)||names.has(a.name))throw Error('invalid/multiple source identity');names.add(a.name);files.push({name:a.name,sha256:a.sha256})}
 const missing=REQUIRED_GROUND_SOURCES_044.filter(k=>!names.has(k));if(missing.length)throw Error('source manifest missing '+missing.join(','));
 const byName=new Map(files.map(a=>[a.name,a.sha256]));if(byName.get('index.html')!==manifest.pinnedIndexSHA256||byName.get('classic-world-ground-pipeline')!==manifest.groundPipelineSHA256)throw Error('source identity mismatch');
 files.sort((a,b)=>a.name.localeCompare(b.name));return {version:VERSION,pinnedIndexSHA256:manifest.pinnedIndexSHA256,groundPipelineSHA256:manifest.groundPipelineSHA256,files,sourceSHA256:await hashJSON(files)}
}
async function gzip(bytes){if(typeof CompressionStream!=='function')return {encoding:'raw',bytes};const zipped=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());return zipped.length<bytes.length?{encoding:'gzip',bytes:zipped}:{encoding:'raw',bytes}}
async function unpack(bytes,encoding,expected){if(encoding==='raw'){if(bytes.length!==expected)throw Error('raw byte count mismatch');return new Uint8Array(bytes)}if(encoding!=='gzip'||typeof DecompressionStream!=='function')throw Error('unsupported snapshot compression');
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),out=new Uint8Array(expected);let offset=0;try{for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>expected)throw Error('decompressed snapshot overflow');out.set(value,offset);offset+=value.length}}finally{await reader.cancel().catch(()=>{})}if(offset!==expected)throw Error('decompressed snapshot byte count mismatch');return out
}
function captureEnabled(params,key){const p=params instanceof URLSearchParams?params:new URLSearchParams(params);return p.get(key)==='1'}
// Call once after ALL native ground painters, before makeLand consumes canvas.
// Expose chunked read only to the current test harness, not a runtime endpoint.
export async function captureQAGroundSnapshot(canvas,runtimeInput,{params,metadata={},expectedRuntimeSHA256}={}){
 if(!captureEnabled(params,'qaGroundCapture'))return {captured:false,reason:'lab capture disabled'};
 try{const start=performance.now(),w=canvas.width,h=canvas.height;let key=null,fingerprintError=null;try{key=await fingerprintQAGroundRuntime(runtimeInput);if(w!==key.width||h!==key.height)throw Error('canvas size mismatch');if(expectedRuntimeSHA256!==undefined&&key.inputSHA256!==expectedRuntimeSHA256)throw Error('prepaint runtime input mutated before capture')}catch(e){key=null;fingerprintError=String(e.message||e)}
  const t=performance.now(),raw=canvas.getContext('2d').getImageData(0,0,w,h).data,rgbaSHA256=await sha256(raw),readMs=performance.now()-t,pack=await gzip(raw),packedSHA256=await sha256(pack.bytes);
  const safeMetadata=canonical(metadata),metadataSHA256=await hashJSON(safeMetadata);const manifest={version:VERSION,runtime:key,fingerprintError,width:w,height:h,rawBytes:raw.byteLength,rgbaSHA256,encoding:pack.encoding,packedBytes:pack.bytes.byteLength,packedSHA256,metadata:safeMetadata,metadataSHA256,capturedFrom:'actual-native-final-prepared-ground',readMs,captureMs:performance.now()-start,sealed:false};
  const bytes=pack.bytes,readChunk=(offset,length=262144)=>{if(!Number.isInteger(offset)||!Number.isInteger(length)||offset<0||length<0||length>262144||offset>bytes.length)throw Error('invalid chunk');return Array.from(bytes.subarray(offset,offset+length))};
  if(typeof window!=='undefined')window.__lcQAGroundSnapshot={manifest,readChunk};
  return {captured:true,manifest,readChunk,restorable:Boolean(key)};
 }catch(e){return {captured:false,reason:String(e.message||e)}}
}
// Harness seals only after collecting hashes of exact SOURCE BYTES served in
// the capture. All remote paint deps must be pinned or replayed from captured
// bytes on restore; no assumed filenames or live mutable sources.
export async function sealQAGroundSnapshot(captureManifest,sourceManifest){
 if(captureManifest?.version!==VERSION||captureManifest.capturedFrom!=='actual-native-final-prepared-ground'||!hex.test(captureManifest.rgbaSHA256)||!hex.test(captureManifest.packedSHA256)||!hex.test(captureManifest.runtime?.inputSHA256)||!hex.test(captureManifest.metadataSHA256))throw Error('invalid capture');
 if(await hashJSON(captureManifest.metadata)!==captureManifest.metadataSHA256)throw Error('capture metadata integrity mismatch');const sources=await fingerprintQAGroundSources(sourceManifest);return {...captureManifest,sources,sealed:true,snapshotKey:await hashJSON({input:captureManifest.runtime.inputSHA256,source:sources.sourceSHA256,rgba:captureManifest.rgbaSHA256,metadata:captureManifest.metadataSHA256})}
}
// Restore to a NEW blank canvas only after independent current runtime/source
// validation. Caller retains original preparation fallback; no partial state.
export async function restoreQAGroundSnapshot(runtimeInput,{params,sourceManifest,manifest,packedBytes,canvasFactory=()=>document.createElement('canvas')}={}){
 if(!captureEnabled(params,'qaGroundRestore'))return {restored:false,reason:'lab restore disabled'};
 const start=performance.now();try{if(!manifest?.sealed||manifest.version!==VERSION||manifest.capturedFrom!=='actual-native-final-prepared-ground'||!hex.test(manifest.rgbaSHA256)||!hex.test(manifest.packedSHA256))throw Error('unsealed/non-native snapshot');
  const runtime=await fingerprintQAGroundRuntime(runtimeInput),sources=await fingerprintQAGroundSources(sourceManifest);if(runtime.inputSHA256!==manifest.runtime.inputSHA256)throw Error('runtime input fingerprint mismatch');if(sources.sourceSHA256!==manifest.sources.sourceSHA256)throw Error('paint source fingerprint mismatch');if(await hashJSON(manifest.metadata)!==manifest.metadataSHA256)throw Error('snapshot metadata integrity mismatch');if(await hashJSON({input:runtime.inputSHA256,source:sources.sourceSHA256,rgba:manifest.rgbaSHA256,metadata:manifest.metadataSHA256})!==manifest.snapshotKey)throw Error('snapshot key integrity mismatch');
  if(manifest.width!==runtime.width||manifest.height!==runtime.height||manifest.rawBytes!==runtime.width*runtime.height*4)throw Error('snapshot dimensions mismatch');
  const bytes=packedBytes instanceof Uint8Array?packedBytes:new Uint8Array(packedBytes);if(bytes.byteLength!==manifest.packedBytes||await sha256(bytes)!==manifest.packedSHA256)throw Error('packed bytes integrity mismatch');
  const raw=await unpack(bytes,manifest.encoding,manifest.rawBytes);if(await sha256(raw)!==manifest.rgbaSHA256)throw Error('raw RGBA integrity mismatch');
  const canvas=canvasFactory();canvas.width=runtime.width;canvas.height=runtime.height;const g=canvas.getContext('2d',{alpha:false});g.putImageData(new ImageData(new Uint8ClampedArray(raw),canvas.width,canvas.height),0,0);
  // Verify actual restored pixels, not only raw bytes before upload.
  if(await sha256(g.getImageData(0,0,canvas.width,canvas.height).data)!==manifest.rgbaSHA256)throw Error('restored canvas pixel mismatch');
  return {restored:true,canvas,metadata:manifest.metadata,snapshotKey:manifest.snapshotKey,rgbaSHA256:manifest.rgbaSHA256,ms:performance.now()-start,visualOnly:true};
 }catch(e){return {restored:false,reason:String(e.message||e),ms:performance.now()-start}}
}
