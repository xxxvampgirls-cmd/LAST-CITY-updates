// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_COVER_OUT||'qa-owner-cover-contrast-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 owner-only original transparency with existing body material lift; controlled A/B/A2 actual rendered frames; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  if(rel==='babylon-engine.mjs'){b=require('./transform-engine.cjs')(baseline);report.candidateEngine=sha(b)}
  if(rel==='nature-local-contrast.mjs'){assert.equal(sha(baseline),'97a02a3eab46138895fbbfdd59a1845325dbb9f82fd89aad53d8270b26902928');b=fs.readFileSync(path.join(__dirname,'contrast.candidate.mjs'));assert.equal(sha(b),'de792183894bac2a485552ee53b997e14ceb483e5bdb4311d1d208ab0132ece4');report.candidateContrast=sha(b)}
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
 // Observe the actual renderer input and body, never modify game visibility rules.
 await p.evaluate(()=>{paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;let original=modernRenderer.render;window.__coverProbe=null;modernRenderer.render=function(w,v,...rest){window.__coverProbe=v.heroes.map(h=>({id:h.id,player:h.player,alpha:h.stealthAlpha}));return original.call(this,w,v,...rest)}});
 // Exactly the two reviewer poses, legal in the original published game. On site 1
 // seek a legal concealed point only if the originally recorded pose differs.
 for(const site of [{name:'site0',x:396.44372901713496,y:834.432249502499},{name:'site1',x:519.1768708114333,y:838.730995071065}]){
  const pose=await p.evaluate(site=>{if(!free(site.x,site.y,heroRadius(player)))throw Error('original pose is not legal');return {...site,covered:inCover(site)}},site);
  if(site.name==='site1')assert.ok(pose.covered,'reviewer site1 no longer covered');if(site.name==='site0')assert.ok(!pose.covered,'reviewer site0 no longer outside');
  const enemyControl=await p.evaluate(site=>{
    const e=heroes.find(h=>h.team!==side&&alive(h));if(!e)return null;
    const choices=bush.filter(b=>Math.hypot(b.x-site.x,b.y-site.y)>100&&Math.hypot(b.x-site.x,b.y-site.y)<300).sort((a,b)=>Math.hypot(a.x-site.x,a.y-site.y)-Math.hypot(b.x-site.x,b.y-site.y));
    for(const b of choices){for(const r of [0,b.r*.25,b.r*.5])for(let k=0;k<8;k++){const a=k*Math.PI/4,x=b.x+Math.cos(a)*r,y=b.y+Math.sin(a)*r;if(Math.hypot(x-site.x,y-site.y)<=90||!free(x,y,heroRadius(e))||!inCover({x,y})||heroes.some(h=>h.team===side&&h!==player&&alive(h)&&Math.hypot(h.x-x,h.y-y)<=90))continue;Object.assign(e,{x,y,revealUntil:0});rememberPose(e);return{id:e.team*5+e.i,x,y,legal:true};}}return null;
   },site);report.enemyControls??={};report.enemyControls[site.name]=enemyControl;save();
  for(const third of [false,true])for(const t of [150,390]){
   await p.evaluate(({site,third,t})=>{time=t;Object.assign(player,{x:site.x,y:site.y,angle:0,revealUntil:0});rememberPose(player);setThirdPerson(third);thirdYaw=thirdYawGoal=0;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;cam.x=site.x;cam.y=site.y;rememberPose(cam)},{site,third,t});
   await p.waitForFunction(({third,t})=>modernRenderer.info().cameraMode===(third?0:1)&&modernRenderer.info().dayNight?.phase===(t===390?'night':'day'),{third,t},{timeout:90000});
   for(const [lane,flag]of [['A',false],['B',true],['A2',false]]){
    const row=await p.evaluate(async flag=>{
     window.engine2OwnerCoverContrastSwitch(flag);
     const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);if(!scene)throw Error('active scene absent');
     await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=5){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve()}})});
     const body=scene.getTransformNodeByName('custom-hero-1')?.getChildMeshes().filter(m=>m.name==='Mesh_0'&&m.getTotalIndices()===90000&&m.material?.name==='Material_0');
     const info=modernRenderer.info(),v=stealthVisual(player),night=window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.audioNight;
     return {time,night,flag,contrast:window.engine2HeroFillInfo?.(),cover:inCover(player),hidden:hidden(player),label:v.label,baseline:v.alpha,probe:window.__coverProbe,body:body?.map(m=>({vis:m.visibility,material:m.material.name,mode:m.material.transparencyMode,alpha:m.material.alpha,emissive:m.material.emissiveColor?.asArray(),indices:m.getTotalIndices(),effect:m.subMeshes?.[0]?.effect?.key??m.subMeshes?.[0]?.getEffect?.()?.key??null})),lights:scene.lights.length,materials:scene.materials.length,draws:info.drawCalls,indices:info.activeIndices,resolution:info.resolution,phase:info.dayNight?.phase,camera:scene.activeCamera.position.asArray(),cameraMode:info.cameraMode,heroCameraBinding:info.heroCameraBinding,concealedEnemies:heroes.filter(h=>h.team!==side&&hidden(h)&&!visibleTarget(h)).map(h=>h.team*5+h.i),png:scene.getEngine().getRenderingCanvas().toDataURL('image/png')};
    },flag);
    const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name=site.name+'-'+(third?'third':'overhead')+'-'+(t===390?'night':'day')+'-'+lane;fs.writeFileSync(path.join(output,name+'.png'),png);report.captures.push({name,site:site.name,third,t,lane,sha256:sha(png),...row});save();
   }
  }
 }

 // Controlled legal entry/exit path: each native rendered witness is sampled at
 // the same world coordinates. Not a natural match or a device motion benchmark.
 report.motion=[];const endpoints=[{x:396.44372901713496,y:834.432249502499},{x:519.1768708114333,y:838.730995071065}];
 const route=await p.evaluate(([a,b])=>Array.from({length:9},(_,i)=>{const k=i/8,x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k;return{x,y,legal:free(x,y,heroRadius(player)),cover:inCover({x,y})}}),endpoints);
 report.route=route;save();
 if(route.every(q=>q.legal)&&route.some(q=>q.cover)&&route.some(q=>!q.cover)){
 for(const third of [false,true])for(const flag of [false,true]){
 await p.evaluate(({third,flag})=>{time=390;setThirdPerson(third);thirdYaw=thirdYawGoal=0;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;window.engine2OwnerCoverContrastSwitch(flag)},{third,flag});
 for(const [step,q] of [...route,...route.slice(0,-1).reverse()].entries()){
 const row=await p.evaluate(async q=>{Object.assign(player,{x:q.x,y:q.y,angle:0,revealUntil:0});rememberPose(player);cam.x=q.x;cam.y=q.y;rememberPose(cam);const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);
 await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('motion frame timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=3){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve()}})});
 const actor=window.__coverProbe?.find(h=>h.player),body=scene.getTransformNodeByName('custom-hero-1')?.getChildMeshes().filter(m=>m.name==='Mesh_0'&&m.getTotalIndices()===90000&&m.material?.name==='Material_0');return {x:player.x,y:player.y,cover:inCover(player),alpha:actor?.alpha,body:body?.map(m=>({vis:m.visibility,emissive:m.material.emissiveColor?.asArray()})),local:window.engine2HeroFillInfo?.().find(r=>r.id===1),png:scene.getEngine().getRenderingCanvas().toDataURL('image/png')};},q);
 const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name='motion-'+(third?'third':'overhead')+'-'+(flag?'B':'A')+'-'+String(step).padStart(2,'0');fs.writeFileSync(path.join(output,name+'.png'),png);report.motion.push({name,third,flag,step,sha256:sha(png),...row});save();
 }
 }
 }
 // Independent read-only exterior support witness in the same changed-source boot.
 // The prior house A/B actual geometry already passed; do not repeat it.
 try{
 const terrainFile=fs.readFileSync(path.join(root,'natural-world-final-structural-probe.mjs'));
 assert.equal(blob(terrainFile),'cc5fd44c5d0e542a4f8df4aebefa09c75a8db6df');
 assert.equal(terrainFile.toString().split('const terrainName=/^(garden paths|garden sector )/;').length,2);
 const terrainSource=terrainFile.toString().replace('const terrainName=/^(garden paths|garden sector )/;','const terrainName=/^(garden paths|garden sector |valley shelf$|cedar ridges$|night hunt mountain shoulder$)/;');
 const housePose={x:371,y:2962.0769515458674,angle:Math.PI/3,pitch:8};
 await p.evaluate(q=>{if(!free(q.x,q.y,heroRadius(player)))throw Error('original house position illegal');window.engine2OwnerCoverContrastSwitch(false);time=150;Object.assign(player,{x:q.x,y:q.y,angle:q.angle,revealUntil:0});rememberPose(player);setThirdPerson(true);thirdYaw=thirdYawGoal=q.angle;thirdPitch=q.pitch;thirdPose=null;cameraZoom=cameraGoal=.78;cameraFree=false;orbit=0;cam.x=q.x;cam.y=q.y;rememberPose(cam)},housePose);
 await p.waitForFunction(()=>modernRenderer.info().cameraMode===0&&modernRenderer.info().dayNight?.phase==='day',null,{timeout:90000});
 report.exteriorSupport=await p.evaluate(async({terrainSource,contactSource})=>{
 const B=BABYLON,scene=B.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);
 await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('exterior frame timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=5){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve()}})});
 const {createNativeTerrainHeight}=await import('data:text/javascript;base64,'+terrainSource);
 const {nativeHouseProbe}=await import('data:text/javascript;base64,'+contactSource);
 const support=nativeHouseProbe(B,scene,window.naturePreviewInspect?.()?.status,createNativeTerrainHeight);
 const shelf=scene.getMeshByName('valley shelf');const raw=shelf?.getVerticesData(B.VertexBuffer.PositionKind);if(!shelf||!raw?.length)throw Error('actual shelf missing');
 shelf.computeWorldMatrix(true);
 const verts=[];for(let i=0;i<raw.length;i+=3)verts.push(B.Vector3.TransformCoordinates(new B.Vector3(raw[i],raw[i+1],raw[i+2]),shelf.getWorldMatrix()).asArray());
 return{support,shelf:{vertices:verts,indices:Array.from(shelf.getIndices()),enabled:shelf.isEnabled()},source:'same exact terrain height algorithm, extended named static exterior surface filter only',noGeometryChange:true};
 },{terrainSource:Buffer.from(terrainSource).toString('base64'),contactSource:fs.readFileSync(path.join(__dirname,'../house-contact-431/contact-probe.mjs')).toString('base64')});save();
 }catch(e){report.exteriorSupportError=e.message;save()}
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const groups=[];for(let i=0;i<report.captures.length;i+=3){const[a,b,c]=report.captures.slice(i,i+3),owner=r=>r.probe?.find(h=>h.player===true),non=r=>r.probe?.filter(h=>!h.player),own=r=>r.contrast?.find(q=>q.id===1),em=r=>r.body?.[0]?.emissive,body=r=>r.body?.[0],expected=b.site==='site1'&&b.t===390;
 const lift=expected&&Number.isFinite(b.night)?own(b)?.coverLevel:0;
 groups.push({name:a.name,authority:a.hidden===b.hidden&&b.hidden===c.hidden&&a.label===b.label&&b.label===c.label&&eq(a.concealedEnemies,b.concealedEnemies)&&eq(b.concealedEnemies,c.concealedEnemies)&&eq(non(a),non(b))&&eq(non(b),non(c))&&[a,b,c].every(r=>r.concealedEnemies.every(id=>!r.probe?.some(h=>h.id===id))),
 alpha:[a,b,c].every(r=>owner(r)?.alpha===r.baseline&&r.body?.length===1&&Math.abs(body(r).vis-r.baseline)<1e-6&&body(r).mode===body(a).mode&&body(r).alpha===body(a).alpha),
 material:own(a)?.coverLevel===0&&own(c)?.coverLevel===0&&eq(em(a),em(c))&&!!em(b)&&!!em(a)&&(expected?own(b)?.ownerBody===true&&lift>0&&em(b).every((x,k)=>Math.abs(x-em(a)[k]-.026*lift*[.86,.92,1][k])<1e-5):eq(em(a),em(b))&&own(b)?.coverLevel===0),
 nonOwnerContrast:eq(a.contrast?.filter(q=>q.id!==1),b.contrast?.filter(q=>q.id!==1))&&eq(b.contrast?.filter(q=>q.id!==1),c.contrast?.filter(q=>q.id!==1)),
 shaderKeys:!!body(a).effect&&body(a).effect===body(b).effect&&body(b).effect===body(c).effect,
 resources:a.lights===b.lights&&b.lights===c.lights&&a.materials===b.materials&&b.materials===c.materials&&a.resolution===b.resolution&&b.resolution===c.resolution&&a.draws===b.draws&&b.draws===c.draws&&a.indices===b.indices&&b.indices===c.indices});}
 report.groups=groups;const motionPairs=report.motion.filter(r=>!r.flag).map(a=>[a,report.motion.find(b=>b.flag&&b.third===a.third&&b.step===a.step)]);
 report.gates={captures:groups.length===8,authority:groups.every(g=>g.authority&&g.nonOwnerContrast),alpha:groups.every(g=>g.alpha),material:groups.every(g=>g.material),resources:groups.every(g=>g.resources),shaderKeys:groups.every(g=>g.shaderKeys),actualHiddenEnemy:report.captures.some(r=>report.enemyControls[r.site]&&r.concealedEnemies.includes(report.enemyControls[r.site].id)),motion:motionPairs.length===34&&motionPairs.every(([a,b])=>b&&a.cover===b.cover&&a.alpha===b.alpha&&a.body?.[0]?.vis===b.body?.[0]?.vis&&a.local?.coverLevel===0&&(b.cover?b.local?.coverLevel>0:b.local?.coverLevel===0)),exactCandidate:report.candidateEngine==='19804e7eb894ea52b89b11c0f41ab37301bac8062bdc14b1bb2d1d8c740839da'&&report.candidateContrast==='de792183894bac2a485552ee53b997e14ceb483e5bdb4311d1d208ab0132ece4',noErrors:!report.errors.length,strictReady:report.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
