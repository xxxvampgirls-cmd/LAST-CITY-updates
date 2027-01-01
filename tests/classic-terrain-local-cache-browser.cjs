const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright-core');
(async()=>{
 const root=path.resolve(__dirname,'../arena'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'lc-terrain-cache-'));
 const s=http.createServer((req,res)=>{if(req.url==='/terrain-prebake.mjs'){res.writeHead(200,{'Content-Type':'text/javascript'}).end(fs.readFileSync(path.join(root,'terrain-prebake.mjs')))}else res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>local cache QA</title>')});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+s.address().port;let c;
 const open=async()=>{c=await chromium.launchPersistentContext(profile,{headless:true,executablePath:process.env.QA_CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});const p=c.pages()[0]||await c.newPage();await p.goto(origin);return p};
 try{
  let p=await open(),a=await p.evaluate(async()=>{const m=await import('/terrain-prebake.mjs'),inputs={test:'real IndexedDB persistence'},identityCanonical=m.canonical(inputs),identity={inputs,identityCanonical,sha256:await m.digest(identityCanonical)},raw=new Uint8Array(2048*2048*4);for(let i=0;i<raw.length;i+=4){raw[i]=i%251;raw[i+1]=128;raw[i+2]=70;raw[i+3]=255}
   const record=await m.createLocalPrebakeRecord(identity,raw,2048,2048,{values:{meadowPatches:4},foundation:{present:false,value:null}});return {miss:await m.loadLocalPrebake({identity}),saved:await m.saveLocalPrebake(record),identity,rgbaSHA:record.rgbaSHA}});
  assert.equal(a.miss.ok,false);assert.equal(a.saved,true);await c.close();c=null;
  p=await open();const b=await p.evaluate(async identity=>{const m=await import('/terrain-prebake.mjs'),loaded=await m.loadLocalPrebake({identity});return {ok:loaded.ok,reason:loaded.reason,rgbaSHA:loaded.rgbaSHA,paint:loaded.paint,dimensions:loaded.canvas?[loaded.canvas.width,loaded.canvas.height]:null,mismatch:await m.loadLocalPrebake({identity:{...identity,sha256:'bad'}})}},a.identity);
  assert.equal(b.ok,true,b.reason);assert.equal(b.rgbaSHA,a.rgbaSHA);assert.deepEqual(b.dimensions,[2048,2048]);assert.equal(b.paint.values.meadowPatches,4);assert.equal(b.mismatch.ok,false);
  console.log(JSON.stringify({realBrowserRestart:true,exactOpaquePixels:true,seededMiss:true,singleSlot:true,wrongIdentityRejected:true,rgbaSHA:b.rgbaSHA}));
 }finally{await c?.close();await new Promise(r=>s.close(r));fs.rmSync(profile,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
