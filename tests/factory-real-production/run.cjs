// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||'qa-mobile-terrain-published-evidence');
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
const report={scope:'personal immutable .11.5 published runtime, no local source overrides, no physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 const origin='https://8cc6c298.last-city-classic.pages.dev',url=origin+'/?'+cfg.query;report.url=url;report.publishedCommit='99845dc9666a31d954f2be2e3f982bb8c36d181b';
 for(const [route,[file,digest]] of Object.entries(routes)){assert.equal(sha(fs.readFileSync(path.join(root,route))),digest,'exact repo published file '+route);const r=await fetch(origin+'/'+route,{cache:'no-store',redirect:'error'});assert.equal(r.status,200);const b=Buffer.from(await r.arrayBuffer());assert.equal(sha(b),digest,'exact immutable published '+route);report.sourceRows['/'+route]={published:true,sha256:digest,bytes:b.length,served:1};}save();
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const pending=new Set(),blocked=new Set(),routeChecks=[],seenActual=new Set();
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 p.on('request',r=>{if(r.url().startsWith(origin+'/')&&!media.test(r.url()))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(r.url().startsWith(origin+'/')&&!media.test(r.url())&&!blocked.has(r.url())&&!r.failure()?.errorText.includes('ERR_ABORTED'))report.errors.push('local-request:'+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(!r.url().startsWith(origin+'/'))return;const u=new URL(r.url()),rel=u.pathname==='/'?'index.html':u.pathname.slice(1);if(r.status()>=400&&!media.test(r.url()))report.errors.push('published-http:'+r.status()+' '+u.pathname);if(Object.hasOwn(routes,rel)){routeChecks.push((async()=>{try{assert.equal(r.status(),200);const b=await r.body();assert.equal(sha(b),routes[rel][1]);seenActual.add(rel)}catch(e){report.errors.push('runtime route '+rel+':'+e.message)}})())}});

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
 assert.ok(await p.getByText('При необходимости: RGBA (4 части)',{exact:true}).isVisible());report.partialExportControlVisible=true;
 const {captureClassic}=await import('./capture-classic.mjs');
 report.realFrames=[await captureClassic(p,output,'mobile-preview-native-overhead',{scenario:'MOBILE_CAPTURE_UI_NATIVE',source:'immutable published 99845dc'},cfg.base)];save();
 await Promise.all(routeChecks);report.actualRouteNames=[...seenActual].sort();report.gates={actualGame:report.ready?.valid===true&&report.ready?.rigs===10,canonicalCapture:!!report.terrainMeta?.rgbaSHA&&report.nature?.prebakeCaptureReady===true,actualMetadataDownload:!!report.metadataDownload,rawPartControl:report.partialExportControlVisible===true,actualFrame:report.realFrames?.length===1,exactRoutes:Object.keys(routes).every(n=>seenActual.has(n)&&report.sourceRows['/'+n]?.published===true),strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'MOBILE_DIAGNOSTIC_NATIVE_PASS':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
