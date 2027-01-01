// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_COUNTER_OUT||'qa-render-counter-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 diagnostic counter lifecycle; one native renderer, independent submit-call witness and stable fixed resolution; no gameplay change or hardware FPS',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);let b=baseline;
  if(rel==='babylon-engine.mjs'){b=require('./transform-engine.cjs')(baseline,{qa:true});assert.equal(sha(b),cfg.engineQaSHA256);report.candidateEngine=sha(b);}
  if(rel==='render-category-probe.mjs'){assert.equal(sha(baseline),'2a23923a4d3bc53751985249e77c5511be39c7444c7f6a74b0e2113c01f4408f');b=fs.readFileSync(path.join(__dirname,'render-category-probe.candidate.mjs'));assert.equal(sha(b),cfg.probeSHA256);report.candidateProbe=sha(b);}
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
 report.readyMs=Date.now()-start;report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes}));assert.ok(report.ready.valid&&report.ready.lab==='046.11.4'&&report.ready.hero===1&&report.ready.side===0&&report.ready.rigs===10);save();
 // Independently count real Babylon draw submission calls. The engine counter
 // and SceneInstrumentation meter alias each other, so neither is independent.
 await p.evaluate(()=>{
  paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
  const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed),engine=scene.getEngine();
  if(!scene||typeof engine._reportDrawCall!=='function'||typeof window.__lcCategoryProbeWitness!=='function')throw Error('native counter hooks absent');
  const map=scene.getLightByName('sun')?.getShadowGenerator()?.getShadowMap();
  if(!map)throw Error('actual shadow render target missing');
  let lane=null;const originalCall=engine._reportDrawCall;
  engine._reportDrawCall=function(n=1){if(lane){if(lane.resetSeen===1)lane.direct+=n;else lane.preResetDirect+=n;}return originalCall.call(this,n)};
  scene.onBeforeAnimationsObservable.add(()=>{if(lane){lane.resetSeen++;lane.afterReset=engine._drawCalls.current;}});
  map.onBeforeRenderObservable.add(()=>{if(lane){if(lane.shadowOpen!==null)lane.invalid=true;lane.shadowOpen=lane.direct;}});
  map.onAfterRenderObservable.add(()=>{if(lane){if(lane.shadowOpen===null)lane.invalid=true;else{lane.directShadow+=lane.direct-lane.shadowOpen;lane.shadowPasses++;}lane.shadowOpen=null;}});
  const originalRender=modernRenderer.render;window.__lcDirectCounterRows=[];
  modernRenderer.render=function(w,v,...rest){
   const pre=modernRenderer.info();lane={frame:pre.renderedFrames,preCounter:engine._drawCalls.current,resetSeen:0,afterReset:null,direct:0,preResetDirect:0,directShadow:0,shadowPasses:0,shadowOpen:null,invalid:false};
   try{const value=originalRender.call(this,w,v,...rest),i=modernRenderer.info(),sample=window.__lcCategoryProbeWitness().find(r=>r.frame===lane.frame);
    window.__lcDirectCounterRows.push({...lane,raw:engine._drawCalls.current,activeIndices:scene.getActiveIndices(),legacyHUD:i.drawCalls,completed:i.completedDrawCalls,sample:sample||null,mode:i.cameraMode,time:v.time,resolution:i.resolution,shadows:i.shadows});
    if(window.__lcDirectCounterRows.length>1000)window.__lcDirectCounterRows.shift();return value;
   }finally{lane=null;}
  }
 });
 report.windows=[];
 for(const third of [false,true])for(const t of [150,390]){
  await p.evaluate(({third,t})=>{const q={x:396.44372901713496,y:834.432249502499};if(!free(q.x,q.y,heroRadius(player)))throw Error('illegal pose');time=t;Object.assign(player,{x:q.x,y:q.y,angle:0,revealUntil:0});rememberPose(player);setThirdPerson(third);thirdYaw=thirdYawGoal=0;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;cam.x=q.x;cam.y=q.y;rememberPose(cam);window.__lcDirectCounterRows.length=0},{third,t});
  // Each sample comes from the real existing 1-second probe cadence, no forced extra render.
  await p.waitForFunction(({third,t})=>window.__lcDirectCounterRows.filter(r=>r.sample&&r.mode===(third?0:1)&&r.time===t).length>=3,{third,t},{timeout:90000});
  const row=await p.evaluate(({third,t})=>{const list=window.__lcDirectCounterRows.filter(r=>r.mode===(third?0:1)&&r.time===t),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);return {list,sampleCount:list.filter(r=>r.sample).length,phase:modernRenderer.info().dayNight?.phase,summary:modernRenderer.renderCategories(0,Infinity),png:scene.getEngine().getRenderingCanvas().toDataURL('image/png')}},{third,t});
  const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name=(third?'third':'overhead')+'-'+(t===150?'day':'night');fs.writeFileSync(path.join(output,name+'.png'),png);report.windows.push({name,third,t,sha256:sha(png),...row});save();
 }
 const rows=report.windows.flatMap(w=>w.list),samples=rows.filter(r=>r.sample);
 const same=r=>r.resetSeen===1&&r.afterReset===0&&r.preResetDirect===0&&r.completed?.frame===r.frame&&r.completed?.draws===r.raw&&r.raw===r.direct&&r.completed?.activeIndices===r.activeIndices&&r.completed?.resolution===r.resolution;
 const split=r=>same(r)&&r.sample.counterReset===true&&r.sample.totalDraws===r.direct&&r.sample.meterDraws===r.direct&&r.sample.shadowDraws===r.directShadow&&r.sample.shadowPasses===r.shadowPasses&&r.sample.nonShadowDraws===r.direct-r.directShadow&&!r.invalid&&r.shadowOpen===null;
 report.metrics={allRows:rows.length,actualSampleRows:samples.length,oldPreNonzero:samples.filter(r=>r.preCounter!==0).length,newValid:samples.filter(split).length,legacyStaleRows:rows.filter(r=>r.legacyHUD!==r.raw).length,resolutions:[...new Set(rows.map(r=>r.resolution))],actualShadowPassSamples:samples.filter(r=>r.shadowPasses>0).length};
 report.gates={views:report.windows.length===4&&report.windows.every(w=>w.phase===(w.t===150?'day':'night')&&w.sampleCount>=3),actualIndependentCalls:rows.length>=12&&rows.every(same),split:samples.length>=12&&samples.every(split),oldCounterDefect:samples.some(r=>r.preCounter!==0&&split(r)),fixedResolution:report.metrics.resolutions.length===1,shadowObserved:report.metrics.actualShadowPassSamples>0,exactRoutes:report.candidateEngine===cfg.engineQaSHA256&&report.candidateProbe===cfg.probeSHA256,noErrors:!report.errors.length,strictReady:report.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_DEVICE':'HOLD';save();console.log(JSON.stringify(report.metrics));console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
