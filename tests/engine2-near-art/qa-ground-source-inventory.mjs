// Node harness only: record actual served ground-source bytes, never infer
// mutable remote files from names or current branch. No browser boot here.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {REQUIRED_GROUND_SOURCES_044,fingerprintQAGroundSources,sealQAGroundSnapshot} from './qa-static-ground-snapshot.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),required=new Set(REQUIRED_GROUND_SOURCES_044);
const MARKERS=['LAYOUT','PREPARE','CANVAS'];
export function extractGroundPipeline(source){
 const text=typeof source==='string'?source:Buffer.from(source).toString('utf8'),parts=[];
 for(const section of MARKERS){const a='// QA_GROUND_'+section+'_BEGIN',b='// QA_GROUND_'+section+'_END',i=text.indexOf(a),j=text.indexOf(b);if(i<0||j<=i||text.lastIndexOf(a)!==i||text.lastIndexOf(b)!==j)throw Error('missing/ambiguous ground pipeline marker '+section);parts.push(section+'\n'+text.slice(i+a.length,j))}
 return Buffer.from(parts.join('\n---QA-GROUND-SECTION---\n'),'utf8')
}
const safe=n=>{if(!/^[a-zA-Z0-9_.-]+$/.test(n))throw Error('invalid source name');return n};
function nameOf(url,origin){try{const u=new URL(url);if(u.origin!==origin)return null;const n=u.pathname==='/'||u.pathname==='/index.html'?'index.html':u.pathname.split('/').at(-1);return required.has(n)||n==='classic-world.mjs'||/\.(?:m?js)$/.test(n)?n:null}catch{return null}}
// Detect literal static import/export dependencies of every required
// script. Unknown transitive modules are passively captured from actual
// same-origin responses, then included in the exact manifest, never guessed.
function dependencies(bytes,url,origin){
 const text=Buffer.from(bytes).toString('utf8'),out=[];
 const rx=/(?:\bimport\s*(?:[^'";]*?\sfrom\s*)?|\bexport\s+[^'";]*?\sfrom\s*)['"]([^'"]+)['"]/g;
 for(const m of text.matchAll(rx)){const spec=m[1];if(!spec.startsWith('.')&&!spec.startsWith('/'))continue;try{const u=new URL(spec,url);if(u.origin!==origin)continue;const name=u.pathname.split('/').at(-1);if(/\.(?:m?js)$/.test(name))out.push(name)}catch{}}
 return out
}
function putEntry(entries,conflicts,name,bytes,url,dir){
 safe(name);const b=Buffer.from(bytes),hash=sha(b),prior=entries.get(name);if(prior){if(prior.sha256!==hash)conflicts.push({name,previous:prior.sha256,current:hash,url});else if(!prior.urls.includes(url))prior.urls.push(url);return}
 const rel='source-bytes/'+safe(name);fs.mkdirSync(path.join(dir,'source-bytes'),{recursive:true});fs.writeFileSync(path.join(dir,rel),b);entries.set(name,{name,sha256:hash,bytes:b.length,path:rel,urls:[url]});
}
export function createGroundSourceInventory({dir,origin}){
 const entries=new Map(),conflicts=[],errors=[],pending=new Set();
 function observe(response){
  const url=response.url(),name=nameOf(url,origin);if(!name)return;
  const job=(async()=>{try{const status=response.status();if(status<200||status>=300)throw Error('source response '+status);const bytes=await response.body();putEntry(entries,conflicts,name,bytes,url,dir);if(name==='classic-world.mjs')putEntry(entries,conflicts,'classic-world-ground-pipeline',extractGroundPipeline(bytes),url,dir)}catch(e){errors.push({name,url,error:String(e.message||e)})}})();
  pending.add(job);job.finally(()=>pending.delete(job))
 }
 async function finalize(){
  // All requests for ground preparation must already have completed before
  // this is called; wait for actual response body hashes still in flight.
  while(pending.size)await Promise.all([...pending]);
  const rows=[...entries.values()].sort((a,b)=>a.name.localeCompare(b.name)),needed=new Set(required),queue=[...required];
  for(let i=0;i<queue.length;i++){const name=queue[i],entry=entries.get(name);if(!entry||!/\.(?:m?js)$/.test(name))continue;for(const dep of dependencies(fs.readFileSync(path.join(dir,entry.path)),entry.urls[0],origin))if(!needed.has(dep)){needed.add(dep);queue.push(dep)}}
  const missing=[...needed].filter(k=>!entries.has(k));
  const sourceManifest={files:rows.filter(a=>needed.has(a.name)).map(({name,sha256})=>({name,sha256})),pinnedIndexSHA256:entries.get('index.html')?.sha256,groundPipelineSHA256:entries.get('classic-world-ground-pipeline')?.sha256};
  const relevantConflicts=conflicts.filter(a=>needed.has(a.name)||a.name==='classic-world.mjs'),relevantErrors=errors.filter(a=>needed.has(a.name)||a.name==='classic-world.mjs');let verified=null;if(!missing.length&&!relevantConflicts.length&&!relevantErrors.length)verified=await fingerprintQAGroundSources(sourceManifest);
  const result={complete:Boolean(verified),sourceManifest,verified,entries:rows,missing,conflicts:relevantConflicts,errors:relevantErrors,unrelatedResponseErrors:errors.filter(a=>!relevantErrors.includes(a))};fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'ground-source-inventory.json'),JSON.stringify(result,null,2));return result
 }
 return {observe,finalize};
}
function verifiedArchiveEntry(dir,entry){const expected='source-bytes/'+safe(entry.name);if(entry.path!==expected)throw Error('invalid source archive path '+entry.name);const b=fs.readFileSync(path.join(dir,expected));if(b.length!==entry.bytes||sha(b)!==entry.sha256)throw Error('source archive integrity mismatch '+entry.name);return b}
// Harness computes exact current local served bytes by its own route mapping.
// Explicitly freeze remote dependencies from valid archived native responses;
// do not silently use a stale remote source. Return null on any mismatch.
export async function prepareGroundRestoreInventory({dir,localBytes,worldBytes,pinRemote=false}){
 try{const previous=JSON.parse(fs.readFileSync(path.join(dir,'ground-source-inventory.json'),'utf8'));if(!previous.complete||previous.missing.length||previous.conflicts.length||previous.errors.length)throw Error('previous source inventory incomplete');
  const old=await fingerprintQAGroundSources(previous.sourceManifest),byName=new Map(previous.entries.map(a=>[a.name,a])),files=[],pins=new Map();
  for(const {name} of previous.sourceManifest.files){const entry=byName.get(name);if(!entry)throw Error('missing archived source '+name);const archived=verifiedArchiveEntry(dir,entry);let current;
   if(name==='classic-world-ground-pipeline')current=extractGroundPipeline(worldBytes);
   else if(localBytes.has(name))current=Buffer.from(localBytes.get(name));
   else if(pinRemote){current=archived;pins.set(name,{bytes:archived,urls:entry.urls.slice(),sha256:entry.sha256})}
   else throw Error('unverified remote source '+name);
   const hash=sha(current);if(hash!==entry.sha256)throw Error('source changed '+name);files.push({name,sha256:hash});
  }
  const sourceManifest={files,pinnedIndexSHA256:files.find(a=>a.name==='index.html').sha256,groundPipelineSHA256:files.find(a=>a.name==='classic-world-ground-pipeline').sha256},verified=await fingerprintQAGroundSources(sourceManifest);
  if(verified.sourceSHA256!==old.sourceSHA256)throw Error('source fingerprint changed');return {ok:true,sourceManifest,sourceSHA256:verified.sourceSHA256,pins};
 }catch(e){return {ok:false,reason:String(e.message||e),pins:new Map()}}
}
// Save actual canvas snapshot and seal only with complete actual response bytes.
export async function saveCapturedQAGround(page,inventory,dir){
 const manifest=await page.evaluate(()=>window.__lcQAGroundSnapshot?.manifest||null);if(!manifest){const sources=await inventory.finalize();return {captured:false,reason:'no native capture',sources};}
 const chunks=[];for(let o=0;o<manifest.packedBytes;o+=131072){const a=await page.evaluate(({o,n})=>window.__lcQAGroundSnapshot.readChunk(o,n),{o,n:Math.min(131072,manifest.packedBytes-o)});chunks.push(Buffer.from(a))}
 const bytes=Buffer.concat(chunks);if(bytes.length!==manifest.packedBytes||sha(bytes)!==manifest.packedSHA256)throw Error('native packed capture integrity mismatch');
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'ground-snapshot.bin'),bytes);fs.writeFileSync(path.join(dir,'ground-snapshot-unsealed.json'),JSON.stringify(manifest,null,2));
 const sources=await inventory.finalize();if(!sources.complete||!manifest.runtime||manifest.fingerprintError)return {captured:true,sealed:false,reason:manifest.fingerprintError||'source byte inventory incomplete',sources};
 const sealed=await sealQAGroundSnapshot(manifest,sources.sourceManifest);fs.writeFileSync(path.join(dir,'ground-snapshot-sealed.json'),JSON.stringify(sealed,null,2));return {captured:true,sealed:true,snapshotKey:sealed.snapshotKey,rgbaSHA256:sealed.rgbaSHA256,packedBytes:sealed.packedBytes,sources}
}
