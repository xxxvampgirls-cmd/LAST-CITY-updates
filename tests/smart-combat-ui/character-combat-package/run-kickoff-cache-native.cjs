// Actual current .11.6 committed arena. Generate/replay exact canonical cache for this real integrated package.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-kickoff-cache-native.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-smart-ui-economy-icons');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const committed=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(root,route))]));
function verifyInputs(){for(const [route,b] of committed){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,routes:cfg.routes}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'Real ten-second foreground kickoff and canonical local terrain replay; same browser context and two pages; no physical phone FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;const generated=new Map();
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.routePins=cfg.routes;report.provenance=cfg.provenance;report.integratedHead=git("rev-parse","HEAD").trim();report.integratedTree=git("rev-parse","HEAD^{tree}").trim();
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(generated.has(rel)){const b=generated.get(rel);report.generatedServes??={};report.generatedServes[rel]=(report.generatedServes[rel]||0)+1;res.writeHead(200,{'Content-Type':rel.endsWith('.json')?'application/json':'image/png','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={override:false,blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
 const {captureClassic}=await import('./capture-classic.mjs');const deviceContext=await browser.newContext({viewport:{width:832,height:384},deviceScaleFactor:report.requestedBrowserProfile.dpr,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 async function boot(flag,id){
 p=await deviceContext.newPage();
 const pending=new Set(),blocked=new Set();
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 p.on('request',r=>{if(r.url().startsWith(origin+'/')&&!media.test(r.url()))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(r.url().startsWith(origin+'/')&&!media.test(r.url())&&!blocked.has(r.url())&&!r.failure()?.errorText.includes('ERR_ABORTED'))report.errors.push('local-request:'+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400&&!media.test(r.url()))report.errors.push('local-http:'+r.status()+' '+r.url())});
 await p.route('**/*',async r=>{const u=r.request().url();if(media.test(u)){blocked.add(u);report.blockedMedia.push(u);return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();
 const pin=cfg.external[u];if(!pin){blocked.add(u);report.blockedExternal.push(u);return r.abort('blockedbyclient')}
 try{const externalStart=performance.now();const response=await r.fetch({timeout:90000}),body=await response.body();report.externalTiming.push({url:u,elapsedMs:performance.now()-externalStart,bytes:body.length});assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:3,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});

 const target=url+'&'+flag+'=1';await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').tap();
 await p.evaluate(()=>{
  const q=window.__lcNativeKickoffWitness={samples:[],end:null,error:null};let previous=null;
  function probe(now){try{
   const loaded=typeof inMatch!=='undefined'&&inMatch&&active3D&&!assetLoading&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden;
   if(loaded&&kickoffActive()){
    const row={now,elapsed:kickoff.elapsed,time,accumulator,speed:Number($('speed').value),eligible:!document.hidden&&!paused&&!menuOpen&&!exitOpen&&!rotateBlocked,wallEnabled:kickoffWallClockOn,dt:previous===null?null:now-previous};
    q.samples.push(row);previous=now;
   }else if(loaded&&q.samples.length&&!q.end){q.end={now,time,active:kickoffActive(),dt:now-previous,wallEnabled:kickoffWallClockOn};return;}
  }catch(e){q.error=String(e.message||e);return;}requestAnimationFrame(probe);}
  requestAnimationFrame(probe);
 });
 const start=Date.now();await p.locator('#lobby [data-action="play"]:visible').first().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 const readyMs=Date.now()-start;
 const observed=await p.evaluate(()=>{const n=window.naturePreviewInspect?.()?.status,t=window.__lcMobileTerrainTiming,nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);const a=window.premiumArchitectureInspect?.(),v=window.natureVertexUploadInspect?.();return {lab:CLASSIC_LAB_BUILD,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,quality:classicHUD.quality,terrain:n?.startupDetail??null,timing:t??null,nav,world:{architecture:a?.groups.map(g=>[g.key,g.items.length,g.actualUVLength,g.expectedUVLength]),nature:v?.groups.map(g=>[g.key,g.items.length,g.witness]),surface:a?.surface?.active},factory:window.premiumEffectFactoryInspect?.()?.enabled??false,profile:{hero:player.i,side,map:idx,initialBases:bases.map(b=>b.hp),speed:Number($('speed').value),kickoff:kickoffActive()}}});
 const witness=await p.evaluate(()=>window.__lcNativeKickoffWitness);
 const rows=witness?.samples??[],first=rows[0],end=witness?.end;
 const anchor=first?first.now-first.elapsed*1000:null,elapsed=end&&anchor!==null?end.now-anchor:null,maxGap=Math.max(0,...rows.map(r=>r.dt||0),end?.dt||0);
 const clock={samples:rows,end,error:witness?.error,elapsedWallMs:elapsed,maxFrameGapMs:maxGap,allZero:rows.every(r=>r.time===0&&r.accumulator===0),allEligible:rows.every(r=>r.eligible&&r.wallEnabled&&r.speed===1),countdownTen:rows.length>=2&&end?.active===false&&end?.wallEnabled===true&&Number.isFinite(elapsed)&&elapsed>=9500&&elapsed<=10500+maxGap,monotonic:rows.every((r,i)=>i===0||r.elapsed>=rows[i-1].elapsed&&r.elapsed<10)};
 const r={id,readyMs,...observed,clock};report.cycles.push(r);save();
 if(!r.terrain)throw Error('actual terrain startup detail missing');
 assert.equal(r.lab,'046.11.6');assert.equal(r.rigs,10);assert.equal(r.backend,'WebGL');assert.equal(r.quality,'Ultra');assert.equal(r.factory,true);
 return r;
 }
 report.status='LOADING';save();const A=await boot('terrainLocalCache','A-local-miss');
 await p.waitForFunction(()=>['saved','unavailable'].includes(window.naturePreviewInspect?.()?.status?.startupDetail?.localCacheSaveStatus),null,{timeout:30000});
 A.persisted=await p.evaluate(async()=>{const status=window.naturePreviewInspect().status.startupDetail,record=await new Promise((resolve,reject)=>{const q=indexedDB.open('last-city-terrain-prebake-v1',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('canonical','readonly'),r=tx.objectStore('canonical').get('active');r.onerror=()=>{db.close();reject(r.error)};r.onsuccess=()=>{const v=r.result;db.close();resolve(v?{identitySHA:v.identitySHA,rgbaSHA:v.rgbaSHA,paintSHA:v.paintSHA,bytes:v.rgba.byteLength}:null)}}});return {status:status.localCacheSaveStatus,record}});
 A.frame=await captureClassic(p,output,'local-cache-A',{source:'worker'},report.integratedHead);save();await p.close();
 const B=await boot('terrainLocalCache','B-local-hit');B.frame=await captureClassic(p,output,'local-cache-B',{source:'local-canonical'},report.integratedHead);
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),a=A.terrain,b=B.terrain;
 const exactRoutes=Object.entries(cfg.routes).every(([route,pin])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const nativeFrames=[A,B].every(x=>x.frame?.native&&sha(fs.readFileSync(path.join(output,x.frame.name)))===x.frame.sha256);
 const sourceGround=a.paintCanvasCallMs+a.groundBakeAwaitMs,localGround=b.paintCanvasCallMs+b.groundBakeAwaitMs+b.prebakeCheckMs;
 report.comparison={aReadyMs:A.readyMs,bReadyMs:B.readyMs,aGroundMs:sourceGround,bGroundWithCheckMs:localGround,stageDeltaMs:sourceGround-localGround,readyDeltaMs:A.readyMs-B.readyMs,scope:'same-context repeat, warm browser resources can contribute to ready delta; actual exact authoritative terrain pixels/paint and identical nav; separate source stage and actual foreground kickoff',aPostPrepareMs:A.timing?.postPrepareMs,bPostPrepareMs:B.timing?.postPrepareMs,aKickoffWallMs:A.clock.elapsedWallMs,bKickoffWallMs:B.clock.elapsedWallMs};
 report.gates={exactRoutes,exactExternal,pageAndRoutesNoError:!report.errors.length,nativeFrames,coldWorker:a.localCacheReject==='local cache miss'&&a.groundBake?.applied===true&&!a.groundBake?.localPrebake,persisted:A.persisted?.status==='saved'&&A.persisted.record?.identitySHA===a.prebakeIdentity&&A.persisted.record?.bytes===2048*2048*4,actualLocalReplay:b.groundBake?.localPrebake===true&&b.groundBake?.identitySHA===A.persisted.record?.identitySHA&&b.groundBake?.rgbaSHA===A.persisted.record?.rgbaSHA,worldAndNav:equal(A.world,B.world)&&equal(A.nav,B.nav)&&A.nav.length===841,gameProfile:equal(A.profile,B.profile)&&A.rigs===10&&B.rigs===10&&A.profile.speed===1&&B.profile.speed===1&&!A.profile.kickoff&&!B.profile.kickoff,noOverrides:Object.values(report.sourceRows).every(r=>r.override===false),stageGain:localGround<sourceGround,exactTenSecondKickoff:[A,B].every(r=>!r.clock.error&&r.clock.countdownTen&&r.clock.allZero&&r.clock.allEligible&&r.clock.monotonic),strictReady90s:B.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'LOCAL_CACHE_NATIVE_PASS_ART_DEVICE_PENDING':'HOLD';save();console.log(JSON.stringify(report.gates),JSON.stringify(report.comparison));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
