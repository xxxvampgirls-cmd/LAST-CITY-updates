// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_WEST_MOTION_OUT||'qa-west-night-motion-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 existing west night particles; new controlled native temporal evidence, both legal sites and cameras; no gameplay source edits or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  if(rel==='atmosphere.mjs'){b=fs.readFileSync(path.join(__dirname,'atmosphere.motion.candidate.mjs'));assert.equal(sha(b),cfg.candidateSHA256);report.candidateAtmosphere=sha(b)}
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
 // Same legal reviewer sites; only controlled rendering time changes. This is
 // not a natural 5x5 replay and will not measure physical GPU duration.
 await p.evaluate(()=>{paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0});
 const sites=[{name:'site0',x:396.44372901713496,y:834.432249502499,coverX:516.443729017135,coverY:834.432249502499},{name:'site1',x:519.1768708114333,y:838.730995071065,coverX:639.1768708114333,coverY:838.730995071065}];
 const capture=async({site,third,t,on,label})=>{
  const row=await p.evaluate(async({site,third,t,on})=>{
   if(!free(site.x,site.y,heroRadius(player)))throw Error('illegal reviewer pose');
   time=t;Object.assign(player,{x:site.x,y:site.y,angle:0,revealUntil:0});rememberPose(player);setThirdPerson(third);thirdYaw=thirdYawGoal=0;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;cam.x=site.x;cam.y=site.y;rememberPose(cam);
   if(typeof window.setWestThirdPreview!=='function'||window.setWestThirdPreview(on)!==on)throw Error('test-only switch unavailable');
   const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);if(!scene)throw Error('active scene absent');
   let compile=0;const engine=scene.getEngine(),co=engine.onBeforeShaderCompilationObservable?.add(()=>compile++);try{
   await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=5){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve()}})});
   const mesh=name=>{const m=scene.getMeshByName(name);if(!m)return null;const n=m.thinInstanceCount,raw=m._thinInstanceDataStorage?.matrixData;if(n&&!raw)throw Error('matrix witness missing '+name);return {count:n,matrices:raw?Array.from(raw.slice(0,n*16)):[],alpha:m.material?.alpha,enabled:m.isEnabled()}};
   const info=modernRenderer.info();return {time,phase:info.dayNight?.phase,mode:info.cameraMode,dust:mesh('tower dust sprites'),haze:mesh('river dawn haze sprites'),cover:inCover(player),camera:scene.activeCamera.position.asArray(),draws:info.drawCalls,indices:info.activeIndices,resolution:info.resolution,lights:scene.lights.length,materials:scene.materials.length,compile,heroState:heroes.map(h=>[h.i,h.team,h.x,h.y,h.hp]),png:engine.getRenderingCanvas().toDataURL('image/png')};
   }finally{engine.onBeforeShaderCompilationObservable?.remove(co)}
  },{site,third,t,on});
  const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name=site.name+'-'+(third?'third':'overhead')+'-'+label;fs.writeFileSync(path.join(output,name+'.png'),png);report.captures.push({name,site:site.name,third,t,on,label,sha256:sha(png),...row});save();
 };
 for(const site of sites)for(const third of [true,false]){
  await capture({site,third,t:150,on:true,label:'day'});
  await capture({site,third,t:390,on:false,label:'A'});
  for(const [i,t] of [390,390.25,390.5,391,392].entries())await capture({site,third,t,on:true,label:'motion'+i});
  await capture({site,third,t:390,on:false,label:'A2'});
 }
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 report.groups=[];for(let i=0;i<report.captures.length;i+=8){
  const[day,a,b,...tail]=report.captures.slice(i,i+8),motion=[b,...tail.slice(0,-1)],z=tail.at(-1);
  const different=(x,y)=>x?.matrices?.length&&y?.matrices?.length&&x.matrices.some((v,k)=>Math.abs(v-y.matrices[k])>1e-6);
  const bounds=motion.every(r=>r.dust&&r.haze&&r.dust.count<=32&&r.haze.count<=4&&[...r.dust.matrices,...r.haze.matrices].every(Number.isFinite));
  report.groups.push({name:a.site+'-'+(a.third?'third':'overhead'),phase:day.phase==='day'&&[a,z,...motion].every(r=>r.phase==='night'&&r.mode===(a.third?0:1)),authority:[a,z,...motion].every(r=>eq(a.heroState,r.heroState)&&r.cover===a.cover),bounds,
   dayThirdAbsent:!a.third||(day.dust?.count===0&&day.haze?.count===0),
   thirdNight:!a.third||(a.dust?.count===0&&a.haze?.count===0&&z.dust?.count===0&&z.haze?.count===0&&motion.every(r=>r.dust?.count===8&&r.haze?.count===1)),
   actualMotion:different(motion[0].dust,motion[4].dust)&&different(motion[0].haze,motion[4].haze),
   noAddedLightOrMaterial:[a,z,...motion].every(r=>r.lights===a.lights&&r.materials===a.materials),
   matchedResources:[a,z,...motion].every(r=>r.resolution===a.resolution&&r.draws===a.draws&&r.indices===a.indices),actualCounts:[a,...motion,z].map(r=>({name:r.label,dust:r.dust?.count,haze:r.haze?.count,draws:r.draws,indices:r.indices,resolution:r.resolution,compile:r.compile}))});
 }
 // Independent occupancy witness: same fixed time and camera, with one legal
 // concealed enemy in an existing cover zone. Never emit from enemy data.
 report.occupancy=[];
 for(const site of sites){
  const saved=await p.evaluate(site=>{
   const e=heroes.find(h=>h.team!==side&&alive(h)); if(!e)return null;
   const original={x:e.x,y:e.y,revealUntil:e.revealUntil};
   const b=bush.filter(b=>Math.hypot(b.x-site.x,b.y-site.y)>100&&Math.hypot(b.x-site.x,b.y-site.y)<300).sort((a,b)=>Math.hypot(a.x-site.x,a.y-site.y)-Math.hypot(b.x-site.x,b.y-site.y));
   for(const q of b)for(const r of [0,q.r*.25,q.r*.5])for(let k=0;k<8;k++){const a=k*Math.PI/4,x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r;if(Math.hypot(x-site.x,y-site.y)<=90||!free(x,y,heroRadius(e))||!inCover({x,y})||heroes.some(h=>h.team===side&&h!==player&&alive(h)&&Math.hypot(h.x-x,h.y-y)<=90))continue;Object.assign(e,{x,y,revealUntil:0});rememberPose(e);return {id:e.team*5+e.i,original,placed:{x,y},hidden:hidden(e),legal:true};}return null;
  },site);
  if(!saved){report.occupancy.push({site:site.name,verified:false,reason:'no legal concealed enemy'});continue;}
  const baseline=report.captures.find(r=>r.site===site.name&&r.third&&r.label==='motion0');
  await capture({site,third:true,t:390,on:true,label:'occupancy'});
  const after=report.captures.pop();
  const restore=await p.evaluate(saved=>{const e=heroes.find(h=>h.team*5+h.i===saved.id);const hiddenBefore=hidden(e)&&!visibleTarget(e);Object.assign(e,saved.original);rememberPose(e);return {hiddenBefore,restored:e.x===saved.original.x&&e.y===saved.original.y}},saved);
  report.occupancy.push({site:site.name,saved,restore,after,verified:restore.hiddenBefore&&restore.restored&&eq(baseline.dust,after.dust)&&eq(baseline.haze,after.haze)});save();
 }
 report.gates={groups:report.groups.length===4,phase:report.groups.every(g=>g.phase),authority:report.groups.every(g=>g.authority),bounds:report.groups.every(g=>g.bounds),dayThirdAbsent:report.groups.every(g=>g.dayThirdAbsent),thirdNight:report.groups.every(g=>g.thirdNight),actualMotion:report.groups.filter(g=>g.name.endsWith('-third')).every(g=>g.actualMotion),noAddedLightOrMaterial:report.groups.every(g=>g.noAddedLightOrMaterial),matchedResources:report.groups.every(g=>g.matchedResources),occupancy:report.occupancy.length===2&&report.occupancy.every(r=>r.verified),exactCandidate:report.candidateAtmosphere===cfg.candidateSHA256,noErrors:!report.errors.length,strictReady:report.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
