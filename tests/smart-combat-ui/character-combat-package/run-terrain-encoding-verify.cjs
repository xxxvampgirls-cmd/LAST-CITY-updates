// Exact delivered 190.0 canonical asset: lossless encoding + native browser decode only.
// No arena writes, no profile identity override, no match or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..'));
const out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence'),input=path.resolve(process.env.QA_TERRAIN_REFERENCE||'qa-terrain-reference');
const BASE='d5bfa8f1106522fa2143801cc9330adf57264c48',INDEX='b6b7d73214d4fff8f63e6de129ccaab9fa24f168808efc46c6d682a06b6820f9',SOURCE='16ebb20cb22e99b3324a541cd6259444662ff073fc86a62c52bae2d1d6e55cc6',RAW='60515692c0167492732d280879f4a043837ed95c1efca9e52d15ac0fea0086cf',IDENTITY='9af97f6a75130a6010047081aa584570f193bb65ccbbe0d4ca2bb6ceeaa511b1';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=(...a)=>execFileSync('git',a,{cwd:repo}).toString().trim();
assert.equal(git('diff','--name-only',BASE,'--','arena'),'');
assert.equal(hash(fs.readFileSync(path.join(repo,'arena/index.html'))),INDEX);
if(process.argv.includes('--verify-routes')){console.log('Exact 190.0 runtime unchanged; encoding-only native target');process.exit(0)}
fs.mkdirSync(out,{recursive:true});
const report={scope:'Actual Chromium decoding of three exact reference encodings, software renderer and two simulated DPRs. No game or physical device timing.',source:BASE,sourceArtifact:18429140756,variants:[],profiles:[],gates:{}};
const save=()=>fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(report,null,2));
const source=path.join(input,'sakura-ultra2048.png'),meta=JSON.parse(fs.readFileSync(path.join(input,'sakura-ultra2048.json'),'utf8'));
assert.equal(hash(fs.readFileSync(source)),SOURCE);assert.equal(meta.pngSHA,SOURCE);assert.equal(meta.rgbaSHA,RAW);assert.equal(meta.identitySHA,IDENTITY);assert.equal(meta.W,2048);assert.equal(meta.H,2048);
const py=`from PIL import Image
import sys,hashlib
from pathlib import Path
src=Path(sys.argv[1]); out=Path(sys.argv[2]); im=Image.open(src).convert('RGBA'); raw=im.tobytes()
assert hashlib.sha256(raw).hexdigest()==sys.argv[3]
for f,opt in [('optimized.png',{'optimize':True}),('lossless.webp',{'lossless':True,'quality':100,'method':6,'exact':True})]:
 p=out/f; im.save(p,**opt); assert Image.open(p).convert('RGBA').tobytes()==raw
`;
execFileSync(process.env.TERRAIN_PYTHON||'python3',['-c',py,source,out,RAW],{stdio:'inherit'});
const assets=new Map([['original.png',source],['optimized.png',path.join(out,'optimized.png')],['lossless.webp',path.join(out,'lossless.webp')]]);
for(const [name,file] of assets)report.variants.push({name,bytes:fs.statSync(file).size,sha256:hash(fs.readFileSync(file))});
let server,browser;
(async()=>{try{
 server=http.createServer((req,res)=>{const name=req.url?.slice(1);if(name===''){res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>Terrain encoding QA</title>');return}const file=assets.get(name);if(!file){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':name.endsWith('.webp')?'image/webp':'image/png','Cache-Control':'no-store','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const dpr of [1.44,2.8125]){
  const ctx=await browser.newContext({viewport:{width:832,height:384},deviceScaleFactor:dpr,isMobile:true,hasTouch:true});
  const p=await ctx.newPage();await p.goto('http://127.0.0.1:'+server.address().port+'/');
  const result=await p.evaluate(async names=>{
   const rows=[];const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
   for(const name of names){
    const t0=performance.now(),r=await fetch('/'+name,{cache:'no-store'}),b=await r.arrayBuffer(),t1=performance.now();if(!r.ok)throw Error('asset '+name);
    const image=await createImageBitmap(new Blob([b],{type:name.endsWith('.webp')?'image/webp':'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t2=performance.now();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const g=c.getContext('2d',{alpha:false});g.drawImage(image,0,0);const raw=g.getImageData(0,0,c.width,c.height).data,t3=performance.now();image.close();
    rows.push({name,bytes:b.byteLength,fileSHA:await digest(b),rgbaSHA:await digest(raw),dimensions:[c.width,c.height],fetchMs:t1-t0,decodeMs:t2-t1,drawReadMs:t3-t2});
   }return {dpr:devicePixelRatio,ua:navigator.userAgent,rows};
  },[...assets.keys()]);report.profiles.push(result);save();await ctx.close();
 }
 report.gates={sourceExact:true,allPixelExact:report.profiles.length===2&&report.profiles.every(p=>p.rows.length===3&&p.rows.every(x=>x.rgbaSHA===RAW&&x.dimensions[0]===2048&&x.dimensions[1]===2048&&report.variants.some(v=>v.name===x.name&&v.bytes===x.bytes&&v.sha256===x.fileSHA))),sizeReduced:report.variants.slice(1).every(x=>x.bytes<report.variants[0].bytes)};
 report.status=Object.values(report.gates).every(Boolean)?'LOSSLESS_BROWSER_DECODE_PASS_NOT_DEVICE_OR_RUNTIME_RELEASE':'HOLD';save();console.log(JSON.stringify(report));if(report.status==='HOLD')process.exitCode=1;
}catch(e){report.error=e.stack;report.status='HOLD';save();console.error(e.stack);process.exitCode=1}
finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}})();
