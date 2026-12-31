// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_MASS_OUT||'qa-real-production-next-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes={
  "pine-switch.mjs": ["pine-switch.mjs","e1f0675234261526f03f96c151d1e8151fa9ce48bad713a0ce62551e406a2c9b"],
  "pine-material.mjs": ["pine-material.mjs","1e936903d91e746055d0ff1cee9dcd38eaf5049b80297c10a0f17c68f81a7a29"],
  "villa-roof-glow.mjs": ["villa-roof-glow.mjs","405acb6bbef369f751d2866e2c07e3472fe414fa44b1c21911f15214d60b334d"],
  "index.html": [
    "index.combined.html",
    "fd3fa73a165cc100b235ec78f11095820914b56b9e6d3a168138a7250e69f258"
  ],
  "babylon-engine.mjs": [
    "engine.combined.mjs",
    "fa2e0753ef68b06402f3417c21d34fbf7fb63985c891ae43bc98664439ce642b"
  ],
  "startup-trace.mjs": [
    "startup-trace.mjs",
    "1a3d4db4abb94f07bc0888f91e6596af99a52648583ef18f48d8e0286f5a814a"
  ],
  "classic-world.mjs": [
    "classic-world.combined.mjs",
    "7ae188f4d2481d287720646fc0b785bc2f0b1c47d8a36909acbf8936f106571b"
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
const report={scope:'existing .11.4 next actual startup attribution and changed recall, visual scope only; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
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
 const {captureClassic}=await import('./capture-classic.mjs'),{captureWestCheckpoints}=await import('./capture-west-checkpoints.mjs');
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
 const configs=[{name:'villa',targets:[{x:704,y:3082}],switchName:'setVillaRoofGlowPreview',inspect:'villa'},{name:'pine',targets:[{x:1199.5406092744029,y:1062.0406055738524}],distances:[80,95,110,125],switchName:'pineMaterialSwitch',inspect:'pine'}];
 for(const config of configs){
   const entry={name:config.name,status:'HOLD',sites:[],frames:[],switchRows:[],errors:[]};report.visual.push(entry);
   try{
     const initial=await p.evaluate(({switchName,inspect})=>{if(typeof window[switchName]!=='function')return null;const w=inspect==='villa'?window.villaRoofGlowInspect?.():window.pineMaterialSwitchInspect?.();const a=window[switchName](false);return {w,a}},config);
     entry.initial=initial;if(!config.targets.length)throw Error('actual live ally minion absent');if(!initial||initial.a===false)throw Error('exact runtime candidate unavailable');
     for(let i=0;i<config.targets.length;i++){const site=await poseFor(config.targets[i],config.name+'-'+i,config.distances);if(!site)throw Error('legal source pose unavailable');entry.sites.push(site)}
     const lanes=[['A',false],['B',true],['A2',false]].map(([id,on])=>({id,apply:async page=>{const q=await page.evaluate(({switchName,on,inspect})=>{const ok=window[switchName](on);const report=inspect==='villa'?window.villaRoofGlowInspect?.():window.pineMaterialSwitchInspect?.();return {ok,report}}, {switchName:config.switchName,on,inspect:config.inspect});if(q.ok===false||!q.ok)throw Error('candidate switch rejected');entry.switchRows.push({id,on,...q});await settle(page)}}));
     entry.frames=await captureWestCheckpoints(p,output,cfg.base,captureClassic,{sites:entry.sites,lanes,phases:[['day',150],['night',390]],modes:[false,true]});
     entry.groups=[];const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);for(let i=0;i<entry.frames.length;i+=3){const[a,b,c]=entry.frames.slice(i,i+3);entry.groups.push({site:a.site,phase:a.phase,mode:a.camera.mode,view:eq(a.camera,b.camera)&&eq(b.camera,c.camera),authority:eq(a.actor,b.actor)&&eq(b.actor,c.actor)&&a.time===b.time&&b.time===c.time,resources:eq(a.resolution,b.resolution)&&eq(b.resolution,c.resolution)&&a.draws===b.draws&&b.draws===c.draws&&(config.name==='villa'?b.indices<=a.indices&&a.indices===c.indices:a.indices===b.indices&&b.indices===c.indices)&&a.light.lights.length===b.light.lights.length&&b.light.lights.length===c.light.lights.length,draws:[a.draws,b.draws,c.draws],indices:[a.indices,b.indices,c.indices],different:a.sha256!==b.sha256,restored:a.sha256===c.sha256});}
     entry.status=entry.frames.length===entry.sites.length*12&&entry.groups.every(g=>g.authority&&g.view&&g.resources)&&entry.switchRows.every(x=>config.name==='villa'?(x.report?.bodyTriangles===6700&&x.report?.overlayTriangles===(x.on?9:105)&&x.report?.materialSame&&x.report?.geometrySame&&x.report?.bodyGeometrySame&&x.report?.bodyMaterialSame):(Array.isArray(x.report)&&x.report.length>0&&x.report.every(r=>r.enabled===x.on&&r.sameGPU&&r.sourceMatches&&r.aliasMatches&&r.vertices===3763)))?'TECH_CANDIDATE_PENDING_ART':'HOLD';
     // Keep visual trial active only in this private test, no published game.
     await p.evaluate(name=>window[name](false),config.switchName);await settle(p);
   }catch(e){entry.errors.push(e.message);try{await p.evaluate(name=>window[name]?.(false),config.switchName)}catch{}}
   save();
 }
 report.recallCaptures=[];
 await p.evaluate(()=>{if(!setPremiumEffectFactory(true)||typeof window.setPremiumRecallAccentPreview!=='function')throw Error('factory recall switch absent');paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;});
 report.recalls=[];report.ended=[];
 await p.evaluate(()=>{let original=modernRenderer.render;window.__recallProbe=null;modernRenderer.render=function(w,v,...rest){window.__recallProbe={recalls:v.combatFx.filter(f=>f.mode==='rise'&&f.reach===36&&f.max===.72).map(f=>({a:{...f.a},style:f.style,reach:f.reach,max:f.max,life:f.life,angle:f.angle})),radius:v.combatFx.filter(f=>f.radius===45&&f.max===.53).map(f=>({a:{...f.a},max:f.max,life:f.life})),other:v.combatFx.filter(f=>!(f.mode==='rise'&&f.reach===36&&f.max===.72)).length};return original.call(this,w,v,...rest)}});
 for(const phase of ['day','night']){
 const record=await p.evaluate(phase=>{
   const h=player,b=bases[h.team],r=heroRadius(h),p0=[];time=phase==='day'?150:390;
   for(const distance of [220,250,280])for(let i=0;i<16;i++){const angle=i*Math.PI/8,x=b.x+Math.cos(angle)*distance,y=b.y+Math.sin(angle)*distance;if(free(x,y,r)&&heroes.every(z=>z===h||!alive(z)||D({x,y},z)>(z.team===h.team?55:330))&&towers.every(z=>!alive(z)||z.team===h.team||D({x,y},z)>350))p0.push({x,y})}
   if(!p0.length)throw Error('no legal recall origin');
   const q=p0[0];Object.assign(h,q);rememberPose(h);cam.x=q.x;cam.y=q.y;rememberPose(cam);cameraFree=false;setThirdPerson(false);
   const before={time,x:h.x,y:h.y,distance:D(h,b),hp:h.hp};
   if(!recallEnabled()||!alive(h)||before.distance<115)throw Error('recall precondition');
   paused=false;freezeUntil=0;accumulator=0;document.querySelector('#home').click();
   const started=recallEngine.progress(h,time);if(started===null)throw Error('real button did not start recall');
   let event=null,arrival=null,departure=null;
   for(let i=0;i<145&&!over;i++){update(.05);let f=fx.filter(x=>x.mode==='rise'&&x.reach===36&&x.max===.72&&x.style===heroStyle(h)).at(-1);if(f){event=f;arrival=fx.find(x=>x.radius===45&&x.max===.53&&D(x.a,f.a)<1e-6);departure=fx.find(x=>x.radius===34&&x.max===.43&&D(x.a,before)<1e-6);break}if(recallEngine.progress(h,time)===null)break}
   paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
   const after={time,x:h.x,y:h.y,distance:D(h,b),hp:h.hp,progress:recallEngine.progress(h,time)};
   if(!event||!arrival||!departure||Math.abs(after.time-before.time-6)>.11||after.distance>115||after.progress!==null)throw Error('genuine recall completion absent');
   window.__realArrival=event;
   return {phase,before,after,started,event:{a:{...event.a},life:event.life,max:event.max,style:event.style},arrival:{a:{...arrival.a},radius:arrival.radius,max:arrival.max},departure:{a:{...departure.a},radius:departure.radius,max:departure.max}};
 },phase);
 report.recalls.push(record);save();
 for(const [age,steps] of [['start',0],['peak',6],['end',6]]){
  if(steps)await p.evaluate(steps=>{paused=false;freezeUntil=0;for(let i=0;i<steps;i++)update(.05);paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;if(!fx.includes(window.__realArrival)||window.__realArrival.life<=0)throw Error('actual rise expired too early')},steps);
  for(const third of [false,true]){
   await p.evaluate(third=>{cameraFree=false;setThirdPerson(third);thirdYaw=thirdYawGoal=player.angle;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;cam.x=player.x;cam.y=player.y;rememberPose(cam)},third);
   await p.waitForFunction(third=>modernRenderer.info().cameraMode===(third?0:1),third,{timeout:90000});
   for(const [lane,on] of [['A',false],['B',true],['A2',false]]){
    const row=await p.evaluate(async on=>{
     window.setPremiumRecallAccentPreview(on);const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed),engine=scene.getEngine(),rows=[];
     return await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(obs);reject(Error('native arrival timeout'))},90000),obs=scene.onAfterRenderObservable.add(()=>{
      if(++n<=4)return;
      const state=premiumEffectFactoryInspect(),m=scene.meshes.filter(m=>m.name==='shard'&&m.material?.name==='fx '+window.__realArrival.style||m.name==='sparks').map(m=>({name:m.name,material:m.material?.name,instances:m.thinInstanceCount,matrices:Array.from(m._thinInstanceDataStorage?.matrixData?.slice(0,m.thinInstanceCount*16)||[])}));
      rows.push({state,mesh:m,draws:engine._drawCalls.current,indices:scene.getActiveIndices(),materials:scene.materials.length,lights:scene.lights.length,resolution:[engine.getRenderWidth(),engine.getRenderHeight()],rawEvent:{life:window.__realArrival.life,max:window.__realArrival.max},phase:modernRenderer.info().dayNight?.phase,probe:window.__recallProbe,view:Array.from(scene.activeCamera.getViewMatrix().m)});
      if(rows.length>=3){clearTimeout(timer);scene.onAfterRenderObservable.remove(obs);resolve({rows,authority:{time,x:player.x,y:player.y,hp:player.hp,progress:recallEngine.progress(player,time)},png:engine.getRenderingCanvas().toDataURL('image/png')})}
     })})
    },on);
    const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name=phase+'-'+age+'-'+(third?'third':'overhead')+'-'+lane;fs.writeFileSync(path.join(output,name+'.png'),png);report.recallCaptures.push({name,phase,age,third,lane,sha256:sha(png),...row});save();
   }
  }
 }
 const ended=await p.evaluate(()=>{paused=false;freezeUntil=0;for(let i=0;i<6;i++)update(.05);paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return {expired:!fx.includes(window.__realArrival),time,progress:recallEngine.progress(player,time)}});
 const final=await p.evaluate(async()=>{window.setPremiumRecallAccentPreview(true);const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);return await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('expiry render timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=3){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve({recallCount:premiumEffectFactoryInspect().recalls,probe:window.__recallProbe,png:scene.getEngine().getRenderingCanvas().toDataURL('image/png')})}})})});
 const image=Buffer.from(final.png.split(',')[1],'base64');delete final.png;const name=phase+'-arrival-expired';fs.writeFileSync(path.join(output,name+'.png'),image);report.ended.push({phase,...ended,...final,name,sha256:sha(image)});save();
 }
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),metric=r=>({draws:r.draws,indices:r.indices,materials:r.materials,lights:r.lights,resolution:r.resolution}),meshCount=r=>r.mesh.map(({name,material,instances})=>({name,material,instances}));
 report.recallGroups=[];for(let i=0;i<report.recallCaptures.length;i+=3){const[a,b,c]=report.recallCaptures.slice(i,i+3),first=a.rows[0],expected=r=>r.state?.ready&&r.state.enabled&&r.state.visuals.instances===r.state.expectedInstances;
  const eligible=r=>r.probe?.recalls?.filter(f=>f.style===report.recalls.find(q=>q.phase===a.phase).event.style).length===1;
  report.recallGroups.push({name:a.name,authority:eq(a.authority,b.authority)&&eq(b.authority,c.authority)&&[a,b,c].every(l=>l.rows.every(r=>eligible(r)&&eq(r.rawEvent,first.rawEvent)&&eq(r.probe,first.probe)&&r.phase===a.phase)),factory:[a,c].every(l=>l.rows.every(r=>expected(r)&&r.state.recalls===0))&&b.rows.every(r=>expected(r)&&r.state.recalls===1&&r.state.visuals.instances===first.state.visuals.instances),geometry:[a,b,c].every(l=>l.rows.every(r=>eq(meshCount(r),meshCount(first))&&r.mesh.every(m=>m.matrices.every(Number.isFinite)))),motion:!eq(b.rows[0].mesh,first.mesh)&&eq(c.rows[0].mesh,first.mesh),view:[a,b,c].every(l=>l.rows.every(r=>eq(r.view,first.view))),resources:[a,b,c].every(l=>l.rows.every(r=>eq(metric(r),metric(first)))),counts:[a,b,c].map(l=>l.rows.map(metric))});
 }
 report.gates={startupTrace:report.startup?.engine?.status==='complete'&&report.startup?.match?.status==='complete',groundDetail:!!report.startup?.world?.groundBake&&!!report.startup?.worker,recalls:report.recalls.length===2&&report.ended.length===2&&report.ended.every(x=>x.expired&&x.progress===null&&x.recallCount===0&&!x.probe?.recalls?.length),captures:report.recallGroups.length===12,authority:report.recallGroups.every(g=>g.authority),factory:report.recallGroups.every(g=>g.factory),geometry:report.recallGroups.every(g=>g.geometry),motion:report.recallGroups.every(g=>g.motion),view:report.recallGroups.every(g=>g.view),resources:report.recallGroups.every(g=>g.resources),exactRoutes:Object.keys(routes).every(n=>Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/'+n)&&v.override&&v.served>0)),newVisuals:report.visual?.length===2&&report.visual.every(x=>x.status==='TECH_CANDIDATE_PENDING_ART'),strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
