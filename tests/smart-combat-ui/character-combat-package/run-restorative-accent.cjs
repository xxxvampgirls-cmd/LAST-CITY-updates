// Native smoke of the committed integrated .11.6 arena entry point. No route overrides.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-restorative-accent.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-smart-ui-economy-icons');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const candidateBytes=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(root,route))]));
function verifyInputs(){for(const [route,b] of candidateBytes){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,routes:cfg.routes}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'Actual positive healing with new upward recipient-following green brushstroke; legal real control and natural combat damage, direct committed route, QA kickoff acceleration',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;const generated=new Map();
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 const changed=git('diff','--name-only',cfg.base,'--','arena').trim().split('\n').sort();assert.deepEqual(changed,cfg.changedRoutes.map(r=>'arena/'+r).sort(),'only two shared effect factory files may differ');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 for(const [route,pin] of Object.entries(cfg.routes)){const b=fs.readFileSync(path.join(root,route));assert.equal(sha(b),pin.sha256);assert.equal(blob(b),pin.blob);assert.equal(b.length,pin.bytes);}report.routePins=cfg.routes;report.integratedHead=git('rev-parse','HEAD').trim();report.integratedTree=git('rev-parse','HEAD^{tree}').trim();report.provenance=cfg.provenance;
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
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
 const {captureClassic}=await import('./capture-classic.mjs');
 async function boot(flag,id,fast){
 p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:report.requestedBrowserProfile.dpr,hasTouch:true,isMobile:true,serviceWorkers:'block'});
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

 const target=url+'&'+flag+'=1';await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').tap();
 await p.locator('#lobby [data-page="setup"]:visible').first().click();
 await p.locator('#lobby [data-spell="heal"]:visible').first().click();
 assert.equal(await p.evaluate(()=>profile.spell),'heal');
 await p.locator('#lobby [data-page="home"]:visible').first().click();
 await p.evaluate(fast=>{const stock=update,speed=$('speed'),old=speed.value;
   const authority=()=>({time,score:[...score],bases:bases.map(b=>[b.x,b.y,b.hp,b.max]),towers:towers.map(t=>[t.x,t.y,t.hp,t.max]),heroes:heroes.map(h=>[h.i,h.team,h.x,h.y,h.hp,h.max,h.gold,h.lv,h.level,h.xp,h.dead]),camps:camps.map(c=>[c.kind,c.x,c.y,c.hp,c.max]),bosses:bosses.map(c=>[c.kind,c.x,c.y,c.hp,c.max]),minions:minions.map(m=>[m.team,m.x,m.y,m.hp]),pet:[pet.x,pet.y,pet.hp,pet.summoned]});
   const s=window.__qaKickoff={fast,ticks:0,acceleratedTicks:0,initial:null,end:null,transition:null,firstAccelerated:null,old,restored:null};
   update=function(dt){const was=kickoffActive(),elapsed=kickoff?.elapsed;if(!was)return stock(dt);
     if(!s.initial){s.initial=authority();s.startAt=performance.now();}
     if(fast&&elapsed>=3.25&&speed.value!== '4'){s.firstAccelerated=elapsed;speed.value='4';}
     s.ticks++;if(speed.value==='4')s.acceleratedTicks++;
     const result=stock(dt);
     if(!kickoffActive()){speed.value=old;s.restored=speed.value;s.end=authority();s.transition={elapsed:10,wallMs:performance.now()-s.startAt,actualTicks:s.ticks,warmup:modernRenderer?.info()?.kickoffOwnerWarmup??null,life:modernRenderer?.info()?.lateOwnerLife??null};update=stock;}
     return result;
   };
 },fast);
 const start=Date.now();await p.locator('#lobby [data-action="play"]:visible').first().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 const readyMs=Date.now()-start;
 const observed=await p.evaluate(()=>{const n=window.naturePreviewInspect?.()?.status,t=window.__lcMobileTerrainTiming,nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);const a=window.premiumArchitectureInspect?.(),v=window.natureVertexUploadInspect?.();return {lab:CLASSIC_LAB_BUILD,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,quality:classicHUD.quality,terrain:n?.startupDetail??null,timing:t??null,nav,world:{architecture:a?.groups.map(g=>[g.key,g.items.length,g.actualUVLength,g.expectedUVLength]),nature:v?.groups.map(g=>[g.key,g.items.length,g.witness]),surface:a?.surface?.active},factory:window.premiumEffectFactoryInspect?.()?.enabled??false,profile:{hero:player.i,side,map:idx,initialBases:bases.map(b=>b.hp)}}});
 const kickoffWitness=await p.evaluate(()=>window.__qaKickoff??null);const r={id,readyMs,...observed,kickoffWitness};report.cycles.push(r);save();
 if(!r.terrain)throw Error('actual terrain startup detail missing');
 assert.equal(r.lab,'046.11.6');assert.equal(r.rigs,10);assert.equal(r.backend,'WebGL');assert.equal(r.quality,'Ultra');assert.equal(r.factory,true);
 return r;
 }
 const artifact=process.env.QA_TERRAIN_REPLAY_DIR;if(!artifact)throw Error('verified earlier fixture path missing');
 const json=fs.readFileSync(path.join(artifact,'sakura-ultra2048.json')),png=fs.readFileSync(path.join(artifact,'sakura-ultra2048.png'));
 assert.equal(sha(json),'e5d652688ccae1ca9bff19fbaad83fbcb66ccf8048d2534388dddc2b37cb2690');assert.equal(sha(png),'d15498dc1dc409e79e57059664a44a69a8d7f8ef0aaf6531bedba7bc33c704f3');const meta=JSON.parse(json);assert.equal(sha(Buffer.from(meta.identityCanonical)),meta.identitySHA);
 generated.set('terrain-prebake/sakura-ultra2048.json',json);generated.set('terrain-prebake/sakura-ultra2048.png',png);
 report.bakeArtifact={identitySHA:meta.identitySHA,rgbaSHA:meta.rgbaSHA,pngSHA:meta.pngSHA,bytes:png.length,sourceRun:53038123296};report.status='LOADING';save();
 const actualReplay=r=>r.terrain?.groundBake?.staticPrebake===true&&r.terrain.groundBake.identitySHA===meta.identitySHA&&r.terrain.groundBake.rgbaSHA===meta.rgbaSHA&&r.terrain.groundBake.pngSHA===meta.pngSHA;
 const B=await boot('terrainPrebake','direct-arena',true);
 B.frame=await captureClassic(p,output,'live-heal-start',{mode:'committed-runtime'},report.integratedHead);save();
 const b=B.kickoffWitness;
 const exactRoutes=Object.entries(cfg.routes).every(([route,pin])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const controls=await p.evaluate(()=>({smartCombatUI,smartCombatAim,ult:!!document.querySelector('[data-skill="ult"]'),ready:inMatch&&active3D&&!assetLoading,backend:modernRenderer.info().api}));report.controls=controls;
 const architecture=B.world?.architecture??[],nature=B.world?.nature??[];
 report.gates={exactRoutes,exactExternal,noOverrides:Object.values(report.sourceRows).every(v=>v.override===false),pageAndRoutesNoError:!report.errors.length,nativeFrame:B.frame?.native&&sha(fs.readFileSync(path.join(output,B.frame.name)))===B.frame.sha256,stockKickoff600:b?.ticks===600&&b?.acceleratedTicks>0&&b?.firstAccelerated>=3.25,authority:JSON.stringify(b?.initial)===JSON.stringify(b?.end)&&b?.end?.time===0,restoredSpeed:b?.restored==='1',worldAndNav:B.nav.length===841&&architecture.reduce((n,g)=>n+g[1],0)===20&&architecture.every(g=>g[2]===g[3])&&nature.reduce((n,g)=>n+g[1],0)===152&&B.world.surface===true,gameProfile:B.profile.hero===0&&B.profile.map===0&&B.rigs===10&&B.factory===true,controls:controls.smartCombatUI&&controls.smartCombatAim&&controls.ult&&controls.ready&&controls.backend==='WebGL'};
 report.terrainReplayUsed=actualReplay(B);
 if(Object.values(report.gates).every(Boolean)){
  // Read-only navigation chooses a real visible ground click. No position/HP,
  // cooldown, enemy or time mutation; all movement and attack are trusted inputs.
  await p.evaluate(()=>{window.__healInput=[];window.addEventListener('keydown',e=>{if(e.code==='KeyF')window.__healInput.push({trusted:e.isTrusted,code:e.code,time,hp:player.hp,max:player.max,cd:spellCd})},true)});
  report.heal={travel:[]};save();
  const state=()=>p.evaluate(()=>({time,hp:player.hp,max:player.max,cd:spellCd,id:player.team*5+player.i,spell:profile.spell,actual:window.premiumEffectFactoryInspect(),input:window.__healInput,cues:fx.filter(f=>f.healCue).map(f=>({cue:f.healCue,life:f.life,max:f.max,float:f.float})),stealth:stealthVisual(player).alpha,alive:alive(player),x:player.x,y:player.y,attacker:lockedTarget?.name??null}));
  const stock=await p.evaluate(()=>camps.filter(c=>alive(c)&&c.owner===player.team).sort((a,b)=>D(player,a)-D(player,b)).map(c=>({name:c.name,x:c.x,y:c.y,d:D(player,c)})));
  if(!stock.length)throw Error('no legal live camps');report.heal.camp=stock[0];save();
  // Scarab's real aggro leash is 105 (source PROFILE), whereas previous
  // attempt stopped 203 units from camp and merely held generic attack.
  // Pick an actual walkable, uncovered point INSIDE its home leash, with
  // clear line to the scarab, and let the unmodified neutral AI attack.
  const approach=await p.evaluate(c=>{
   const z=camps.find(z=>z.name===c.name&&z.owner===player.team&&Math.hypot(z.home?.x-c.x,z.home?.y-c.y)<5)||camps.find(z=>z.name===c.name&&z.owner===player.team);
   if(!z||!alive(z)||z.species!=='scarab'||!window.ClassicScarab)return null;
   const leash=ClassicScarab.PROFILE.leash,home=z.home||z,candidates=[];
   for(const r of [55,65,75,85])for(let i=0;i<24;i++){
    const a=i*Math.PI/12,q={x:home.x+Math.cos(a)*r,y:home.y+Math.sin(a)*r};
    if(r>leash-15||!free(q.x,q.y,heroRadius(player))||inCover(q)||!lineClear(z,q)||crossesWater(z,q))continue;
    candidates.push({...q,r,d:D(player,q)});
   }
   candidates.sort((a,b)=>a.d-b.d);
   return candidates.length?{...candidates[0],home:{x:home.x,y:home.y},leash}:null;
  },stock[0]);
  if(!approach)throw Error('no legal uncovered approach inside scarab leash');report.heal.approach=approach;save();
  for(let step=0;step<16;step++){
   const candidate=await p.evaluate(c=>{
    const distance=Math.hypot(c.x-player.x,c.y-player.y);
    if(distance<18||player.max-player.hp>10)return {done:true,distance,hp:player.hp};
    const goal=nearestFree({x:c.x,y:c.y},heroRadius(player)),points=findRoute(player,goal);
    const r=C.getBoundingClientRect();
    for(const point of points.slice(0,1)){
     const d=D(player,point);if(d<5)continue;
     for(const limit of [240,190,140,95,60,35]){
      const k=Math.min(1,limit/d),x=player.x+(point.x-player.x)*k,y=player.y+(point.y-player.y)*k;
      const pos=project3(x,y),cx=r.left+pos.x*r.width/CW,cy=r.top+pos.y*r.height/CH;
      if(document.elementFromPoint(cx,cy)===C&&cx>0&&cy>0&&cx<innerWidth&&cy<innerHeight&&D(player,{x,y})>15)return {done:false,cx,cy,x,y,time,ox:player.x,oy:player.y,distance,hp:player.hp};
     }
    }
    return {done:false,error:'no unobstructed projected legal route waypoint',distance,hp:player.hp};
   },approach);
   report.heal.travel.push(candidate);save();
   if(candidate.done)break;if(candidate.error)throw Error(candidate.error);
   await p.mouse.click(candidate.cx,candidate.cy);
   await p.waitForFunction(q=>Math.hypot(player.x-q.ox,player.y-q.oy)>20||time>q.time+2,candidate,{timeout:30000});
   await p.waitForFunction(q=>time>q.time+1.4||Math.hypot(player.x-q.x,player.y-q.y)<25,candidate,{timeout:30000});
  }
  const approaching=await state();report.heal.approaching=approaching;save();if(approaching.max-approaching.hp<10&&Math.hypot(approaching.x-approach.home.x,approaching.y-approach.home.y)>=approach.leash-5)throw Error("never reached actual scarab leash");
  // Switch camera before provoking combat, so shader warmup cannot consume
  // the short actual heal window. Same original frame readiness capture gate.
  await p.evaluate(()=>{setThirdPerson(true);window.__qaStablePerspective=0});
  await p.waitForFunction(()=>{
   const B=window.BABYLON,stats=window.LAST_CITY_TEST?.performance()?.stats,canvas=document.getElementById('artScene'),mode=B?.Camera?.PERSPECTIVE_CAMERA;
   const scenes=(B?.Engine?.Instances||B?.EngineStore?.Instances||[]).flatMap(e=>e.scenes).filter(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
   const scene=scenes.length===1?scenes[0]:null,cam=scene?.activeCamera,pos=stats?.cameraPosition;
   const ok=thirdPerson&&canvas&&!canvas.hidden&&scene?.isReady()&&cam&&cam.mode===mode&&stats?.cameraMode===mode&&pos&&['x','y','z'].every(k=>Math.abs(cam.position[k]-pos[k])<.01)&&stats?.dayNight?.phase;
   window.__qaStablePerspective=ok?(window.__qaStablePerspective||0)+1:0;return window.__qaStablePerspective>=3;
  },null,{timeout:30000,polling:'raf'});
  if(approaching.max-approaching.hp<10){
   // Record actual AI targeting and damage, rather than attack blindly.
   report.heal.neutralWitness=[];
   for(let i=0;i<24;i++){
    const q=await p.evaluate(c=>{
     const z=camps.find(z=>z.name===c.name&&z.owner===player.team);
     return {time,hp:player.hp,max:player.max,player:{x:player.x,y:player.y},cover:inCover(player),stealth:stealthVisual(player).alpha,alive:alive(player),camp:z&&{x:z.x,y:z.y,hp:z.hp,mode:z.scarab?.mode,target:z.scarab?.target===player,attacker:z.attacker===player,leash:D(z.home||z,player),clear:lineClear(z,player),pending:pendingHits.filter(h=>h.a===z&&h.b===player).length}};
    },stock[0]);report.heal.neutralWitness.push(q);save();
    if(q.alive&&q.max-q.hp>=10&&q.hp>90&&q.stealth===1)break;
    if(!q.alive||q.camp?.hp<=0)throw Error('natural neutral encounter unreachable or ended');
    await p.waitForFunction(t=>time>t+.35,q.time,{timeout:20000});
   }
  }
  await p.waitForFunction(()=>alive(player)&&player.max-player.hp>=10&&player.hp>90&&stealthVisual(player).alpha===1&&spellCd<=time&&window.premiumEffectFactoryInspect?.()?.healRequested&&window.premiumEffectFactoryInspect?.()?.heals===0,null,{timeout:30000});
  report.heal.before=await state();save();
  report.heal.beforeFrame=await captureClassic(p,output,'live-heal-before',{mode:'natural-damage-before'},report.integratedHead);save();
  await p.keyboard.press('KeyF');
  await p.waitForFunction(()=>window.premiumEffectFactoryInspect?.()?.heals===1&&fx.some(f=>f.healCue?.owner===player.team*5+player.i),null,{timeout:30000});
  const active=await state();report.heal.active=active;save();
  await p.waitForFunction(()=>fx.some(f=>f.healCue?.owner===player.team*5+player.i&&f.life<=.72&&f.life>=.40)&&window.premiumEffectFactoryInspect?.()?.heals===1,null,{timeout:30000});
  report.heal.activeFrame=await captureClassic(p,output,'live-heal-active',{mode:'trusted-positive-heal'},report.integratedHead);save();
  const captured=await state();report.heal.captured=captured;save();
  await p.waitForFunction(()=>window.premiumEffectFactoryInspect?.()?.heals===0&&!fx.some(f=>f.healCue),null,{timeout:60000});
  const after=await state();report.heal.after=after;
  report.heal.afterFrame=await captureClassic(p,output,'live-heal-expired',{mode:'actual-expiry'},report.integratedHead);
  const key=active.input[0],cue=active.cues[0]?.cue,near=(a,b)=>Math.abs(a-b)<1e-6;
  report.heal.gates={trusted:key?.trusted===true&&key.code==='KeyF',naturalDamage:key?.max-key?.hp>=10&&key.hp>0&&report.heal.travel.length>0,exactGain:cue?.owner===active.id&&near(cue.amount,Math.min(90,key.max-key.hp)),unchangedCooldown:near(active.cd,key.time+22)&&near(after.cd,active.cd),actualOwner:active.stealth===1&&active.alive&&active.actual.heals===1&&captured.actual.heals===1&&captured.cues.length===1,naturalExpiry:after.actual.heals===0&&after.cues.length===0,capacity:active.actual.expectedInstances===active.actual.visuals.instances&&captured.actual.expectedInstances===captured.actual.visuals.instances&&[active,captured].every(q=>q.actual.expectedInstances!==3||(q.actual.visuals.drawBatches<=2&&q.actual.visuals.triangles<=696)),frames:[report.heal.beforeFrame,report.heal.activeFrame,report.heal.afterFrame].every(f=>f.native&&sha(fs.readFileSync(path.join(output,f.name)))===f.sha256),noError:!report.errors.length};
  report.gates.liveHeal=Object.values(report.heal.gates).every(Boolean);save();
 }else report.gates.liveHeal=false;
 report.status=Object.values(report.gates).every(Boolean)?'LIVE_HEAL_NATIVE_PASS_NOT_RELEASE':'HOLD';save();console.log(JSON.stringify(report.gates),JSON.stringify(report.heal?.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
