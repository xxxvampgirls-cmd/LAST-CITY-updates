import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const sha=b=>createHash('sha256').update(b).digest('hex')
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
const MEDIA=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:$|[?#])/i
const types={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf',ktx2:'image/ktx2'}
export function classify(config,blobs,url){
 const u=new URL(url),origin=new URL(config.url).origin,local=u.origin===origin,path=local?u.pathname+u.search:u.href;
 // Media is never opened, even if a malicious manifest includes it.
 let decoded;try{decoded=decodeURIComponent(u.pathname)}catch{return {kind:'unknown',path}}
 if(MEDIA.test(decoded)||MEDIA.test(u.href)||/^\/audio\//i.test(decoded)&&/\.(?:bin|dat)$/i.test(decoded))return {kind:'media',path};
 if(!Object.hasOwn(config.sources,path))return {kind:'unknown',path};
 if(local){
  if(!Object.hasOwn(blobs,path)||!/^\/[A-Za-z0-9_./%+()~!$&',;=@:-]+$/.test(u.pathname)||decoded.includes('\\')||decoded.split('/').some(x=>x==='..'||x==='.')||decoded.startsWith('//'))return {kind:'unknown',path};
  return {kind:'local',path,repoPath:'arena'+decoded,mime:types[decoded.split('.').at(-1).toLowerCase()]||'application/octet-stream'};
 }
 if(!['https://cdn.jsdelivr.net/npm/babylonjs@9.39.0/babylon.js','https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.39.0/babylonjs.loaders.min.js'].includes(u.href))return {kind:'unknown',path};
 return {kind:'external',path,mime:'text/javascript'};
}
export function pinnedReader(config,blobs,repo){
 const git=(...args)=>execFileSync('git',args,{cwd:repo,maxBuffer:40*1024*1024});
 assert.equal(git('rev-parse',config.commit+'^{tree}').toString().trim(),config.tree,'exact commit/tree mismatch');
 assert.equal(Object.keys(blobs).length,Object.keys(config.sources).filter(x=>x.startsWith('/')).length,'exact local route count mismatch');
 return {read(route){
  assert.equal(route.kind,'local');const expected=blobs[route.path],row=config.sources[route.path];
  assert.equal(git('rev-parse',config.commit+':'+route.repoPath).toString().trim(),expected,'exact path/blob mismatch '+route.path);
  const b=git('cat-file','blob',expected);
  assert.equal(blob(b),expected,'Git blob verification '+route.path);assert.equal(b.length,row.bytes,'byte count '+route.path);assert.equal(sha(b),row.sha256,'manifest SHA '+route.path);return b;
 }};
}
export async function installPinnedRoutes(page,config,blobs,repo,report){
 const reader=pinnedReader(config,blobs,repo),intentionallyBlocked=new Set();
 await page.route('**/*',async route=>{
  const req=route.request(),url=req.url(),r=classify(config,blobs,url);
  if(r.kind==='media'){intentionallyBlocked.add(url);report.blockedMedia.push(url);await route.abort('blockedbyclient');return;}
  if(r.kind==='unknown'||req.method()!=='GET'){report.errors.push('unapproved route '+req.method()+' '+url);await route.abort('blockedbyclient');return;}
  try{
   let b;
   if(r.kind==='local')b=reader.read(r);
   else{
    const response=await route.fetch({timeout:90000,maxRedirects:0});assert.equal(response.status(),200);b=await response.body();const expected=config.sources[r.path];assert.equal(b.length,expected.bytes);assert.equal(sha(b),expected.sha256);
   }
   await route.fulfill({status:200,body:b,contentType:r.mime,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}});
  }catch(e){report.errors.push('source gate '+r.path+': '+String(e.message||e));await route.abort('blockedbyclient');}
 });
 return intentionallyBlocked;
}
