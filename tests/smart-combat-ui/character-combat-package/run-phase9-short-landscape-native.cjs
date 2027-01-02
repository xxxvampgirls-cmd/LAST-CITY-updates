// Exact native UI harness on isolated diagnostic A capture 53288716520 only.
// Prior-pixel release gate remains HOLD. No publication, regrade or handset claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-phase9-short-landscape-native.json');
const A_RECEIPT=Object.freeze({"runId":53288716520,"targetJobId":165027990889,"artifactId":18461659083,"status":"HOLD","exactPriorPixels":false,"priorPixelParityAccepted":false,"releaseEligible":false,"identitySHA":"65ca8223965fe5da5f51ee3c8c9118c23ac07d80124660bdb886039b60856fd7","rgbaSHA":"1540e8f060e22c63997db98c9aed775cbfae0eb68320ccc827d7eb5456cb0116","paintSHA":"70bcc905dd220409061c20cdfb1ea34a7eab7572736019077634cfb6813feb5b","pngSHA":"d728a254369fb6fb27e8daef20068aac63a7a0f91a090eac9257bb26f30a88bb","pngBlob":"7fba63184f6956328b220c847def216e1dea06e0","pngBytes":11237048,"jsonSHA":"cc75eec62b95245772f8b73b5b78ca49dc7dbb923ce9e5a2aefa216fe27c8287","jsonBlob":"88e245572c912dabf74d2069de7457b03d48abf1","jsonBytes":93166,"sourceCount":34,"origin":"canonical-native-worker","priorIdentitySHA":"e8c8ffb81ede3fc7194b0e47730e4b69be5a6f6edaca4b2f9a4f3a6ba3028165","priorRgbaSHA":"1dc49e8a9da3b25f7b1f3a32b00ed8c2eb38c6aad6d0bc4ae3283f6f0dfdca21","priorPaintSHA":"dfe80030aea591eb9329b78d9a2c8f8b99ccb7fea50affe61c3da468ddf56d0f"});
assert.deepEqual(cfg.diagnosticCapture,A_RECEIPT);assert.equal(cfg.base,'d84d299366d42104ace33c68c8f87489d064cccf');assert.equal(cfg.tree,'94540228fe0588e14a94cba57692a13a1ea1ac42');
const JSON_ROUTE='terrain-prebake/sakura-ultra2048.json',PNG_ROUTE='terrain-prebake/sakura-ultra2048.png',PRIOR_SOURCE='b1f8ae0402845832a0ad5650028cfbb3bc2e09ee';
assert.deepEqual(cfg.changedRoutes,[]);
assert.deepEqual(cfg.routes[JSON_ROUTE],{blob:A_RECEIPT.jsonBlob,sha256:A_RECEIPT.jsonSHA,bytes:A_RECEIPT.jsonBytes});assert.deepEqual(cfg.routes[PNG_ROUTE],{blob:A_RECEIPT.pngBlob,sha256:A_RECEIPT.pngSHA,bytes:A_RECEIPT.pngBytes});
assert.equal(cfg.expectedIdentity,A_RECEIPT.identitySHA);assert.equal(cfg.expectedRGBA,A_RECEIPT.rgbaSHA);assert.equal(cfg.expectedPaint,A_RECEIPT.paintSHA);assert.equal(cfg.priorIdentity,A_RECEIPT.priorIdentitySHA);
const indexBlob='e269c894682d2275a2309568d4c3cf1fb099b162',indexSHA='a23cd5b4549b863a2943cc239274925288e41e96cb0b235ea395918448de1d57',indexBytes=631977;
assert.equal(cfg.indexBlob,indexBlob);assert.equal(cfg.indexSha256,indexSHA);
for(const f of ['capture-phase9-short-landscape-native.mjs','run-phase9-short-landscape-native.cjs','phase9-short-landscape-layout.cjs','phase9-short-landscape.test.cjs','phase9-short-landscape-measured.json'])assert.match(cfg.files[f]||'',/^[a-f0-9]{64}$/);
for(const f of ['index.html','classic-hud.js','classic-hud.css','classic-combat-readability.js','terrain-prebake.mjs','terrain-prebake/sakura-ultra2048.png','terrain-prebake/sakura-ultra2048.json'])assert.ok(cfg.requiredRoutes.includes(f)&&cfg.routes[f],f);
assert.equal(cfg.routes['index.html'].blob,indexBlob);assert.equal(cfg.routes['index.html'].sha256,indexSHA);assert.equal(cfg.routes['index.html'].bytes,indexBytes);
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-phase9-short-landscape-native');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const committed=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(root,route))]));
function verifyInputs(){for(const [route,b] of committed){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
assert.ok(!output.startsWith(root+path.sep)&&output!==root,'diagnostic artifacts must remain outside arena');
assert.deepEqual(cfg.routes['classic-hud.css'],{"bytes":35605,"sha256":"4672fb38b31d48188823a0e94d69c27a8019bd58f47499ce809033db93f7c2dc","blob":"56295e83c95b42af0a16961eb5b253a646e58565"});
const newMeta=JSON.parse(committed.get('terrain-prebake/sakura-ultra2048.json').toString());const source=newMeta.identityInputs?.sources?.find(x=>x.path==='index.html');
assert.equal(source?.sha256,indexSHA,'must capture new canonical terrain for exact combined index');assert.equal(source?.bytes,indexBytes);assert.equal(newMeta.identitySHA,cfg.expectedIdentity);assert.equal(sha(Buffer.from(newMeta.identityCanonical)),newMeta.identitySHA);assert.equal(newMeta.rgbaSHA,cfg.expectedRGBA);assert.equal(newMeta.paintSHA,cfg.expectedPaint);assert.equal(newMeta.pngSHA,cfg.routes['terrain-prebake/sakura-ultra2048.png'].sha256);assert.equal(newMeta.origin,A_RECEIPT.origin);assert.equal(newMeta.identityInputs.sources.length,A_RECEIPT.sourceCount);assert.notEqual(newMeta.identitySHA,A_RECEIPT.priorIdentitySHA);assert.notEqual(newMeta.rgbaSHA,A_RECEIPT.priorRgbaSHA);assert.notEqual(newMeta.paintSHA,A_RECEIPT.priorPaintSHA);
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,diagnosticOnly:true,priorPixelParityAccepted:false,releaseEligible:false,routes:cfg.routes}));process.exit(0);}
function diagnosticUiOutcome(gates,uiGates,exactReplay){
 const trusted=exactReplay===true&&['exactRoutes','exactExternal','noPageOrRouteErrors','nativeRoot','actualFrameHashes','noOverrides','actualCommittedTerrain','navAndWorld'].every(k=>gates[k]===true);
 const nativeUiEvidence={trustedSourceAndReplay:trusted,ward:trusted&&uiGates.naturalCounterWard===true,pierce:trusted&&uiGates.naturalCounterPierce===true,all:trusted&&gates.actualStockUi===true&&gates.sourceDomLayout===true};
 return {nativeUiEvidence,status:'HOLD',evidenceStatus:nativeUiEvidence.all?'NATIVE_NARROW_LAYOUT_EVIDENCE_PASS_DIAGNOSTIC_ONLY':'NATIVE_NARROW_LAYOUT_EVIDENCE_INCOMPLETE_DIAGNOSTIC_ONLY',releaseEligible:false,priorPixelParityAccepted:false,artAccepted:false,releaseHoldReasons:gates.strictReady90s===true?['exactPriorPixels']:['exactPriorPixels','strictReady90s']};
}
fs.mkdirSync(output,{recursive:true});
const report={scope:'190.0 short landscape exact CSS-only diagnostic, genuine A terrain with prior pixel gate HOLD; stock naturally earned narrow counter layout only; no aim/buy rerun, source override or handset claim',status:'HOLD',diagnosticOnly:true,priorPixelParityAccepted:false,releaseEligible:false,captureProvenance:A_RECEIPT,releaseHoldReasons:['exactPriorPixels'],gates:{exactPriorPixels:false},evidenceStatus:'NATIVE_UI_EVIDENCE_NOT_RUN_DIAGNOSTIC_ONLY',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p; // no route override
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('rev-parse','--abbrev-ref','HEAD').trim(),'HEAD','diagnostic must use detached worktree, never active release branch');
 assert.equal(git('rev-parse','HEAD').trim(),cfg.base);assert.deepEqual(git('diff','--name-only',PRIOR_SOURCE,'--','arena').trim().split('\n').filter(Boolean),['arena/classic-hud.css'],'only CSS differs from diagnostic A runtime');
 for(const [route,pin] of Object.entries(cfg.routes))assert.equal(git('rev-parse','HEAD:arena/'+route).trim(),pin.blob,'artifact must be exact committed diagnostic route '+route);
 assert.deepEqual(git('diff','--name-only',cfg.base,'--','arena').trim().split('\n').filter(Boolean).sort(),cfg.changedRoutes.map(r=>'arena/'+r).sort(),'exact base arena and explicitly pinned canonical terrain changes');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.routePins=cfg.routes;report.provenance=cfg.provenance;report.integratedHead=git("rev-parse","HEAD").trim();report.integratedTree=git("rev-parse","HEAD^{tree}").trim();
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const {spawnSync}=require('node:child_process');const check=spawnSync(process.execPath,['--test',path.join(__dirname,'phase9-short-landscape.test.cjs')],{encoding:'utf8',env:{...process.env,QA_REPO_ROOT:repo},timeout:60000});report.measuredGeometry={pass:check.status===0,exit:check.status,stdout:check.stdout,stderr:check.stderr};save();if(!report.measuredGeometry.pass)throw Error('source measured geometry failed');
 const dom=spawnSync(process.execPath,[path.join(__dirname,'phase9-short-landscape-layout.cjs')],{encoding:'utf8',env:{...process.env,QA_REPO_ROOT:repo,QA_UI_OUT:path.join(output,'dom')},timeout:180000});report.sourceDom={pass:dom.status===0,exit:dom.status,stdout:dom.stdout,stderr:dom.stderr};save();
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
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Exact A software capture profile; resize UI only after verified ordinary replay; no handset claim'};
 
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
 report.status='LOADING_DIAGNOSTIC_ONLY';save();const B=await boot(null,'ordinary-root-short-landscape-diagnostic');save();
 const bootGround=B.terrain?.groundBake,bootPngRequests=Object.entries(report.sourceRows).filter(([k])=>k.split('?')[0]==='/'+PNG_ROUTE).reduce((n,[,v])=>n+v.served,0);
 const exactReplay=bootGround?.staticPrebake===true&&bootGround.identitySHA===A_RECEIPT.identitySHA&&bootGround.rgbaSHA===A_RECEIPT.rgbaSHA&&bootGround.pngSHA===A_RECEIPT.pngSHA&&bootPngRequests===1&&B.requested==='/'&&!B.startingFlags.terrainPrebakeCapture;
 report.initialDiagnosticReplay={pass:exactReplay,identity:bootGround?.identitySHA,rgba:bootGround?.rgbaSHA,png:bootGround?.pngSHA,requests:bootPngRequests,reject:B.terrain?.prebakeReject??null};save();
 if(!exactReplay)throw Error('actual ordinary diagnostic replay did not use exact native A artifact; no UI proof promoted from fallback');
 // Keep the prior 844px natural-progression viewport; capture only the two 667px counter encounters.
 await p.setViewportSize({width:844,height:390});await p.waitForFunction(()=>innerWidth===844&&innerHeight===390,null,{timeout:10000});
 const {capturePhase9ShortLandscapeNative}=await import('./capture-phase9-short-landscape-native.mjs');report.ui=await capturePhase9ShortLandscapeNative(p,output,report.integratedHead);save();
 const exactRoutes=cfg.requiredRoutes.every(route=>{const pin=cfg.routes[route];return !!pin&&Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0)}),exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const frameHashes=report.ui.frames.length===2&&report.ui.frames.every(f=>{const bytes=fs.readFileSync(path.join(output,f.name));return sha(bytes)===f.sha256&&bytes.readUInt32BE(16)===f.resolution[0]&&bytes.readUInt32BE(20)===f.resolution[1]&&f.resolution[0]===960&&f.resolution[1]===461;});
 const meta=JSON.parse(committed.get('terrain-prebake/sakura-ultra2048.json').toString()),png=cfg.routes['terrain-prebake/sakura-ultra2048.png'],g=B.terrain?.groundBake;
 const assetRequests=Object.entries(report.sourceRows).filter(([k])=>k.split('?')[0]==='/terrain-prebake/sakura-ultra2048.png').reduce((n,[,v])=>n+v.served,0);
 report.terrainDiagnostic={readyMs:B.readyMs,staticPrebake:g?.staticPrebake===true,reject:B.terrain?.prebakeReject??null,assetRequests,actualRGBA:g?.rgbaSHA,identity:g?.identitySHA,expectedIdentity:cfg.expectedIdentity,expectedRGBA:cfg.expectedRGBA,deviceGateSeparate:true};
 report.gates={exactRoutes,exactExternal,noPageOrRouteErrors:!report.errors.length,nativeRoot:B.rigs===10&&B.backend==='WebGL'&&B.requested==='/',actualStockUi:report.ui.pass===true,sourceDomLayout:report.sourceDom?.pass===true,actualFrameHashes:frameHashes,noOverrides:Object.values(report.sourceRows).every(q=>q.override===false),actualCommittedTerrain:g?.staticPrebake===true&&g.identitySHA===cfg.expectedIdentity&&g.rgbaSHA===cfg.expectedRGBA&&g.pngSHA===png.sha256&&meta.identitySHA===cfg.expectedIdentity&&meta.rgbaSHA===cfg.expectedRGBA&&meta.paintSHA===cfg.expectedPaint&&meta.pngSHA===png.sha256&&sha(Buffer.from(meta.identityCanonical))===meta.identitySHA&&assetRequests===1,strictReady90s:B.readyMs<=90000,navAndWorld:B.nav.length===841&&sha(Buffer.from(JSON.stringify(B.nav)))===cfg.expectedNavSHA&&B.world.teamCounts.every(n=>n===5)&&B.world.bank[1]===1032&&B.world.bank[2]===3072};
 // UI evidence is independent of prior pixel acceptance and of the device/release gates.
 report.gates.exactPriorPixels=false;Object.assign(report,diagnosticUiOutcome(report.gates,report.ui.gates,exactReplay));save();
 console.log(JSON.stringify(report.gates),JSON.stringify({terrain:report.terrainDiagnostic,uiEvidence:report.nativeUiEvidence,evidenceStatus:report.evidenceStatus,releaseEligible:false,priorPixelParityAccepted:false,rows:report.ui.gates,errors:report.ui.errors}));process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()


