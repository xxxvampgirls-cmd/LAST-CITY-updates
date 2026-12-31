// Existing exact .11.6 test runner derivative: isolated Oni directional and startup attribution.
// Identical pinned combined UI/engine routes; no world/model overrides or phone FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_DIRECTIONAL_OUT||process.env.QA_ECONOMY_OUT||'qa-oni-directional');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const candidate=fs.readFileSync(path.join(__dirname,'index.candidate.html'));
const engineCandidate=fs.readFileSync(path.join(__dirname,'babylon-engine.candidate.mjs'));
function verifyInputs(){for(const [bytes,p] of [[candidate,cfg.candidateIndex],[engineCandidate,cfg.candidateEngine]]){assert.equal(sha(bytes),p.sha256);assert.equal(blob(bytes),p.blob);assert.equal(bytes.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,candidate:cfg.candidateIndex}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'One changed exact .11.6 Oni directional entry retry: trusted mouse Play, SyntheticPointerActions retained only for independent touch release; per-predicate native witness',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.candidate=cfg.candidateIndex;report.provenance=cfg.provenance;report.priorNative=cfg.priorNative;report.touchProfile={syntheticPointerActions:true,scope:'one trusted aim pointer release while stick remains'};report.candidateEngine=cfg.candidateEngine;
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(rel==='index.html'){const k=name+u.search;report.sourceRows[k]={override:true,sha256:sha(candidate),blob:blob(candidate),bytes:candidate.length,served:(report.sourceRows[k]?.served||0)+1};res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Content-Length':candidate.length,'Cache-Control':'no-store'});res.end(candidate);return;}
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const override=rel==='babylon-engine.mjs';if(override)assert.equal(observed,cfg.engineOriginalBlob);const b=override?engineCandidate:baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={override,blob:blob(b),sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-features=SyntheticPointerActions']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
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
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:3,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').click();
 const {installStartupEntryWitness}=await import('./startup-entry.mjs');
 report.startupWitness=[];report.startupInput='Single trusted Playwright locator.click (mouse), Chromium SyntheticPointerActions retained solely for selective touch release';
 p.on('console',msg=>{const t=msg.text();if(t.startsWith('LC_ENTRY_WITNESS ')){try{const row=JSON.parse(t.slice(17));if(report.startupWitness.length<330){report.startupWitness.push(row);save()}}catch(e){report.errors.push('startup-witness parse:'+e.message)}}});
 await installStartupEntryWitness(p);save();
 const start=Date.now();let playError=null;
 try{await play().click({timeout:45000});}catch(e){playError=String(e.message||e);report.playError=playError;save();}
 // Same exact readiness predicate and original 300s maximum. No force,
 // fallback event, timeout extension or second lobby Play.
 await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.strictReady90s=report.readyMs<=90000;
 report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,heroes:heroes.length,backend:modernRenderer.info().api,map:idx,species:player.companionSpecies,profile:{coins:profile.coins,matches:profile.matches,wins:profile.wins},bases:bases.map(b=>b.hp),score:score.slice(),renderedFrames:modernRenderer.renderedFrames}));
 assert.ok(report.ready.valid&&report.ready.lab==='046.11.6'&&report.ready.hero===3&&report.ready.side===0&&report.ready.map===0&&report.ready.rigs===10&&report.ready.heroes===10&&report.ready.backend==='WebGL');save();
 const quality=()=>p.evaluate(()=>{const s=modernRenderer.info(),c=$('artScene'),opts=$('classicQuality'),u=new URLSearchParams(location.search);return {requested:u.get('quality'),hud:classicHUD.quality,dom:opts?.value,stored:localStorage.getItem('last-city.classic.quality'),enginePreset:s.quality,engineReportedResolution:s.resolution,engineScale:s.scale,mobile:s.mobile,shadows:s.shadows,longShadows:classicHUD.longShadows,frameCap:classicHUD.limit,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,canvasClient:[c.clientWidth,c.clientHeight],raw:[c.width,c.height],expectedNative:[Math.max(1,Math.round(c.clientWidth*devicePixelRatio/2)*2),Math.max(1,Math.round(c.clientHeight*devicePixelRatio/2)*2)],nativeFlag:u.get('native')}});
 report.qualityInitial=await quality();save();

 report.startup=await p.evaluate(()=>window.__lcMobileTerrainTiming??null);report.natureStartup=await p.evaluate(()=>window.naturePreviewInspect?.()?.status?.startupDetail??null);save();
 report.entryFinal=await p.evaluate(()=>window.__lcStartupEntryWitness?.snapshot());
 await p.evaluate(()=>window.__lcStartupEntryWitness?.stop());save();
 const input=report.startupWitness.filter(r=>r.kind==='play-capture'&&r.event?.type==='click'&&r.event?.trusted===true&&r.event.pointerType==='mouse'&&r.event.target==='play');
 report.trustedPlayObserved=input.length===1&&report.entryFinal?.ready===true&&report.playError==null;
 assert.ok(report.trustedPlayObserved,'actual one trusted mouse Play and ready six-predicate witness required');
 const {nativeProfileGate,validateStartup}=await import('./quick-progress.mjs');const {probeOniDirectional}=await import('./oni-directional-probe.mjs');
 report.directional=await probeOniDirectional(p,output,{candidate:cfg.candidateIndex.sha256,readinessMs:report.readyMs});save();
 const exactIndex=Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/index.html'&&v.override===true&&v.sha256===cfg.candidateIndex.sha256&&v.blob===cfg.candidateIndex.blob&&v.served>0);
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const exactEngine=Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/babylon-engine.mjs'&&v.override===true&&v.sha256===cfg.candidateEngine.sha256&&v.blob===cfg.candidateEngine.blob&&v.served>0);
 const rawFrames=report.directional.frames.every(f=>{const b=fs.readFileSync(path.join(output,f.name));return sha(b)===f.sha256&&b.readUInt32BE(16)===f.resolution[0]&&b.readUInt32BE(20)===f.resolution[1]&&b.length===f.bytes});
 report.qualityFinal=await quality();
 report.gates={actualGame:report.ready.valid&&report.ready.lab==='046.11.6'&&report.ready.rigs===10&&report.ready.backend==='WebGL',exactIndex,exactEngine,exactExternal,pageAndRoutesNoError:!report.errors.length,actualHUDUltra:[report.qualityInitial,report.qualityFinal].every(q=>q.hud==='Ultra'&&q.dom==='Ultra'&&q.stored==='Ultra'),actualNativeResolution:[report.qualityInitial,report.qualityFinal].every(nativeProfileGate),nativeHUDFrames:rawFrames&&report.directional.frames.length===5,startupAttribution:validateStartup(report.startup),strictReady90s:report.strictReady90s,trustedPlayObserved:report.trustedPlayObserved===true,directional:report.directional.status==='CONTROLLED_NATIVE_DIRECTIONAL_PASS_ART_DEVICE_PENDING'};
 report.status=Object.values(report.gates).every(Boolean)?'DIRECTIONAL_NATIVE_PASS_HOLD_PHYSICAL_DEVICE_AND_ART':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1;
  if(p&&report.startupWitness){try{report.entryFinal=await Promise.race([p.evaluate(()=>window.__lcStartupEntryWitness?.snapshot()),new Promise(resolve=>setTimeout(()=>resolve({error:'page witness blocked after terminal original timeout'}),5000))]);}catch(error){report.entryFinal={error:String(error.message||error)}}save();}
 }
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
