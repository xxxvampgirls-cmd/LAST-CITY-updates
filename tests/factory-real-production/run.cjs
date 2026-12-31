// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||'qa-real-production-prebake-match-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes={
  "terrain-prebake.mjs": ["terrain-prebake.mjs","4a52e42feabb24e5a17b07d687f4e325b8313730969f672e1c59681e3ba5685e"],
  "nature-ground-loader.mjs": ["nature-ground-loader.candidate.mjs","930c590ff1e074e68cc430d9d9e34224ef0d23d2943aae17d5e504f078f888e1"],
  "east-lantern-approach.mjs": ["east-lantern-approach.mjs","f6110c2fc02ea13ac034d5fc3e06791ac0fd9acd8f68316eba6ca94130698084"],
  "east-switch.mjs": ["east-switch.mjs","20768b84b110b000a4e7b3866214b9b0879ded9dcf9393b42adc9a100c3c6526"],
  "nature-night-garden-east.mjs": ["nature-night-garden-east.mjs","81a6a518e2a90973f0c00514367587a2b0551117cc3ec5ccf737d0a6f57b5cf5"],
  "pine-switch.mjs": ["pine-switch.mjs","e1f0675234261526f03f96c151d1e8151fa9ce48bad713a0ce62551e406a2c9b"],
  "pine-material.mjs": ["pine-material.mjs","1e936903d91e746055d0ff1cee9dcd38eaf5049b80297c10a0f17c68f81a7a29"],
  "villa-roof-glow.mjs": ["villa-roof-glow.mjs","405acb6bbef369f751d2866e2c07e3472fe414fa44b1c21911f15214d60b334d"],
  "index.html": ["index.combined.html","fd3fa73a165cc100b235ec78f11095820914b56b9e6d3a168138a7250e69f258"],
  "babylon-engine.mjs": ["engine.combined.mjs","32d4f62bda819ccaa23c1e5fb6841adc3388b28db9cde7683a6e0840a58a798f"],
  "startup-trace.mjs": ["startup-trace.mjs","1a3d4db4abb94f07bc0888f91e6596af99a52648583ef18f48d8e0286f5a814a"],
  "classic-world.mjs": ["classic-world.combined.mjs","bb056618f81b2f9a340ac1df74d77811798a9e1d1cb91d0cc9701a971a147336"],
  "reactor-approach.mjs": ["reactor-approach.mjs","3ced7c70836abb8d61979fb10372d4b838a29dd6391abef378f5a9dd22821d18"],
  "merchant-finish.mjs": ["merchant-finish.mjs","6e9dfe7ae5cbe568b7746f277c5c9562fbb7b5495056c5d59450ecfe34edba55"],
  "classic-frame-bench.mjs": ["frame-bench.candidate.mjs","7d0f5b9dd5bb1d53d78f67769f623b0ff097572254a5397e92d790b90f0fc25c"],
  "render-category-probe.mjs": ["render-category-probe.candidate.mjs","99edd25d02867528f67d2ddb27c0e5f2afb21a0babf20d3ac867000e1bb3c2ac"],
  "atmosphere.mjs": ["atmosphere.candidate.mjs","5abb5607ded5a11c9bf714a97a576d330f233d4fc7d4393af6c0217b5fe5297f"],
  "premium-effect-factory.mjs": ["premium-effect-factory.qa.mjs","8014473df9918d08d780092280f29a922ddb1217e49274b9b1a5cecefb0de5fa"],
  "effect-visuals-catalog.mjs": ["effect-visuals-catalog.mjs","0f2025efde408377e6b3daa51385ec2891c2403c0cad7448ac4e8f73f5ebd690"],
  "projectile-adapter.mjs": ["projectile-adapter.mjs","f82863d269ffc825567df32f32288ce812335286c5ac3fe31513543df566af5b"],
  "classic-weapon-kit.mjs": ["classic-weapon-kit-premium-factory.candidate.mjs","4845cec14a4892225a18560f302efd4e93e97bbbfe150a7ad9a627318381dd48"],
  "classic-combat.mjs": ["classic-combat.mjs","561074554197ed2b3a2a0bec34638855d7978e1568979846b684126da6c156e6"],
  "minion-texture.mjs": ["minion-texture.candidate.mjs","709719968003d153c09b1edfb62f7c80e4258bf372e1b2daf9cfd70d8c350c9b"],
  "minion-ceramic-palette.mjs": ["minion-ceramic-palette.mjs","b164b90759f2351114cf56c740793b8bb5b7d861b936709d5e769208931c3963"]
};
for(const [route,[file,digest]] of Object.entries(routes)){assert.equal(sha(fs.readFileSync(path.join(__dirname,file))),digest,'exact local override pin '+route);}
if(process.argv.includes('--verify-routes')){console.log('All exact override route hashes verified: '+Object.keys(routes).length);process.exit(0);}
const prepDir=path.resolve(process.env.QA_TERRAIN_ARTIFACT||'qa-terrain-canonical-compiled');
const prepManifest=JSON.parse(fs.readFileSync(path.join(prepDir,'sakura-ultra2048.json'),'utf8'));
assert.equal(prepManifest.identitySHA,'70d5e5eb7cac1c69a918eac270daf45be748f1f6efaf05251bc7c6cbed21ad74');
assert.equal(prepManifest.rgbaSHA,'9bef4f75fa8f5f285b27b43c9ad5f9994082daa4fecd6dce816aef1844fa1d11');
assert.equal(prepManifest.fixtureOnly,false);
const preparedFiles=new Map(['sakura-ultra2048.json','sakura-ultra2048.png'].map(name=>['terrain-prebake/'+name,fs.readFileSync(path.join(prepDir,name))]));
assert.equal(sha(preparedFiles.get('terrain-prebake/sakura-ultra2048.png')),prepManifest.pngSHA);
assert.equal(preparedFiles.get('terrain-prebake/sakura-ultra2048.png').length,prepManifest.pngBytes);
const {chromium}=require('playwright-core');
fs.mkdirSync(output,{recursive:true});
const report={scope:'existing .11.4 canonical terrain consumer full natural gameplay regression; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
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
  if(preparedFiles.has(rel)){const body=preparedFiles.get(rel),key=name+u.search;report.sourceRows[key]={compiledCanonical:true,sha256:sha(body),bytes:body.length,served:(report.sourceRows[key]?.served||0)+1};res.writeHead(200,{'Content-Type':rel.endsWith('.png')?'image/png':'application/json','Content-Length':body.length,'Cache-Control':'no-store'});res.end(body);return;}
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
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,factory:window.premiumEffectFactoryInspect?.()}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.4'&&report.ready.hero===0&&report.ready.side===0&&report.ready.rigs===10&&report.ready.factory?.ready&&!report.ready.factory.enabled);save();
 // P0: preserve genuine wall timings before any camera or QA toggles.
 report.startup=await p.evaluate(()=>{
  const match=window.__lcStartupMatch,engine=window.__lcStartupEngine,ns=window.naturePreviewInspect?.()?.status,world=ns?.startupDetail,worker=ns?.worker;
  const resources=performance.getEntriesByType('resource').filter(r=>match&&r.responseEnd>=match.start&&r.startTime<=match.end&&!/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i.test(r.name)).map(r=>{let name='unknown';try{const u=new URL(r.name);name=u.protocol==='blob:'?'[blob]':u.pathname.slice(-180)}catch{}return {name,start:r.startTime,end:r.responseEnd,responseStart:r.responseStart,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,decodedBodySize:r.decodedBodySize}});
  return {match,engine,world,worker,resources:resources.slice(0,2048),resourceCount:resources.length,now:performance.now()};
 });report.startup.serverRouteTiming={clock:'Node monotonic request receipt to response finish; not browser transfer/decode nor GPU time',rows:report.routeTiming.slice(),external:report.externalTiming.slice()};save();
 report.prebakeConsumer={identitySHA:prepManifest.identitySHA,rgbaSHA:prepManifest.rgbaSHA,pngSHA:prepManifest.pngSHA,pngBytes:prepManifest.pngBytes,native:report.startup?.world?.groundBake,baselineReadyMs:187057,baselineNatureMs:69198.3,baselineGroundBakeMs:55244.9};
 const {captureClassic}=await import('./capture-classic.mjs');
 // Native rendered current player/camera; no teleport or synthetic screenshot.
 try{report.realFrames=[await captureClassic(p,output,'prebake-native-overhead',{scenario:'PREBAKE_NATIVE_REAL_READY',source:'canonical'},cfg.base)];}catch(e){report.frameError=e.message}
 // The new texture consumer already passed strict startup; this distinct run proves full gameplay with the consumer active.
 report.navigation=await p.evaluate(()=>{const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),inCover({x,y})]);return {radius:heroRadius(player),count:nav.length,nav};});
 if(report.startup?.world?.groundBake?.staticPrebake===true){
   await p.evaluate(()=>{if(!setPremiumEffectFactory(true))throw Error('factory disabled');window.setPremiumRecallAccentPreview?.(false);window.setPremiumContactAccentPreview?.(false);window.setPremiumSakuraBloomPreview?.(false);});
   const {captureNaturalMatch}=await import('./capture-natural-match.mjs');
   report.match=await captureNaturalMatch(p,output,cfg.base,captureClassic,{maxCombatShots:8,observeContacts:false,observePriorFx:false,onProgress:async ({rows,shots})=>{report.match={rows,shots,complete:false};save()}});
 }else report.match={complete:false,reason:'prebake exact identity not accepted; no redundant match'};
 report.gates={fullMatch:report.match?.complete===true,navProbe:report.navigation?.count===841,startupTrace:report.startup?.engine?.status==='complete'&&report.startup?.match?.status==='complete',prebakeUsed:report.startup?.world?.groundBake?.staticPrebake===true&&report.startup?.world?.groundBake?.identitySHA===prepManifest.identitySHA&&report.startup?.world?.groundBake?.rgbaSHA===prepManifest.rgbaSHA&&report.startup?.world?.groundBake?.pngSHA===prepManifest.pngSHA,exactRoutes:Object.keys(routes).every(n=>Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/'+n)&&v.override&&v.served>0)),actualFrame:report.realFrames?.length===1,strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
