// Adaptation of existing tests/qa-lab046-ui-restart.cjs at 6a932fa2...
// Exact .11.4 test-only CI: one browser/context, initial ready, menu restart,
// one ordinary fixed-step 5x5 terminal, actual result retry, active-page reload.
// No game source edits, no media requests, no physical FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core'),cfg=require('./pins.json');
const root=path.resolve(__dirname,'../../arena'),repo=path.resolve(root,'..'),output=path.resolve(process.env.QA_RECALL_OUT||'qa-recall-arrival-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const routes={
 'atmosphere.mjs':['atmosphere.candidate.mjs','bbd9fe77f01e75941334c75472619ae052be8beb42f9d22d9d5cbabfdbca38ce'],
 'premium-effect-factory.mjs':['premium-effect-factory.mjs','60f0da3faeb7061d21c150dfc9cb7ffad2dea520622d75f2940f7ec145e17078'],
 'effect-visuals-catalog.mjs':['effect-visuals-catalog.mjs','6915b137c980510388d343f5e1d351cec0f13353453d5422a0270284c242d1a8'],
 'projectile-adapter.mjs':['projectile-adapter.mjs','f82863d269ffc825567df32f32288ce812335286c5ac3fe31513543df566af5b'],
 'classic-weapon-kit.mjs':['classic-weapon-kit-premium-factory.candidate.mjs','4845cec14a4892225a18560f302efd4e93e97bbbfe150a7ad9a627318381dd48']
};
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.4 original recall button and actual six-second transfer; unified FX arrival only; no deployment or physical FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{}};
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
  if(Object.hasOwn(routes,rel)){const [file,digest]=routes[rel],b=fs.readFileSync(path.join(__dirname,file));assert.equal(sha(b),digest);const k=name+u.search;report.sourceRows[k]={override:true,sha256:digest,bytes:b.length,served:(report.sourceRows[k]?.served||0)+1};res.writeHead(200,{'Content-Type':'text/javascript','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query+'&premiumEffectFactory=1&livingNightWestThird=1';report.url=url;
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
 // Legal controlled precondition only; genuine UI invokes the existing game action,
 // and actual fixed-step game simulation produces the six-second completion.
 report.recall=await p.evaluate(()=>{
 const h=player,b=bases[h.team],r=heroRadius(h),p0=[];
 for(const distance of [220,250,280])for(let i=0;i<16;i++){const angle=i*Math.PI/8,x=b.x+Math.cos(angle)*distance,y=b.y+Math.sin(angle)*distance;if(free(x,y,r)&&heroes.every(z=>z===h||!alive(z)||D({x,y},z)>(z.team===h.team?55:330))&&towers.every(z=>!alive(z)||z.team===h.team||D({x,y},z)>350))p0.push({x,y})}
 if(!p0.length)throw Error('no legal controlled recall origin');
 const q=p0[0];Object.assign(h,q);rememberPose(h);cam.x=q.x;cam.y=q.y;rememberPose(cam);cameraFree=false;setThirdPerson(false);
 const before={time,x:h.x,y:h.y,base:{x:b.x,y:b.y},distance:D(h,b),hp:h.hp};
 if(!recallEnabled()||!alive(h)||before.distance<115)throw Error('recall precondition');
 paused=false;freezeUntil=0;accumulator=0;document.querySelector('#home').click();
 const started=recallEngine.progress(h,time);if(started===null)throw Error('real button did not start recall');
 const ticks=[];let event=null,arrival=null,departure=null;
 for(let i=0;i<145&&!over;i++){update(.05);let f=fx.filter(x=>x.mode==='rise'&&x.reach===36&&x.max===.72&&x.style===heroStyle(h)).at(-1);
 if(i%20===0)ticks.push({time,progress:recallEngine.progress(h,time),x:h.x,y:h.y});
 if(f){event={...f,a:{...f.a}};arrival=fx.find(x=>x.radius===45&&x.max===.53&&D(x.a,f.a)<1e-6)||null;departure=fx.find(x=>x.radius===34&&x.max===.43&&D(x.a,before)<1e-6)||null;break}
 if(recallEngine.progress(h,time)===null)break;
 }
 paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;
 const after={time,x:h.x,y:h.y,distance:D(h,b),progress:recallEngine.progress(h,time),hp:h.hp};
 const result={before,started,ticks,after,event,arrival:arrival?{a:{...arrival.a},radius:arrival.radius,max:arrival.max,life:arrival.life}:null,departure:departure?{a:{...departure.a},radius:departure.radius,max:departure.max,life:departure.life}:null};
 if(!event||!arrival||!departure||Math.abs(after.time-before.time-6)>.11||after.distance>115||after.progress!==null)throw Error('actual recall completion missing or changed: '+JSON.stringify(result));
 return result;
 });save();
 await p.evaluate(()=>{let original=modernRenderer.render;window.__recallProbe=null;modernRenderer.render=function(w,v,...rest){const f=v.combatFx.filter(f=>f.mode==='rise'&&f.reach===36&&f.max===.72);window.__recallProbe={recalls:f.map(f=>({a:{...f.a},mode:f.mode,style:f.style,reach:f.reach,max:f.max,life:f.life,angle:f.angle})),radii:v.combatFx.filter(f=>f.radius===45&&f.max===.53).map(f=>({a:{...f.a},radius:f.radius,max:f.max,life:f.life})),effects:v.effects.filter(f=>f.r>0).map(f=>({...f})),player:{x:v.player.x,y:v.player.y}};return original.call(this,w,v,...rest)}});
 for(const third of [false,true]){
 await p.evaluate(third=>{cameraFree=false;setThirdPerson(third);thirdYaw=thirdYawGoal=player.angle;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;cam.x=player.x;cam.y=player.y;rememberPose(cam)},third);
 await p.waitForFunction(third=>modernRenderer.info().cameraMode===(third?0:1),third,{timeout:90000});
 for(const [lane,on] of [['A',false],['B',true],['A2',false]]){
 const row=await p.evaluate(async on=>{
 setPremiumEffectFactory(on);const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>s.getEngine().getRenderingCanvas()===$('artScene')&&!s.isDisposed);
 const rows=[];await new Promise((resolve,reject)=>{let n=0;const timer=setTimeout(()=>{scene.onAfterRenderObservable.remove(o);reject(Error('native frame timeout'))},90000),o=scene.onAfterRenderObservable.add(()=>{if(++n<=5)return;const factory=premiumEffectFactoryInspect(),info=modernRenderer.info();rows.push({factory,draws:info.drawCalls,indices:info.activeIndices,resolution:info.resolution,lights:scene.lights.length,materials:scene.materials.length});if(rows.length>=5){clearTimeout(timer);scene.onAfterRenderObservable.remove(o);resolve()}})});
 return {rows,probe:window.__recallProbe,authority:{time,x:player.x,y:player.y,progress:recallEngine.progress(player,time)},view:Array.from(scene.activeCamera.getViewMatrix().m),png:scene.getEngine().getRenderingCanvas().toDataURL('image/png')};
 },on);
 const png=Buffer.from(row.png.split(',')[1],'base64');delete row.png;const name='recall-'+(third?'third':'overhead')+'-'+lane;fs.writeFileSync(path.join(output,name+'.png'),png);report.captures.push({name,third,lane,sha256:sha(png),...row});save();
 }
 }
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),exact=r=>r.probe?.recalls?.filter(f=>f.style===report.recall.event.style&&f.a.x===report.recall.event.a.x&&f.a.y===report.recall.event.a.y).length===1;
 report.groups=[];for(let i=0;i<report.captures.length;i+=3){const[a,b,c]=report.captures.slice(i,i+3);report.groups.push({name:a.name,authority:[a,b,c].every(exact)&&eq(a.probe,b.probe)&&eq(b.probe,c.probe)&&a.probe.radii.length>0&&eq(a.authority,b.authority)&&eq(b.authority,c.authority),view:eq(a.view,b.view)&&eq(b.view,c.view),factory:[a,c].every(l=>l.rows.every(r=>!r.factory.enabled&&r.factory.recalls===0&&r.factory.visuals.instances===0))&&b.rows.every(r=>r.factory.enabled&&r.factory.recalls===1&&r.factory.legacy.acceptedRecallRecords===1&&r.factory.expectedInstances===r.factory.visuals.instances),resources:['resolution','lights','materials'].every(k=>[a,b,c].every(l=>l.rows.every(r=>r[k]===a.rows[0][k])))&&['draws','indices'].every(k=>[a,c].every(l=>l.rows.every(r=>r[k]===a.rows[0][k]))&&b.rows.every(r=>r[k]<=a.rows[0][k]))})}
 report.gates={captures:report.groups.length===2,authority:report.groups.every(g=>g.authority),factory:report.groups.every(g=>g.factory),view:report.groups.every(g=>g.view),resources:report.groups.every(g=>g.resources),allRoutes:Object.keys(routes).every(n=>Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/'+n)&&v.override&&v.served>0)),strictReady:report.readyMs<=90000,noErrors:!report.errors.length};
 report.status=Object.values(report.gates).every(Boolean)?'NATIVE_PASS_PENDING_ART_DEVICE':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
