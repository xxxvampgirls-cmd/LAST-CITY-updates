// Exact .11.5 triple Sakura candidate: final existing 3D natural-match regression.
// No engine/world/asset overrides, no media downloads, no device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./native-pins.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_TRIPLE_NATIVE_OUT||'los-shelter-hero-defense-native-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const {transform}=require('./transform.cjs');
fs.mkdirSync(output,{recursive:true});
const report={scope:'exact .11.5 triple index override, actual rendered natural 5x5 native regression on emulated phone DPR; no deployment or physical FPS/60/120 claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);const candidate=transform(base);assert.equal(sha(candidate),cfg.candidateIndex.sha256);assert.equal(blob(candidate),cfg.candidateIndex.blob);assert.equal(candidate.length,cfg.candidateIndex.bytes);for(const [name,digest]of Object.entries(cfg.files||{}))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);report.candidate=cfg.candidateIndex;report.priorCpuParity=cfg.previousCpuParity;if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(rel==='index.html'){const k=name+u.search;report.sourceRows[k]={override:true,sha256:sha(candidate),blob:blob(candidate),bytes:candidate.length,served:(report.sourceRows[k]?.served||0)+1};res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Content-Length':candidate.length,'Cache-Control':'no-store'});res.end(candidate);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=process.env.QA_PHONE_DPR!=='0';report.requestedBrowserProfile={viewport:[832,384],dpr:phoneProfile?2.8125:1.44,phoneProfile};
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
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:0,map:0,tutorial:'complete',companions:{0:'fox'}}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.strictReady90s=report.readyMs<=90000;
 report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,heroes:heroes.length,backend:modernRenderer.info().api,map:idx,species:player.companionSpecies,profile:{coins:profile.coins,matches:profile.matches,wins:profile.wins},bases:bases.map(b=>b.hp),score:score.slice(),renderedFrames:modernRenderer.renderedFrames}));
 assert.ok(report.ready.valid&&report.ready.lab==='046.11.5'&&report.ready.hero===0&&report.ready.side===0&&report.ready.map===0&&report.ready.rigs===10&&report.ready.heroes===10&&report.ready.backend==='WebGL'&&report.ready.species==='fox');save();
 const quality=()=>p.evaluate(()=>{const s=modernRenderer.info(),c=$('artScene'),opts=$('classicQuality'),u=new URLSearchParams(location.search);return {requested:u.get('quality'),hud:classicHUD.quality,dom:opts?.value,stored:localStorage.getItem('last-city.classic.quality'),enginePreset:s.quality,engineReportedResolution:s.resolution,engineScale:s.scale,mobile:s.mobile,shadows:s.shadows,longShadows:classicHUD.longShadows,frameCap:classicHUD.limit,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,canvasClient:[c.clientWidth,c.clientHeight],raw:[c.width,c.height],expectedNative:[Math.max(1,Math.round(c.clientWidth*devicePixelRatio/2)*2),Math.max(1,Math.round(c.clientHeight*devicePixelRatio/2)*2)],nativeFlag:u.get('native')}});
 report.qualityInitial=await quality();save();
 const {captureClassic}=await import('./capture-classic.mjs'),{captureNaturalMatch}=await import('./capture-natural-match.mjs');const capturePinned=(page,dir,label,checkpoint,commit)=>captureClassic(page,dir,label,{...checkpoint,candidate:cfg.candidateIndex.sha256},commit);
 async function captureFrozen(label,checkpoint){
  const prev=await p.evaluate(()=>{let x={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return x});
  try{return await capturePinned(p,output,label,checkpoint,cfg.base)}
  finally{await p.evaluate(x=>{paused=x.paused;freezeUntil=x.freezeUntil;accumulator=x.accumulator},prev)}
 }
 report.initialFrame=await captureFrozen('initial-native',{scenario:'TRIPLE_READY_SAKURA',candidate:cfg.candidateIndex.sha256});report.checkpoints=[];save();
 let nextPeriodic=90;
 report.match=await captureNaturalMatch(p,output,cfg.base,capturePinned,{maxChunks:480,maxCombatShots:4,observeContacts:false,observePriorFx:false,onProgress:async ({rows,shots})=>{
  report.match={rows,shots,complete:false};const row=rows.at(-1);save();
  // Existing loop renders actual gameplay. Additional sparse mid/late native frames
  // demonstrate that this is not merely a CPU simulation, without pausing for every chunk.
  if(!row.over&&row.time>=nextPeriodic&&report.checkpoints.length<5){const frame=await captureFrozen('native-match-'+report.checkpoints.length,{scenario:'NATURAL_5X5_PERIODIC',time:row.time,score:row.score,minions:row.minions,candidate:cfg.candidateIndex.sha256});report.checkpoints.push(frame);nextPeriodic=row.time+90;save()}
 }});
 const rows=report.match.rows,last=rows.at(-1);assert.ok(report.match.complete&&last?.over&&last?.audit?.settled,'natural terminal not reached');
 await p.locator('#result [data-action="retry"]').waitFor({state:'visible',timeout:30000});await p.screenshot({path:path.join(output,'native-result.png')});
 const resultPng=fs.readFileSync(path.join(output,'native-result.png'));report.resultImage={name:'native-result.png',sha256:sha(resultPng),bytes:resultPng.length,resolution:[resultPng.readUInt32BE(16),resultPng.readUInt32BE(20)]};
 report.qualityTerminal=await quality();
 report.terminal=await p.evaluate(()=>({time,over,settled,baseHp:bases.map(b=>b.hp),score:score.slice(),heroes:heroes.length,profile:{coins:profile.coins,matches:profile.matches,wins:profile.wins},saved:(()=>{const q=JSON.parse(localStorage.getItem('last-city-profile-v03')||'{}');return {coins:q.coins,matches:q.matches,wins:q.wins}})(),resultText:$('result').innerText.slice(0,500),rigs:modernRenderer.info().riggedHeroes,renderedFrames:modernRenderer.renderedFrames}));
 const win=last.winner===report.ready.side,reward=win?150:45;
 const bridgePhases=new Set(rows.flatMap(r=>r.audit.bridgeRows.map(b=>b.phase)));
 report.summary={heroBlockedSamples:rows.reduce((n,r)=>n+r.audit.blockedHero.length,0),minionBlockedSamples:rows.reduce((n,r)=>n+r.audit.blockedMinion.length,0),unexplainedHeroBlockedSamples:rows.reduce((n,r)=>n+r.audit.blockedHero.filter(z=>!z.bridgeEvac).length,0),unexplainedMinionBlockedSamples:rows.reduce((n,r)=>n+r.audit.blockedMinion.filter(z=>!z.bridgeEvac&&!z.bridgeWorking).length,0),bridgePhases:[...bridgePhases],minAvailable:Math.min(...rows.map(r=>r.audit.available)),navSearches:last.audit.navSearches,navExpanded:last.audit.navExpanded,combatFrames:report.match.shots.length,periodicFrames:report.checkpoints.length,firstRenderFrames:report.ready.renderedFrames,lastRenderFrames:report.terminal.renderedFrames};
 const tiers=[report.qualityInitial,...rows.map(r=>r.audit.quality),report.qualityTerminal],frames=[report.initialFrame,...report.match.shots,...report.checkpoints];
 const sameNative=q=>q&&q.raw.join(',')===q.expectedNative.join(',')&&q.engineReportedResolution===q.raw.join('×');
 function pngExact(frame){const b=fs.readFileSync(path.join(output,frame.name));return b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&sha(b)===frame.sha256&&b.readUInt32BE(16)===frame.resolution[0]&&b.readUInt32BE(20)===frame.resolution[1];}
 report.gates={actualUltra:tiers.every(q=>q?.requested?.toLowerCase()==='ultra'&&q.hud==='Ultra'&&q.dom==='Ultra'&&q.stored==='Ultra'&&q.longShadows===true),actualNativeResolution:tiers.every(q=>q?.nativeFlag==='1'&&sameNative(q)),phoneProfileObserved:phoneProfile&&tiers.every(q=>q?.viewport?.join(',')==='832,384'&&q.dpr===2.8125&&q.raw.join(',')==='2340,1080')&&frames.every(f=>f.dpr===2.8125&&f.resolution.join(',')==='2340,1080'),combatPNGs:report.match.shots.length>0&&frames.every(pngExact),exactCandidateIndex:Object.entries(report.sourceRows).some(([k,v])=>k.startsWith('/index.html?')&&v.override&&v.sha256===cfg.candidateIndex.sha256&&v.served>0)&&Object.entries(report.sourceRows).filter(([k,v])=>v.override).every(([k])=>k.startsWith('/index.html?')||k==='/index.html'),sourceAndPageErrors:!report.errors.length,fullMatch:report.match.complete&&report.terminal.over&&report.terminal.settled&&report.terminal.heroes===10&&report.terminal.baseHp.some(b=>b<=0),nativeThroughout:rows.every(r=>r.audit.rigs===10&&r.audit.backend==='WebGL'&&r.audit.valid)&&report.initialFrame.native&&report.match.shots.some(s=>s.native)&&report.checkpoints.some(s=>s.native)&&report.terminal.renderedFrames>report.ready.renderedFrames,actorAndNavFinite:rows.every(r=>r.audit.invalidActors===0&&r.audit.invalidNav===0&&Number.isFinite(r.audit.navSearches)&&Number.isFinite(r.audit.navExpanded))&&rows.every((r,i)=>i===0||r.audit.navSearches>=rows[i-1].audit.navSearches&&r.audit.navExpanded>=rows[i-1].audit.navExpanded)&&last.audit.navSearches>0,bridgeAvailability:rows.every(r=>r.audit.bridgeRows.length===3&&r.audit.available>=1&&r.audit.passable>=1&&r.audit.bridgeRows.every(b=>Number.isFinite(b.hp)&&b.hp>=0&&b.hp<=b.max)),terrainSamplesClear:report.summary.unexplainedHeroBlockedSamples===0&&report.summary.unexplainedMinionBlockedSamples===0,economy:report.terminal.profile.matches===report.ready.profile.matches+1&&report.terminal.profile.wins===report.ready.profile.wins+(win?1:0)&&report.terminal.profile.coins===report.ready.profile.coins+reward&&JSON.stringify(report.terminal.profile)===JSON.stringify(report.terminal.saved),resultVisible:report.terminal.resultText.includes(win?'ПОБЕДА':'ПОРАЖЕНИЕ')};
 report.functionalPass=Object.entries(report.gates).filter(([k])=>k!=='phoneProfileObserved').every(([,v])=>v);
 report.timingStatus=report.strictReady90s?'SOFTWARE_READY_WITHIN_90S_HOLD_PHYSICAL_DEVICE':'SOFTWARE_READY_TIMING_HOLD_OVER_90S';
 report.status=report.functionalPass&&report.gates.phoneProfileObserved?'NATIVE_TRIPLE_FULL_MATCH_PASS_HOLD_PHYSICAL_DEVICE':report.functionalPass?'FUNCTIONAL_PASS_PHONE_PROFILE_HOLD':'HOLD';
 save();console.log(JSON.stringify({functionalPass:report.functionalPass,timingStatus:report.timingStatus,gates:report.gates}));if(!report.functionalPass||!report.gates.phoneProfileObserved)process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
