// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||'qa-real-production-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes={
  "index.html": [
    "index.combined.html",
    "316cc1d6ced33d4244d657475cbab542aee16928ee97287db63aa2e2647d0f78"
  ],
  "babylon-engine.mjs": [
    "engine.combined.mjs",
    "fa2e0753ef68b06402f3417c21d34fbf7fb63985c891ae43bc98664439ce642b"
  ],
  "startup-trace.mjs": [
    "startup-trace.mjs",
    "2e59fc12561a28a12d4d9e918925901e16a686d340a9cfcb71dbbe86d0dbeec3"
  ],
  "classic-world.mjs": [
    "classic-world.combined.mjs",
    "9626c497bee6739398157f68a40207ba9a3fc036a78ed917e0599af006a11ee3"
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
    "1a42a856bb13517478c6e041a63963b06689b7aba9f8bee34cd96e5131c98245"
  ],
  "premium-effect-factory.mjs": [
    "premium-effect-factory.qa.mjs",
    "a08ed1d2ced82dff93144123b7702b00be7176f253e9e16d9f0b662d34f257fb"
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
    "4d4dc02494c3637aa8e3afe2650fc31f2ae73a5885b1a414765792879f319f60"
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
const report={scope:'existing .11.4 native factory integration, exact startup decomposition and real scene comparison/full match; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 assert.equal(sha(fs.readFileSync(path.join(root,'index.html'))),cfg.indexSha256);
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{try{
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
 try{const response=await r.fetch({timeout:90000}),body=await response.body();assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,factory:window.premiumEffectFactoryInspect?.()}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.4'&&report.ready.hero===1&&report.ready.side===0&&report.ready.rigs===10&&report.ready.factory?.ready&&!report.ready.factory.enabled);save();
 // P0: preserve genuine wall timings before any camera or QA toggles.
 report.startup=await p.evaluate(()=>{
  const match=window.__lcStartupMatch,engine=window.__lcStartupEngine,world=window.naturePreviewInspect?.()?.status?.startupDetail;
  const resources=performance.getEntriesByType('resource').filter(r=>match&&r.responseEnd>=match.start&&r.startTime<=match.end&&!/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i.test(r.name)).map(r=>{let name='unknown';try{const u=new URL(r.name);name=u.protocol==='blob:'?'[blob]':u.pathname.slice(-180)}catch{}return {name,start:r.startTime,end:r.responseEnd,responseStart:r.responseStart,transferSize:r.transferSize,encodedBodySize:r.encodedBodySize,decodedBodySize:r.decodedBodySize}});
  return {match,engine,world,resources:resources.slice(0,512),resourceCount:resources.length,now:performance.now()};
 });save();
 const {captureClassic}=await import('./capture-classic.mjs'),{captureWestCheckpoints}=await import('./capture-west-checkpoints.mjs'),{captureNaturalMatch}=await import('./capture-natural-match.mjs');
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
 const minionTarget=await p.evaluate(()=>{const u=minions.filter(m=>m.team===side&&alive(m)).sort((a,b)=>D(a,player)-D(b,player))[0];return u?{x:u.x,y:u.y}:null});
 const configs=[{name:'reactor',targets:[{x:869,y:622},{x:2131,y:2378}],switchName:'reactorApproachSwitch',inspect:'reactor'},{name:'merchant',targets:[{x:613,y:3066}],switchName:'setMerchantFinishPreview',inspect:'merchant'},{name:'minion',targets:minionTarget?[minionTarget]:[],distances:[80,95,120,145,175],switchName:'setMinionCeramicPreview',inspect:'minion'}];
 for(const config of configs){
   const entry={name:config.name,status:'HOLD',sites:[],frames:[],switchRows:[],errors:[]};report.visual.push(entry);
   try{
     const initial=await p.evaluate(({switchName,inspect})=>{if(typeof window[switchName]!=='function')return null;const w=inspect==='merchant'?window.merchantFinishInspect?.():inspect==='minion'?window.minionCeramicInspect?.():window.naturePreviewInspect?.()?.status?.reactorApproach;const a=window[switchName](false);return {w,a}},config);
     entry.initial=initial;if(!config.targets.length)throw Error('actual live ally minion absent');if(!initial||initial.a===false)throw Error('exact runtime candidate unavailable');
     for(let i=0;i<config.targets.length;i++){const site=await poseFor(config.targets[i],config.name+'-'+i,config.distances);if(!site)throw Error('legal source pose unavailable');entry.sites.push(site)}
     const lanes=[['A',false],['B',true],['A2',false]].map(([id,on])=>({id,apply:async page=>{const q=await page.evaluate(({switchName,on,inspect})=>{const ok=window[switchName](on);const report=inspect==='merchant'?window.merchantFinishInspect?.():inspect==='minion'?window.minionCeramicInspect?.():window.naturePreviewInspect?.()?.status?.reactorApproach;return {ok,report}}, {switchName:config.switchName,on,inspect:config.inspect});if(q.ok===false||!q.ok)throw Error('candidate switch rejected');entry.switchRows.push({id,on,...q});await settle(page)}}));
     entry.frames=await captureWestCheckpoints(p,output,cfg.base,captureClassic,{sites:entry.sites,lanes,phases:[['day',150],['night',390]],modes:[false,true]});
     entry.groups=[];const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);for(let i=0;i<entry.frames.length;i+=3){const[a,b,c]=entry.frames.slice(i,i+3);entry.groups.push({site:a.site,phase:a.phase,mode:a.camera.mode,view:eq(a.camera,b.camera)&&eq(b.camera,c.camera),authority:eq(a.actor,b.actor)&&eq(b.actor,c.actor)&&a.time===b.time&&b.time===c.time,resources:eq(a.resolution,b.resolution)&&eq(b.resolution,c.resolution)&&a.draws===b.draws&&b.draws===c.draws&&a.indices===b.indices&&b.indices===c.indices&&a.light.lights.length===b.light.lights.length&&b.light.lights.length===c.light.lights.length,draws:[a.draws,b.draws,c.draws],indices:[a.indices,b.indices,c.indices],different:a.sha256!==b.sha256,restored:a.sha256===c.sha256});}
     entry.status=entry.frames.length===entry.sites.length*12&&entry.groups.every(g=>g.authority&&g.view&&g.resources)?'TECH_CANDIDATE_PENDING_ART':'HOLD';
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
 report.match=await captureNaturalMatch(p,output,cfg.base,captureClassic,{maxCombatShots:8,onProgress:async ({rows,shots})=>{report.match={rows,shots,complete:false};report.observed=await p.evaluate(()=>window.__factoryObserved);save()}});
 report.observed=await p.evaluate(()=>window.__factoryObserved);
 report.factoryFrames=[];for(const f of Object.values(await p.evaluate(()=>window.__factoryFrames))){const png=Buffer.from(f.png.split(',')[1],'base64');delete f.png;const name='actual-factory-'+f.name;fs.writeFileSync(path.join(output,name+'.png'),png);report.factoryFrames.push({...f,name,sha256:sha(png)})}
 report.gates={startupTrace:report.startup?.engine?.status==='complete'&&report.startup?.match?.status==='complete',exactRouteLoad:Object.keys(routes).every(n=>Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/'+n)&&v.override&&v.served>0)),visualTechnical:report.visual.length===3&&report.visual.every(x=>x.status==='TECH_CANDIDATE_PENDING_ART'),fullMatch:report.match?.complete===true,observedCombat:report.observed?.frames>0&&report.match?.shots?.length>0,allFiveProfiles:['projectiles','respawns','impacts','dashes','blade'].every(k=>report.observed?.[k]>0&&report.factoryFrames.some(f=>f.name==='actual-factory-'+k)),strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));console.log(JSON.stringify(report.observed));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
