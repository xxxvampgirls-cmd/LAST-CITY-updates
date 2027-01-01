// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_COVER_OUT||'qa-owner-cover-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 owner-only night cover visibility; controlled A/B/A2 actual rendered frames; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=rel==='index.html'?require('./transform.cjs')(baseline):baseline;if(rel==='index.html')report.candidateIndex=sha(b);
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
     artParams.set('ownerCoverNight',flag?'1':'0');
     const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);if(!scene)throw Error('active scene absent');
     await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n>=5){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve()}})});
     const body=scene.getTransformNodeByName('custom-hero-1')?.getChildMeshes().filter(m=>m.name==='Mesh_0'&&m.getTotalIndices()===90000&&m.material?.name==='Material_0');
     const info=modernRenderer.info(),v=stealthVisual(player),night=window.ClassicDayNight?.sample(time,window.classicHUD?.dayNight||'dynamic')?.audioNight;
     return {time,night,flag,cover:inCover(player),hidden:hidden(player),label:v.label,baseline:v.alpha,probe:window.__coverProbe,body:body?.map(m=>({vis:m.visibility,material:m.material.name,mode:m.material.transparencyMode,alpha:m.material.alpha,indices:m.getTotalIndices(),effect:m.subMeshes?.[0]?.effect?.key??m.subMeshes?.[0]?.getEffect?.()?.key??null})),lights:scene.lights.length,materials:scene.materials.length,draws:info.drawCalls,indices:info.activeIndices,resolution:info.resolution,phase:info.dayNight?.phase,camera:scene.activeCamera.position.asArray(),cameraMode:info.cameraMode,heroCameraBinding:info.heroCameraBinding,concealedEnemies:heroes.filter(h=>h.team!==side&&hidden(h)&&!visibleTarget(h)).map(h=>h.team*5+h.i),png:scene.getEngine().getRenderingCanvas().toDataURL('image/png')};
    },flag);
    const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name=site.name+'-'+(third?'third':'overhead')+'-'+(t===390?'night':'day')+'-'+lane;fs.writeFileSync(path.join(output,name+'.png'),png);report.captures.push({name,site:site.name,third,t,lane,sha256:sha(png),...row});save();
   }
  }
 }
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const groups=[];for(let i=0;i<report.captures.length;i+=3){const[a,b,c]=report.captures.slice(i,i+3),owner=r=>r.probe?.find(h=>h.player===true),non=r=>r.probe?.filter(h=>!h.player),expected=r=>r.baseline===.45&&r.flag&&Number.isFinite(r.night)?r.baseline+.23*Math.max(0,Math.min(1,r.night)):r.baseline;
 groups.push({name:a.name,authority:a.hidden===b.hidden&&b.hidden===c.hidden&&a.label===b.label&&b.label===c.label&&eq(a.concealedEnemies,b.concealedEnemies)&&eq(b.concealedEnemies,c.concealedEnemies)&&eq(non(a),non(b))&&eq(non(b),non(c))&&[a,b,c].every(r=>r.concealedEnemies.every(id=>!r.probe?.some(h=>h.id===id))),
 ownerPayload:[a,b,c].every(r=>Math.abs((owner(r)?.alpha??-1)-expected(r))<1e-6),
 body:[a,b,c].every(r=>r.body?.length===1&&Math.abs(r.body[0].vis-expected(r))<1e-6)&&a.body?.[0].mode===b.body?.[0].mode&&b.body?.[0].mode===c.body?.[0].mode,
 shaderKeys:!!a.body?.[0].effect&&a.body[0].effect===b.body?.[0].effect&&b.body?.[0].effect===c.body?.[0].effect,
 resourceCounts:a.lights===b.lights&&b.lights===c.lights&&a.materials===b.materials&&b.materials===c.materials,
 fixedResolution:a.resolution===b.resolution&&b.resolution===c.resolution,
 equalDraws:a.draws===b.draws&&b.draws===c.draws,
 equalIndices:a.indices===b.indices&&b.indices===c.indices,
 improvement:b.site==='site1'&&b.t===390?expected(b)>a.baseline+.1:true});}
 report.groups=groups;report.gates={captures:groups.length===8,authority:groups.every(g=>g.authority),ownerPayload:groups.every(g=>g.ownerPayload&&g.improvement),body:groups.every(g=>g.body),resources:groups.every(g=>g.fixedResolution&&g.equalDraws&&g.equalIndices&&g.resourceCounts),shaderKeys:groups.every(g=>g.shaderKeys),actualHiddenEnemy:report.captures.some(r=>report.enemyControls[r.site]&&r.concealedEnemies.includes(report.enemyControls[r.site].id)),exactCandidate:report.candidateIndex==='127a7c37286fc81a5e2c1d326ba92257ba1aabcfb9db3f86bf553f8b19743c61',noErrors:!report.errors.length,strictReady:report.readyMs<=90000};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
