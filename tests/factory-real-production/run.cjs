// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||'qa-real-production-contact-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes={
  "nature-ground-loader.mjs": ["nature-ground-loader.candidate.mjs","422f06a83dde07f9326a79e129cab78949e19186dd8b3d599bb2d743b5fc1642"],
  "east-lantern-approach.mjs": ["east-lantern-approach.mjs","f6110c2fc02ea13ac034d5fc3e06791ac0fd9acd8f68316eba6ca94130698084"],
  "east-switch.mjs": ["east-switch.mjs","20768b84b110b000a4e7b3866214b9b0879ded9dcf9393b42adc9a100c3c6526"],
  "nature-night-garden-east.mjs": ["nature-night-garden-east.mjs","81a6a518e2a90973f0c00514367587a2b0551117cc3ec5ccf737d0a6f57b5cf5"],
  "pine-switch.mjs": ["pine-switch.mjs","e1f0675234261526f03f96c151d1e8151fa9ce48bad713a0ce62551e406a2c9b"],
  "pine-material.mjs": ["pine-material.mjs","1e936903d91e746055d0ff1cee9dcd38eaf5049b80297c10a0f17c68f81a7a29"],
  "villa-roof-glow.mjs": ["villa-roof-glow.mjs","405acb6bbef369f751d2866e2c07e3472fe414fa44b1c21911f15214d60b334d"],
  "index.html": [
    "index.combined.html",
    "fd3fa73a165cc100b235ec78f11095820914b56b9e6d3a168138a7250e69f258"
  ],
  "babylon-engine.mjs": [
    "engine.combined.mjs",
    "32d4f62bda819ccaa23c1e5fb6841adc3388b28db9cde7683a6e0840a58a798f"
  ],
  "startup-trace.mjs": [
    "startup-trace.mjs",
    "1a3d4db4abb94f07bc0888f91e6596af99a52648583ef18f48d8e0286f5a814a"
  ],
  "classic-world.mjs": [
    "classic-world.combined.mjs",
    "d04015936ccb233d57ce4316d7f60393746bc900235a1fda941044daefae79f7"
  ],
  "reactor-approach.mjs": [
    "reactor-approach.mjs",
    "3ced7c70836abb8d61979fb10372d4b838a29dd6391abef378f5a9dd22821d18"
  ],
  "merchant-finish.mjs": [
    "merchant-finish.mjs",
    "6e9dfe7ae5cbe568b7746f277c5c9562fbb7b5495056c5d59450ecfe34edba55"
  ],
  "classic-frame-bench.mjs": [
    "frame-bench.candidate.mjs",
    "7d0f5b9dd5bb1d53d78f67769f623b0ff097572254a5397e92d790b90f0fc25c"
  ],
  "render-category-probe.mjs": [
    "render-category-probe.candidate.mjs",
    "99edd25d02867528f67d2ddb27c0e5f2afb21a0babf20d3ac867000e1bb3c2ac"
  ],
  "atmosphere.mjs": [
    "atmosphere.candidate.mjs",
    "979a8a8d6f340752b2515b1a93765adcb3aeba8c4858ea314e8c080753c6abb2"
  ],
  "premium-effect-factory.mjs": [
    "premium-effect-factory.qa.mjs",
    "32d8929da170b168578983957da2d48c36a1154361ea7dcec355ce6206d352c7"
  ],
  "effect-visuals-catalog.mjs": [
    "effect-visuals-catalog.mjs",
    "0f2025efde408377e6b3daa51385ec2891c2403c0cad7448ac4e8f73f5ebd690"
  ],
  "projectile-adapter.mjs": [
    "projectile-adapter.mjs",
    "f82863d269ffc825567df32f32288ce812335286c5ac3fe31513543df566af5b"
  ],
  "classic-weapon-kit.mjs": [
    "classic-weapon-kit-premium-factory.candidate.mjs",
    "4845cec14a4892225a18560f302efd4e93e97bbbfe150a7ad9a627318381dd48"
  ],
  "classic-combat.mjs": [
    "classic-combat.mjs",
    "2c41dd0042344e3084b9e313665f1f338765a08097c5f642e2a51b7a9858519b"
  ],
  "minion-texture.mjs": [
    "minion-texture.candidate.mjs",
    "709719968003d153c09b1edfb62f7c80e4258bf372e1b2daf9cfd70d8c350c9b"
  ],
  "minion-ceramic-palette.mjs": [
    "minion-ceramic-palette.mjs",
    "b164b90759f2351114cf56c740793b8bb5b7d861b936709d5e769208931c3963"
  ]
};
fs.mkdirSync(output,{recursive:true});
const report={scope:'existing .11.4 next changed-source P0/lantern/contact full natural match; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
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
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,factory:window.premiumEffectFactoryInspect?.()}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.4'&&report.ready.hero===1&&report.ready.side===0&&report.ready.rigs===10&&report.ready.factory?.ready&&!report.ready.factory.enabled);save();
 // P0: preserve genuine wall timings before any camera or QA toggles.
 report.startup=await p.evaluate(()=>{
  const match=window.__lcStartupMatch,engine=window.__lcStartupEngine,ns=window.naturePreviewInspect?.()?.status,world=ns?.startupDetail,worker=ns?.worker;
  const resources=performance.getEntriesByType('resource').filter(r=>match&&r.responseEnd>=match.start&&r.startTime<=match.end&&!/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i.test(r.name)).map(r=>{let name='unknown';try{const u=new URL(r.name);name=u.protocol==='blob:'?'[blob]':u.pathname.slice(-180)}catch{}return {name,start:r.startTime,end:r.responseEnd,responseStart:r.responseStart,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,decodedBodySize:r.decodedBodySize}});
  return {match,engine,world,worker,resources:resources.slice(0,2048),resourceCount:resources.length,now:performance.now()};
 });report.startup.serverRouteTiming={clock:'Node monotonic request receipt to response finish; not browser transfer/decode nor GPU time',rows:report.routeTiming.slice(),external:report.externalTiming.slice()};save();
 // After measured readiness: compare new early atlas and original default-context late sampling using same captured source bytes; audit not counted as readiness.
 const priorSchedule=await p.evaluate(()=>{const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s});
 try{report.groundOrderAudit=await p.evaluate(async()=>typeof window.__lcGroundOrderAudit==='function'?await window.__lcGroundOrderAudit():{ok:false,reason:'early audited source unavailable'});}catch(e){report.groundOrderAudit={ok:false,reason:e.message};}
 finally{await p.evaluate(s=>{paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},priorSchedule)}save();
 const {captureClassic}=await import('./capture-classic.contact.mjs'),{captureWestCheckpoints}=await import('./capture-west-checkpoints.mjs');
 // Keep the already verified five existing factory profiles active for full match.
 // The independent changed recall profile has its own exact controlled test; do
 // not include it silently in this match before that acceptance.
 await p.evaluate(()=>{if(!setPremiumEffectFactory(true))throw Error('factory disabled');window.setPremiumRecallAccentPreview?.(false)});
 report.visual=[];
 const poseFor=async(target,id,distances=[120,145,175,210,95,240])=>{
   const q=await p.evaluate(({target,id,distances})=>{
     for(const distance of distances)for(let k=0;k<32;k++){const a=k*Math.PI/16,x=target.x-Math.cos(a)*distance,y=target.y-Math.sin(a)*distance;if(x<30||y<30||x>2970||y>2970||!free(x,y,heroRadius(player))||inCover({x,y}))continue;return {id,x,y,yaw:a,pitch:8,zoom:.78,target,legal:true}}
     return null;
   },{target,id,distances});return q;
 };
 const settle=async page=>page.evaluate(async()=>{const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);await new Promise((ok,fail)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);fail(Error('settle timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=4&&scene.isReady()){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);ok()}})})});
 const configs=[{name:'east',targets:[{x:2474.23828125,y:2544.609375}],distances:[125,150,180,210],switchName:'eastLanternApproachSwitch',inspect:'east'}];
 for(const config of configs){
   const entry={name:config.name,status:'HOLD',sites:[],frames:[],switchRows:[],errors:[]};report.visual.push(entry);
   try{
     const initial=await p.evaluate(({switchName,inspect})=>{if(typeof window[switchName]!=='function')return null;const w=window.eastLanternApproachSwitchInspect?.();const a=window[switchName](false);return {w,a}},config);
     entry.initial=initial;if(!config.targets.length)throw Error('actual live ally minion absent');if(!initial||initial.a===false)throw Error('exact runtime candidate unavailable');
     for(let i=0;i<config.targets.length;i++){const site=await poseFor(config.targets[i],config.name+'-'+i,config.distances);if(!site)throw Error('legal source pose unavailable');entry.sites.push(site)}
     const lanes=[['A',false],['B',true],['A2',false]].map(([id,on])=>({id,apply:async page=>{const q=await page.evaluate(({switchName,on,inspect})=>{const ok=window[switchName](on);const report=window.eastLanternApproachSwitchInspect?.();return {ok,report}}, {switchName:config.switchName,on,inspect:config.inspect});if(q.ok===false||!q.ok)throw Error('candidate switch rejected');entry.switchRows.push({id,on,...q});await settle(page)}}));
     entry.frames=await captureWestCheckpoints(p,output,cfg.base,captureClassic,{sites:entry.sites,lanes,phases:[['day',150],['night',390]],modes:[false,true]});
     entry.groups=[];const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);for(let i=0;i<entry.frames.length;i+=3){const[a,b,c]=entry.frames.slice(i,i+3);entry.groups.push({site:a.site,phase:a.phase,mode:a.camera.mode,view:eq(a.camera,b.camera)&&eq(b.camera,c.camera),authority:eq(a.actor,b.actor)&&eq(b.actor,c.actor)&&a.time===b.time&&b.time===c.time,resources:eq(a.resolution,b.resolution)&&eq(b.resolution,c.resolution)&&a.draws===b.draws&&b.draws===c.draws&&a.indices===b.indices&&b.indices===c.indices&&a.light.lights.length===b.light.lights.length&&b.light.lights.length===c.light.lights.length,draws:[a.draws,b.draws,c.draws],indices:[a.indices,b.indices,c.indices],different:a.sha256!==b.sha256,restored:a.sha256===c.sha256});}
     entry.status=entry.frames.length===entry.sites.length*12&&entry.groups.every(g=>g.authority&&g.view&&g.resources)&&entry.switchRows.every(x=>x.report?.enabled===x.on&&x.report?.sameBuffers===true&&x.report?.staticRanges?.length===4)?'TECH_CANDIDATE_PENDING_ART':'HOLD';
     // Keep visual trial active only in this private test, no published game.
     await p.evaluate(name=>window[name](true),config.switchName);await settle(p);
   }catch(e){entry.errors.push(e.message);try{await p.evaluate(name=>window[name]?.(false),config.switchName)}catch{}}
   save();
 }
 // Genuine actual game, not a synthetic effect stand. Count render-record and
 // factory witnesses only when actual game renderer submitted a frame.
 await p.evaluate(()=>{
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed),engine=scene.getEngine();
  window.__factoryObserved={frames:0,projectiles:0,respawns:0,impacts:0,dashes:0,blade:0,maxInstances:0};window.__factoryFrames={};
  scene.onAfterRenderObservable.add(()=>{
   const i=premiumEffectFactoryInspect?.(),s=window.__factoryObserved;if(!i?.enabled)return;s.frames++;s.maxInstances=Math.max(s.maxInstances,i.visuals?.instances||0);
   const active={projectiles:i.projectiles>0,respawns:i.respawns>0,impacts:i.impacts>0,dashes:i.dashes>0,blade:i.blade?.enabled&&i.blade.active===true&&i.blade.samples>1&&i.blade.visibleAlpha>0};
   for(const [k,on] of Object.entries(active)){if(!on)continue;s[k]++;if(!window.__factoryFrames[k])window.__factoryFrames[k]={name:k,time,phase:modernRenderer.info().dayNight?.phase,draws:engine._drawCalls.current,indices:scene.getActiveIndices(),state:i,png:engine.getRenderingCanvas().toDataURL('image/png')}}
  });
 });
 const {captureNaturalMatch}=await import('./capture-natural-match.mjs');
 report.match=await captureNaturalMatch(p,output,cfg.base,captureClassic,{maxCombatShots:8,onProgress:async ({rows,shots,contactResults})=>{report.match={rows,shots,contactResults,complete:false};report.observed=await p.evaluate(()=>window.__factoryObserved);save()}});
 report.observed=await p.evaluate(()=>window.__factoryObserved);
 report.factoryFrames=[];for(const f of Object.values(await p.evaluate(()=>window.__factoryFrames))){const png=Buffer.from(f.png.split(',')[1],'base64');delete f.png;const name='actual-factory-'+f.name;fs.writeFileSync(path.join(output,name+'.png'),png);report.factoryFrames.push({...f,name,sha256:sha(png)})}
 report.gates={startupTrace:report.startup?.engine?.status==='complete'&&report.startup?.match?.status==='complete',groundDetail:!!report.startup?.world?.groundBake&&!!report.startup?.worker,groundByteParity:report.startup?.world?.groundBake?.detail?.earlyTilesUsed===true&&report.groundOrderAudit?.ok===true&&report.groundOrderAudit?.tileRGBAEqual===true&&report.groundOrderAudit?.tileFloatEqual===true&&report.groundOrderAudit?.sourceEqual===true&&report.groundOrderAudit?.finalEqual===true,east:report.visual?.length===1&&report.visual.every(x=>x.status==='TECH_CANDIDATE_PENDING_ART'),fullMatch:report.match?.complete===true,observedCombat:report.observed?.frames>0&&report.match?.shots?.length>0,allFiveProfiles:['projectiles','respawns','impacts','dashes','blade'].every(k=>report.observed?.[k]>0&&report.factoryFrames.some(f=>f.name==='actual-factory-'+k)),contact:['guard','heavy'].every(k=>report.match?.contactResults?.some(r=>r.kind===k&&r.status==='TECHNICAL_PASS_ART_PENDING')),exactRoutes:Object.keys(routes).every(n=>Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/'+n)&&v.override&&v.served>0)),strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
