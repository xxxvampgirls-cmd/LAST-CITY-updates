// Existing native Phase9 A-source terrain capture only, combined deferred UI.
// No new terrain algorithm, no replay/match/ults, no media/deployment/device claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-phase9-ui-terrain-capture.json');
const indexBlob='e269c894682d2275a2309568d4c3cf1fb099b162',indexSHA='a23cd5b4549b863a2943cc239274925288e41e96cb0b235ea395918448de1d57',indexBytes=631977;
const oldIndexSHA='603b7b094aac3604b82b95e3ecf00d7d4e2ea3e9e49a331cf02ccafdfbf8febe';
assert.equal(cfg.indexBlob,indexBlob);assert.equal(cfg.indexSha256,indexSHA);assert.equal(cfg.routes['index.html'].blob,indexBlob);assert.equal(cfg.routes['index.html'].sha256,indexSHA);assert.equal(cfg.routes['index.html'].bytes,indexBytes);
assert.equal(cfg.base,'806429f31ae19d00cc7bcf3a0cdfbd03ef4b1c37');assert.equal(cfg.tree,'fa07c3382e6ebd1fb35de8d3df9bba6428e4d30e');assert.deepEqual(cfg.changedRoutes,[]);
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-phase9-ui-terrain-capture');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const committed=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(root,route))]));
function verifyInputs(){for(const [route,b] of committed){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
assert.ok(!output.startsWith(root+path.sep)&&output!==root,'capture artifacts must be outside arena');
const prior=JSON.parse(committed.get('terrain-prebake/sakura-ultra2048.json').toString()),priorPNG=committed.get('terrain-prebake/sakura-ultra2048.png');
assert.equal(sha(priorPNG),prior.pngSHA);assert.equal(prior.rgbaSHA,cfg.expectedRGBA);assert.equal(prior.paintSHA,cfg.expectedPaint);assert.equal(prior.identitySHA,cfg.priorIdentity);assert.equal(sha(Buffer.from(prior.identityCanonical)),prior.identitySHA);
const priorIndex=prior.identityInputs.sources.find(x=>x.path==='index.html');assert.equal(priorIndex.sha256,oldIndexSHA);assert.equal(priorIndex.bytes,631668);assert.notEqual(priorIndex.sha256,indexSHA);
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,routes:cfg.routes}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'Phase9 combined UI native A-source capture only; exact candidate bytes, old identity rejected by new source, raw and paint parity; ordinary replay and ART/device separate',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('rev-parse','HEAD:arena').trim(),git('rev-parse',cfg.base+':arena').trim(),'exact detached candidate runtime tree only');
 assert.deepEqual(git('diff','--name-only',cfg.base,'--','arena').trim().split('\n').filter(Boolean).sort(),cfg.changedRoutes.map(r=>'arena/'+r).sort(),'only cumulative intended Phase9 arena changes differ');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.routePins=cfg.routes;report.provenance=cfg.provenance;report.integratedHead=git("rev-parse","HEAD").trim();report.integratedTree=git("rev-parse","HEAD^{tree}").trim();
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z','HEAD','arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(!f.startsWith(root+path.sep)||!tree.has('arena/'+rel)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return}
  const baseline=fs.readFileSync(f),observed=blob(baseline);assert.equal(observed,tree.get('arena/'+rel),'base blob mismatch '+rel);const b=baseline;
  const key=name+u.search,old=report.sourceRows[key];report.sourceRows[key]={override:false,blob:observed,sha256:sha(b),bytes:b.length,served:(old?.served||0)+1};
  const type=mime[path.extname(f).slice(1)]||'application/octet-stream',range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=+range[1],end=range[2]?Math.min(+range[2],b.length-1):b.length-1;if(start>end||start>=b.length){res.writeHead(416).end();return}const data=b.subarray(start,end+1);res.writeHead(206,{'Content-Type':type,'Content-Length':data.length,'Content-Range':`bytes ${start}-${end}/${b.length}`,'Accept-Ranges':'bytes'});res.end(data);return}
  res.writeHead(200,{'Content-Type':type,'Content-Length':b.length,'Cache-Control':'no-store'});res.end(b)
 }catch(e){report.errors.push('source:'+e.message);save();res.writeHead(409).end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/';report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
 // One canonical capture boot only; existing native worker and RGBA extraction.
 async function boot(flag,id,dpr=1.44){
 p=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:dpr,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const pending=new Set(),blocked=new Set();
 p.on('pageerror',e=>{report.errors.push('page:'+e.message);save()});
 p.on('request',r=>{if(r.url().startsWith(origin+'/')&&!media.test(r.url()))pending.add(r)});
 p.on('requestfinished',r=>pending.delete(r));
 p.on('requestfailed',r=>{pending.delete(r);if(r.url().startsWith(origin+'/')&&!media.test(r.url())&&!blocked.has(r.url())&&!r.failure()?.errorText.includes('ERR_ABORTED'))report.errors.push('local-request:'+r.url()+' '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(origin+'/')&&r.status()>=400&&!media.test(r.url()))report.errors.push('local-http:'+r.status()+' '+r.url())});
 await p.route('**/*',async r=>{const u=r.request().url();if(media.test(u)){blocked.add(u);report.blockedMedia.push(u);return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();
 const pin=cfg.external[u];if(!pin){blocked.add(u);report.blockedExternal.push(u);return r.abort('blockedbyclient')}
 try{const externalStart=performance.now();const response=await r.fetch({timeout:90000}),body=await response.body();report.externalTiming.push({url:u,elapsedMs:performance.now()-externalStart,bytes:body.length});assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(sha(body),pin.sha256);report.externalRows[u]={sha256:sha(body),bytes:body.length};return r.fulfill({response,body})}catch(e){report.errors.push('external:'+e.message);save();return r.abort('blockedbyclient')}});
 await p.addInitScript(()=>{if(!localStorage.getItem('last-city-profile-v03'))localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:3,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0')});

 const target=url+(flag?'?'+flag+'=1':'');await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').tap();const startingFlags=await p.evaluate(()=>Object.fromEntries(new URLSearchParams(location.search)));assert.ok(Object.entries(cfg.profileFlags).every(([k,v])=>startingFlags[k]===v));for(const k of ['native','startupDetail','worldAudit','jungleDebrisPoolQA','edgeApronQA','oniImpactPigment'])assert.equal(startingFlags[k],undefined,k);if(!flag)assert.equal(startingFlags.terrainPrebakeCapture,undefined);
 const start=Date.now();await p.locator('#lobby [data-action="play"]:visible').first().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 const readyMs=Date.now()-start;
 const observed=await p.evaluate(()=>{const n=window.naturePreviewInspect?.()?.status,t=window.__lcMobileTerrainTiming,nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);const scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene')),bank=scene?.getMeshByName('cutaway banks');return {release:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,quality:classicHUD.quality,terrain:n?.startupDetail??null,timing:t??null,nav,world:{bank:[bank?.material?.name,bank?.getTotalVertices(),bank?.getTotalIndices(),bank?.isVerticesDataPresent('uv')],teamCounts:[heroes.filter(h=>h.team===0).length,heroes.filter(h=>h.team===1).length]},factory:window.premiumEffectFactoryInspect?.()?.enabled??false,profile:{hero:player.i,side,map:idx,initialBases:bases.map(b=>b.hp),speed:Number($('speed').value),kickoff:kickoffActive()}}});
 const r={id,readyMs,dpr,requested:target.slice(origin.length),startingFlags,...observed};report.cycles.push(r);save();
 if(!r.terrain)throw Error('actual terrain startup detail missing');
 assert.equal(r.release,'190.0');assert.equal(r.lab,'046.11.6');assert.equal(r.rigs,10);assert.equal(r.backend,'WebGL');assert.equal(r.quality,'Ultra');assert.equal(r.factory,true);
 return r;
 }
 async function grab(id){const name=id+'.png';await p.screenshot({path:path.join(output,name)});const b=fs.readFileSync(path.join(output,name));return {name,sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]}}
 report.status='LOADING';save();const A=await boot('terrainPrebakeCapture','A-source');
 const meta=await p.evaluate(()=>window.__lcTerrainPrebakeCapture?.meta?.()??null);
 if(!meta)throw Error('canonical source capture not observed: '+JSON.stringify({captureError:A.terrain.prebakeCaptureError,reject:A.terrain.prebakeReject,requested:A.terrain.prebakeCaptureRequested,identity:A.terrain.prebakeIdentity}));
 assert.equal(meta.W,2048);assert.equal(meta.H,2048);assert.equal(meta.origin,'canonical-native-worker');assert.equal(sha(Buffer.from(meta.identityCanonical)),meta.identitySHA);
 const size=meta.W*meta.H*4,raw=Buffer.alloc(size),step=262144;
 try{for(let i=0;i<size;i+=step){const buf=Buffer.from(await p.evaluate(([i,n])=>window.__lcTerrainPrebakeCapture.chunk(i,n),[i,Math.min(step,size-i)]),'base64');assert.equal(buf.length,Math.min(step,size-i));buf.copy(raw,i);}}
 finally{await p.evaluate(()=>window.__lcTerrainPrebakeCapture.release());}
 assert.equal(sha(raw),meta.rgbaSHA);
 // Actual production manifest loader, exact old committed route and actual
 // new worker identity. It must reject before reading PNG; no second boot.
 const oldReject=await p.evaluate(async identity=>{const api=await import('/terrain-prebake.mjs?v=1'),r=await api.loadPrebake({identity});return {ok:r.ok,reason:r.reason??null};},{sha256:meta.identitySHA,identityCanonical:meta.identityCanonical});
 const {encodeRGBA}=require('./terrain-png.cjs'),png=encodeRGBA(raw,meta.W,meta.H),m={...meta,pngSHA:sha(png)},json=Buffer.from(JSON.stringify(m));assert.ok(png.length<24*1024*1024);assert.ok(json.length<5*1024*1024);
 // Verify source identity entry by entry against the bytes actually served
 // from the committed arena; no inferred or edited metadata.
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),sources=meta.identityInputs.sources,oldSources=prior.identityInputs.sources;
 const sourceEvidence=sources.map(src=>{
  const key='/'+src.path,observed=report.sourceRows[key],file=src.path.split('?')[0],pin=tree.get('arena/'+file);
  return {path:src.path,bytes:src.bytes,sha256:src.sha256,expectedBlob:pin??null,served:observed?.served??0,observedSHA:observed?.sha256??null,observedBlob:observed?.blob??null,pass:!!pin&&!!observed&&observed.override===false&&observed.blob===pin&&observed.sha256===src.sha256&&observed.bytes===src.bytes&&observed.served>0};
 });
 const sourceDiff=sources.filter(src=>!equal(src,oldSources.find(x=>x.path===src.path)));
 const sourceKeysMatch=equal(sources.map(x=>x.path),oldSources.map(x=>x.path))&&new Set(sources.map(x=>x.path)).size===sources.length;
 const newIndex=sources.find(x=>x.path==='index.html');
 const changedKeys=[...new Set([...Object.keys(prior.identityInputs),...Object.keys(meta.identityInputs)])].filter(k=>!equal(prior.identityInputs[k],meta.identityInputs[k]));
 const oldAssetRequests=Object.entries(report.sourceRows).filter(([k])=>k.split('?')[0]==='/terrain-prebake/sakura-ultra2048.png').reduce((n,[,v])=>n+v.served,0);
 report.bakeArtifact={identitySHA:meta.identitySHA,rgbaSHA:meta.rgbaSHA,paintSHA:meta.paintSHA,pngSHA:m.pngSHA,pngBlob:blob(png),pngBytes:png.length,jsonSHA:sha(json),jsonBlob:blob(json),jsonBytes:json.length,sourceCount:sources.length,origin:meta.origin};
 report.priorArtifact={identitySHA:prior.identitySHA,rgbaSHA:prior.rgbaSHA,paintSHA:prior.paintSHA,pngSHA:prior.pngSHA,index:priorIndex};
 report.sourceEvidence=sourceEvidence;report.sourceDiff=sourceDiff;report.changedIdentityKeys=changedKeys;report.oldAssetRequests=oldAssetRequests;report.oldReject=oldReject;
 fs.writeFileSync(path.join(output,'sakura-ultra2048.json'),json);fs.writeFileSync(path.join(output,'sakura-ultra2048.png'),png);
 A.frame=await grab('phase9-ui-canonical-native-A');save();
 const exactRoutes=cfg.requiredRoutes.filter(r=>r!=='terrain-prebake/sakura-ultra2048.png').every(route=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===cfg.routes[route].sha256&&v.blob===cfg.routes[route].blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 report.gates={exactRoutes,exactExternal,noPageOrRouteErrors:!report.errors.length,canonicalCapture:A.terrain.prebakeCaptureReady===true&&meta.identitySHA===A.terrain.prebakeIdentity,oldIdentityNotAccepted:oldReject.ok===false&&oldReject.reason==='manifest identity mismatch'&&meta.identitySHA!==prior.identitySHA&&A.terrain.groundBake?.staticPrebake!==true&&oldAssetRequests===0,sourceEvidence:sourceKeysMatch&&sourceEvidence.length===oldSources.length&&sourceEvidence.every(x=>x.pass),onlyIndexIdentityChanged:newIndex?.sha256===indexSHA&&newIndex.bytes===indexBytes&&sourceDiff.length===1&&sourceDiff[0].path==='index.html'&&equal(changedKeys,['sources']),exactPriorPixels:meta.rgbaSHA===prior.rgbaSHA&&meta.paintSHA===prior.paintSHA,actualPngManifest:sha(fs.readFileSync(path.join(output,'sakura-ultra2048.png')))===m.pngSHA&&sha(fs.readFileSync(path.join(output,'sakura-ultra2048.json')))===report.bakeArtifact.jsonSHA,nativeFrame:A.rigs===10&&A.backend==='WebGL'&&A.frame.resolution[0]>=832&&sha(fs.readFileSync(path.join(output,A.frame.name)))===A.frame.sha256,navWorld:A.nav.length===841&&sha(Buffer.from(JSON.stringify(A.nav)))===cfg.expectedNavSHA&&A.world.teamCounts.join()==='5,5'&&A.world.bank[1]===1032&&A.world.bank[2]===3072,noOverrides:Object.values(report.sourceRows).every(q=>q.override===false)};
 report.status=Object.values(report.gates).every(Boolean)?'PHASE9_UI_CANONICAL_CAPTURE_PASS_REPLAY_REQUIRED':'HOLD';
 report.scopeNote='One capture boot with diagnostic worker copy; prior identity cannot be accepted for changed index. No ordinary replay, full match, aim, ult suite, hardware FPS or release claim.';
 save();console.log(JSON.stringify(report.gates),JSON.stringify({bake:report.bakeArtifact,prior:report.priorArtifact,sourceDiff,changedIdentityKeys:changedKeys,oldAssetRequests,oldReject,readyMs:A.readyMs}));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
