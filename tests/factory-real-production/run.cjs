// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||'qa-mobile-terrain-preview-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes={
  "index.html": [
    "index.candidate.html",
    "beeae776fd27061d819fbc41ed6fea9ef2dd744d9cef875ee85f65e85cfef930"
  ],
  "classic-world.mjs": [
    "classic-world.candidate.mjs",
    "fc6a6a5ec834a3bf0bd9b061f084d89c70ab9da2651476cca6bd7ae194052715"
  ],
  "classic-frame-bench.mjs": [
    "frame-bench.candidate.mjs",
    "97933fce6ec6af783a4864241d81521f2dac2cc635d251f15dae237b1548f352"
  ],
  "nature-ground-loader.mjs": [
    "nature-ground-loader.capture.mjs",
    "930c590ff1e074e68cc430d9d9e34224ef0d23d2943aae17d5e504f078f888e1"
  ],
  "terrain-prebake.mjs": [
    "terrain-prebake.mjs",
    "4a52e42feabb24e5a17b07d687f4e325b8313730969f672e1c59681e3ba5685e"
  ],
  "terrain-device-export.mjs": [
    "terrain-device-export.mjs",
    "f47cd597b371d5b1468409b3a605ef023bef8c4dd4b47287e731fffd605b232d"
  ]
};
for(const [route,[file,digest]] of Object.entries(routes)){assert.equal(sha(fs.readFileSync(path.join(__dirname,file))),digest,'exact local override pin '+route);}
if(process.argv.includes('--verify-routes')){console.log('All exact override route hashes verified: '+Object.keys(routes).length);process.exit(0);}
const {chromium}=require('playwright-core');
fs.mkdirSync(output,{recursive:true});
const report={scope:'personal .11.5 mobile terrain capture and explicit download UI validation; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 assert.equal(sha(fs.readFileSync(path.join(root,'index.html'))),cfg.indexSha256);
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(Object.hasOwn(routes,rel)){const [file,digest]=routes[rel],b=fs.readFileSync(path.join(__dirname,file));assert.equal(sha(b),digest);const k=name+u.search;report.sourceRows[k]={override:true,sha256:digest,bytes:b.length,served:(report.sourceRows[k]?.served||0)+1};res.writeHead(200,{'Content-Type':rel==='index.html'?'text/html;charset=utf-8':'text/javascript','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const pending=new Set(),blocked=new Set();
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 p.on('request',r=>{if(r.url().startsWith(origin+'/')&&!media.test(r.url()))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(r.url().startsWith(origin+'/')&&!media.test(r.url())&&!blocked.has(r.url())&&!r.failure()?.errorText.includes('ERR_ABORTED'))report.errors.push('local-request:'+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400&&!media.test(r.url()))report.errors.push('local-http:'+r.status()+' '+r.url())});
 await p.route('**/*',async r=>{const u=r.request().url();if(media.test(u)){blocked.add(u);report.blockedMedia.push(u);return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();
 const pin=cfg.external[u];if(!pin){blocked.add(u);report.blockedExternal.push(u);return r.abort('blockedbyclient')}
 try{const externalStart=performance.now();const response=await r.fetch({timeout:90000}),body=await response.body();report.externalTiming.push({url:u,elapsedMs:performance.now()-externalStart,bytes:body.length});assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,factory:window.premiumEffectFactoryInspect?.()}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.5'&&report.ready.hero===0&&report.ready.side===0&&report.ready.rigs===10);save();
 report.terrainMeta=await p.evaluate(()=>window.__lcTerrainPrebakeCapture?.meta?.()??null);
 report.mobileTiming=await p.evaluate(()=>window.__lcMobileTerrainTiming??null);
 report.nature=await p.evaluate(()=>window.naturePreviewInspect?.()?.status?.startupDetail??null);save();
 if(!report.terrainMeta)throw Error('actual canonical metadata unavailable '+JSON.stringify(report.nature));
 assert.equal(report.terrainMeta.W,2048);assert.equal(report.terrainMeta.H,2048);assert.equal(sha(Buffer.from(report.terrainMeta.identityCanonical)),report.terrainMeta.identitySHA);
 const metaButton=p.getByRole('button',{name:'Текстура: метаданные'});await metaButton.waitFor({state:'visible',timeout:20000});
 const [download]=await Promise.all([p.waitForEvent('download',{timeout:20000}),metaButton.click()]);const mp=path.join(output,'mobile-terrain-metadata.json');await download.saveAs(mp);const meta=JSON.parse(fs.readFileSync(mp,'utf8'));assert.deepEqual(meta,report.terrainMeta);
 report.metadataDownload={name:download.suggestedFilename(),bytes:fs.statSync(mp).size,sha256:sha(fs.readFileSync(mp))};
 await p.getByText('При необходимости: RGBA (4 части)',{exact:true}).click();const [part]=await Promise.all([p.waitForEvent('download',{timeout:20000}),p.getByRole('button',{name:'Часть 1',exact:true}).click()]);const pp=path.join(output,'mobile-terrain-part1.bin');await part.saveAs(pp);const bytes=fs.readFileSync(pp);assert.equal(bytes.length,4*1024*1024);
 const verifyPart=await p.evaluate(async()=>{const raw=new Uint8Array(4*1024*1024);for(let p=0;p<raw.length;p+=196608){const s=atob(window.__lcTerrainPrebakeCapture.chunk(p,Math.min(196608,raw.length-p)));for(let i=0;i<s.length;i++)raw[p+i]=s.charCodeAt(i)}return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('')});
 assert.equal(sha(bytes),verifyPart);
 report.rawPartDownload={name:part.suggestedFilename(),bytes:bytes.length,sha256:verifyPart};
 const {captureClassic}=await import('./capture-classic.mjs');
 report.realFrames=[await captureClassic(p,output,'mobile-preview-native-overhead',{scenario:'MOBILE_CAPTURE_UI_NATIVE',source:'original terrain'},cfg.base)];save();
 report.gates={actualGame:report.ready?.valid===true&&report.ready?.rigs===10,canonicalCapture:!!report.terrainMeta?.rgbaSHA&&report.nature?.prebakeCaptureReady===true,actualMetadataDownload:!!report.metadataDownload,actualPartDownload:report.rawPartDownload?.bytes===4194304,actualFrame:report.realFrames?.length===1,exactRoutes:Object.keys(routes).every(n=>Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/'+n)&&v.override&&v.served>0)),strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'MOBILE_DIAGNOSTIC_NATIVE_PASS':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
