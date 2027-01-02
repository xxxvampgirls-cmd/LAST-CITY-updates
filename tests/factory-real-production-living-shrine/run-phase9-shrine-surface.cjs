// Existing native runner derivative, exact P9 A/B arena trees. No runtime route overrides; genuine stock controlled shrine, not natural full match or phone FPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const historicalPins=require('./pins-integrated-ground.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_SHRINE_OUT||'qa-living-shrine');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const ARM=process.env.QA_SHRINE_ARM;if(!['baseline','candidate'].includes(ARM))throw Error('QA_SHRINE_ARM must be baseline or candidate');
const BASE='dcf2e39d13e5f6f13f022d7b3ce58e9958fbe0a5',CANDIDATE='8333f989d1d065fa86c26c79b78e1844e01f45af',expectedArm=ARM==='baseline'?BASE:CANDIDATE;
const fixtureRepo=path.resolve(__dirname,'../..'),fixtureGit=(...a)=>execFileSync('git',a,{cwd:fixtureRepo,maxBuffer:32*1024*1024});
const armBytes=rel=>execFileSync('git',['show',expectedArm+':arena/'+rel],{cwd:repo,maxBuffer:32*1024*1024});
// The Node fixture may deliberately run from a baseline-derived checkout
// even when serving a candidate target worktree. Never import its arena
// probe by relative path: both arms use the same immutable candidate oracle.
const oraclePin={ref:CANDIDATE,path:'arena/natural-world-final-structural-probe.mjs',blob:'c6ed8b21524ec18ec64742a94a35dd51a14fda55',sha256:'00bd5fd5b2f30eb33af93dfb01ab80ca8a28148916481f87d38e926b6598a8c2',bytes:6509};
const oracleBytes=execFileSync('git',['show',oraclePin.ref+':'+oraclePin.path],{cwd:repo,maxBuffer:1024*1024});
assert.equal(oracleBytes.length,oraclePin.bytes,'oracle bytes drift');assert.equal(blob(oracleBytes),oraclePin.blob,'oracle blob drift');assert.equal(sha(oracleBytes),oraclePin.sha256,'oracle SHA drift');
async function verifyOracle(){
 const m=await import('data:text/javascript;base64,'+oracleBytes.toString('base64'));
 assert.equal(typeof m.createNativeTerrainHeight,'function');
 const B={VertexBuffer:{PositionKind:'position'}},scene={meshes:[{name:'garden paths',getTotalIndices:()=>3,getVerticesData:()=>[0,1,0,2,1,0,0,1,2],getIndices:()=>[0,1,2],computeWorldMatrix(){},getWorldMatrix(){return {m:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}}}]};
 const p=m.createNativeTerrainHeight(B,scene,{x:0,z:0,radius:4});
 assert.equal(typeof p.support,'function','pinned triangle oracle capability missing');
 assert.equal(p.support([0,0,0,2,0,0,0,0,2],[0,1,2])?.height,1,'pinned triangle oracle capability test failed');
 return m.createNativeTerrainHeight;
}
const routeNames=[...new Set([...Object.keys(historicalPins.routePins),'/babylon-engine.mjs','/natural-world-final-structural-probe.mjs'])];
const routePins=Object.fromEntries(routeNames.map(url=>{const b=armBytes(url==='/'?'index.html':url.slice(1));return [url,{bytes:b.length,sha256:sha(b),blob:blob(b)}]}));
const cfg={...historicalPins,base:BASE,tree:'d0494dd7603957d820b648d3a48aa8fd412c813b',routePins,candidateIndex:routePins['/'],indexSha256:routePins['/'].sha256,indexBlob:routePins['/'].blob,query:'quality=Ultra&gpu=0&native=1&hero=4&ordinaryShrineNativeAudit=1&worldAudit=1&renderCategories=1&startupDetail=1&audioLifecycle=0',changedRoutes:ARM==='baseline'?[]:git('diff','--name-only',BASE,expectedArm,'--','arena').trim().split(/\r?\n/).filter(Boolean)};
const routeSpec=cfg,candidate=fs.readFileSync(path.join(root,'index.html'));
for(const [url,pin] of Object.entries(routeSpec.routePins)){const b=fs.readFileSync(path.join(root,url==='/'?'index.html':url.slice(1)));assert.equal(b.length,pin.bytes,url);assert.equal(sha(b),pin.sha256,url);assert.equal(blob(b),pin.blob,url);}
function verifyInputs(){assert.equal(sha(candidate),cfg.candidateIndex.sha256);assert.equal(blob(candidate),cfg.candidateIndex.blob);assert.equal(candidate.length,cfg.candidateIndex.bytes);assert.equal(git('rev-parse','HEAD:arena').trim(),git('rev-parse',expectedArm+':arena').trim(),'exact target arena tree required');assert.equal(git('status','--porcelain','--untracked-files=all','--','arena').trim(),'','dirty runtime forbidden');for(const name of ['run-phase9-shrine-surface.cjs','capture-phase9-shrine-surface.mjs','capture-ground-classic.mjs','pins-integrated-ground.json']){const rel='tests/factory-real-production-living-shrine/'+name,b=fs.readFileSync(path.join(__dirname,name)),pinned=fixtureGit('show','HEAD:'+rel);assert.ok(b.equals(pinned),'fixture source not committed '+name);}}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,candidate:cfg.candidateIndex}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'Exact P9 controlled stock Tanuki authority and actual stock-tick rendered collapse/settle, source A/B, not a natural full match or phone FPS',status:'HOLD',arm:ARM,expectedArm,fixtureHead:fixtureGit('rev-parse','HEAD').toString().trim(),base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 const oracleFactory=await verifyOracle();report.oracle={...oraclePin,capabilityVerified:true};
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.deepEqual(git('diff','--name-only',cfg.base,'--','arena').trim().split(/\r?\n/).filter(Boolean).sort(),cfg.changedRoutes.slice().sort(),'exact integrated runtime changes only');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.integratedHead=git('rev-parse','HEAD').trim();report.integratedTree=git('rev-parse','HEAD^{tree}').trim();report.candidate=cfg.candidateIndex;report.routePins=routeSpec.routePins;const asset=routeSpec.requiredExistingAssets['/assets/world/Buildings/Temple1.glb'];const bytes=fs.readFileSync(path.join(repo,asset.repoPath));assert.equal(sha(bytes),asset.sha256);assert.equal(blob(bytes),asset.gitBlob);report.existingTemple={sha256:sha(bytes),blob:blob(bytes),bytes:bytes.length};
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const b=fs.readFileSync(f),observed=blob(b);assert.equal(observed,tree.get('arena/'+rel),'integrated blob mismatch '+rel);
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={override:false,blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(rel).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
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
 await p.addInitScript(()=>{
 const observation={firstVisible:null,preparing:null,ready:null,firstChecked:null,lastVisible:null};
 function sample(){try{const now=performance.now(),visible=window.canPrepareLivingShrineVisual?.()===true,s=window.livingShrineVisualIntegrationStatus?.();if(!s)return;if(observation.firstChecked===null)observation.firstChecked=now;if(visible){observation.firstVisible??=now;observation.lastVisible=now;}if(s.preparing)observation.preparing??=now;if(s.ready){observation.ready??=now;}}catch(_){}}
 const loop=()=>{sample();if(observation.ready===null)requestAnimationFrame(loop)};
 window.__qaShrinePrep={snapshot(){sample();return {...observation,resolution:'passive RAF brackets, not exact CPU duration'};}};
 requestAnimationFrame(loop);
 });
 await p.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:4,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});
 const play=()=>p.locator('#lobby [data-action="play"]:visible').first();
 report.status='LOADING';report.captures=[];save();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').tap();
 const start=Date.now();await play().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 report.readyMs=Date.now()-start;report.strictReady90s=report.readyMs<=90000;
 report.ready=await p.evaluate(()=>({valid,lab:CLASSIC_LAB_BUILD,release:CLASSIC_RELEASE,hero:player.i,side,rigs:modernRenderer.info().riggedHeroes,heroes:heroes.length,backend:modernRenderer.info().api,map:idx,species:player.companionSpecies,profile:{coins:profile.coins,matches:profile.matches,wins:profile.wins},bases:bases.map(b=>b.hp),score:score.slice(),renderedFrames:modernRenderer.renderedFrames}));
 assert.ok(report.ready.valid&&report.ready.lab==='046.11.6'&&report.ready.release==='190.0'&&report.ready.hero===4&&report.ready.side===0&&report.ready.map===0&&report.ready.rigs===10&&report.ready.heroes===10&&report.ready.backend==='WebGL');save();
 const quality=()=>p.evaluate(()=>{const s=modernRenderer.info(),c=$('artScene'),opts=$('classicQuality'),u=new URLSearchParams(location.search);return {requested:u.get('quality'),hud:classicHUD.quality,dom:opts?.value,stored:localStorage.getItem('last-city.classic.quality'),enginePreset:s.quality,engineReportedResolution:s.resolution,engineScale:s.scale,mobile:s.mobile,shadows:s.shadows,longShadows:classicHUD.longShadows,frameCap:classicHUD.limit,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,canvasClient:[c.clientWidth,c.clientHeight],raw:[c.width,c.height],expectedNative:[Math.max(1,Math.round(c.clientWidth*devicePixelRatio/2)*2),Math.max(1,Math.round(c.clientHeight*devicePixelRatio/2)*2)],nativeFlag:u.get('native')}});
 report.qualityInitial=await quality();save();

 const {capturePhase9ShrineSurface}=await import('./capture-phase9-shrine-surface.mjs');report.shrine=await capturePhase9ShrineSurface(p,output,report.integratedHead,report,save,{arm:ARM,repo,oracleFactory});save();
 const exactRoutes=Object.entries(routeSpec.routePins).every(([k,v])=>Object.entries(report.sourceRows).some(([url,row])=>url.split('?')[0]===(k==='/'?'/index.html':k)&&row.override===false&&row.blob===v.blob&&row.sha256===v.sha256&&row.bytes===v.bytes));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const frames=[...new Map([...(report.shrine.frames||[]),...(report.shrine.mirrorFrame?[report.shrine.mirrorFrame]:[]),...(report.shrine.expiredFrame?[report.shrine.expiredFrame]:[]),...(report.shrine.settleFrames||[]),...(report.shrine.dayClose?[report.shrine.dayClose]:[]),...(report.shrine.nightClose?[report.shrine.nightClose]:[])].map(f=>[f.name,f])).values()];
 const rawFrames=frames.every(f=>{const b=fs.readFileSync(path.join(output,f.name));return sha(b)===f.sha256&&b.readUInt32BE(16)===f.resolution[0]&&b.readUInt32BE(20)===f.resolution[1]});
 report.qualityFinal=await quality();
 const deviceLike=q=>q.viewport[0]===832&&q.viewport[1]===384&&Math.abs(q.dpr-1.44)<=1e-6&&q.raw[0]===1198&&q.raw[1]===552&&q.nativeFlag==='1';
 report.gates={actualGame:report.ready.valid&&report.ready.lab==='046.11.6'&&report.ready.release==='190.0'&&report.ready.hero===4&&report.ready.rigs===10&&report.ready.backend==='WebGL',exactRoutes,exactExternal,noOverrides:Object.values(report.sourceRows).every(r=>!r.override),pageAndRoutesNoError:!report.errors.length,actualHUDUltra:[report.qualityInitial,report.qualityFinal].every(q=>q.hud==='Ultra'&&q.dom==='Ultra'&&q.stored==='Ultra'),nativeDiagnostic:[report.qualityInitial,report.qualityFinal].every(deviceLike),nativeFrames:rawFrames&&frames.length===16,strictReady90s:report.strictReady90s,controlledShrine:report.shrine.status==='CONTROLLED_NATIVE_TECH_PASS_ART_PENDING'};
 report.status=Object.values(report.gates).every(Boolean)?'CONTROLLED_SHRINE_PASS_HOLD_NATURAL_MATCH_DEVICE_ART':'HOLD';save();console.log(JSON.stringify(report.gates));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
