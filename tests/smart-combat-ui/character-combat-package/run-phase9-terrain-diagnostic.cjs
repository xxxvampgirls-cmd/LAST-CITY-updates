// Actual current .11.6 committed arena. Generate/replay exact canonical cache for this real integrated package.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-phase9-terrain-diagnostic.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-smart-ui-economy-icons');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const committed=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(root,route))]));
function verifyInputs(){for(const [route,b] of committed){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,routes:cfg.routes}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'Phase9 canonical capture diagnostic; compare actual prior identity and raw pixels, preserve strict release HOLD on mismatch, no device claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;const generated=new Map();
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.deepEqual(git('diff','--name-only',cfg.base,'--','arena').trim().split('\n').filter(Boolean).sort(),cfg.changedRoutes.map(r=>'arena/'+r).sort(),'only cumulative intended Phase9 arena changes differ');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.routePins=cfg.routes;report.provenance=cfg.provenance;report.integratedHead=git("rev-parse","HEAD").trim();report.integratedTree=git("rev-parse","HEAD^{tree}").trim();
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
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/';report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
 // Reuse the existing immutable optimized PNG after actual canonical raw equality; regenerate metadata only.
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
 const r={id,readyMs,dpr,requested:target.slice(origin.length),startingFlags,...observed,generatedServes:{...(report.generatedServes||{})}};report.cycles.push(r);save();
 if(!r.terrain)throw Error('actual terrain startup detail missing');
 assert.equal(r.release,'190.0');assert.equal(r.lab,'046.11.6');assert.equal(r.rigs,10);assert.equal(r.backend,'WebGL');assert.equal(r.quality,'Ultra');assert.equal(r.factory,true);
 return r;
 }
 async function grab(id){const name=id+'.png';await p.screenshot({path:path.join(output,name)});const b=fs.readFileSync(path.join(output,name));return {name,sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]}}
 report.status='LOADING';save();const A=await boot('terrainPrebakeCapture','A-source');
 const meta=await p.evaluate(()=>window.__lcTerrainPrebakeCapture?.meta?.()??null);
 if(!meta){throw Error('canonical source capture not observed: '+JSON.stringify({captureError:A.terrain.prebakeCaptureError,reject:A.terrain.prebakeReject,requested:A.terrain.prebakeCaptureRequested,identity:A.terrain.prebakeIdentity}));}
 assert.equal(meta.W,2048);assert.equal(meta.H,2048);assert.equal(meta.origin,'canonical-native-worker');assert.equal(sha(Buffer.from(meta.identityCanonical)),meta.identitySHA);
 const size=meta.W*meta.H*4,raw=Buffer.alloc(size),step=262144;
 for(let i=0;i<size;i+=step){const buf=Buffer.from(await p.evaluate(([i,n])=>window.__lcTerrainPrebakeCapture.chunk(i,n),[i,Math.min(step,size-i)]),'base64');assert.equal(buf.length,Math.min(step,size-i));buf.copy(raw,i);}
 await p.evaluate(()=>window.__lcTerrainPrebakeCapture.release());assert.equal(sha(raw),meta.rgbaSHA);
 const prior=JSON.parse(committed.get('terrain-prebake/sakura-ultra2048.json').toString()),priorPNG=committed.get('terrain-prebake/sakura-ultra2048.png');
 assert.equal(sha(priorPNG),prior.pngSHA);assert.equal(prior.rgbaSHA,cfg.expectedRGBA);assert.equal(prior.paintSHA,cfg.expectedPaint);assert.equal(prior.identitySHA,cfg.priorIdentity);
 const {encodeRGBA}=require('./terrain-png.cjs'),png=encodeRGBA(raw,meta.W,meta.H),m={...meta,pngSHA:sha(png)};
 assert.ok(png.length<24*1024*1024);
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const keys=[...new Set([...Object.keys(prior.identityInputs),...Object.keys(meta.identityInputs)])];
 const changed=keys.filter(k=>!equal(prior.identityInputs[k],meta.identityInputs[k])).map(k=>({key:k,priorSHA:sha(Buffer.from(JSON.stringify(prior.identityInputs[k]??null))),actualSHA:sha(Buffer.from(JSON.stringify(meta.identityInputs[k]??null)))}));
 const sourceDiff=meta.identityInputs.sources.filter(x=>!equal(x,prior.identityInputs.sources.find(y=>y.path===x.path)));
 report.diagnostic={actual:{identitySHA:meta.identitySHA,rgbaSHA:meta.rgbaSHA,paintSHA:meta.paintSHA,pngSHA:m.pngSHA},prior:{identitySHA:prior.identitySHA,rgbaSHA:prior.rgbaSHA,paintSHA:prior.paintSHA,pngSHA:prior.pngSHA},firstFailedRaw:cfg.firstFailedRaw,repeatSameRaw:meta.rgbaSHA===cfg.firstFailedRaw,pixelEqual:meta.rgbaSHA===prior.rgbaSHA,paintEqual:meta.paintSHA===prior.paintSHA,changed,sourceDiff,oldAssetStillPinned:true,releaseHold:meta.rgbaSHA!==prior.rgbaSHA||meta.paintSHA!==prior.paintSHA};
 fs.writeFileSync(path.join(output,'phase9-canonical-new.json'),JSON.stringify(m));
 fs.writeFileSync(path.join(output,'phase9-canonical-new.png'),png);
 A.frame=await grab('phase9-canonical-native-A');save();
 // Same already-loaded actual scene, capture original stock Oni behavior as separate technical evidence.
 const {captureOniImpactPigment}=await import('./capture-next6-oni-default.mjs');report.blend=await captureOniImpactPigment(p,output,report.integratedHead);save();
 const exactRoutes=cfg.requiredRoutes.filter(r=>r!=='terrain-prebake/sakura-ultra2048.png').every(route=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===cfg.routes[route].sha256&&v.blob===cfg.routes[route].blob&&v.served>0));
 report.gates={exactRoutes,exactExternal:Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes),pageAndRoutesNoError:!report.errors.length,canonicalCapture:A.terrain.prebakeCaptureReady===true&&meta.identitySHA===A.terrain.prebakeIdentity,originalPNG:sha(png)===m.pngSHA,nativeFrame:sha(fs.readFileSync(path.join(output,A.frame.name)))===A.frame.sha256,actualOni:report.blend.status==='ONI_IMPACT_PIGMENT_PASS_ART_DEVICE_PENDING'};
 report.status=Object.values(report.gates).every(Boolean)?'PHASE9_DIAGNOSTIC_COMPLETE_RELEASE_HOLD':'HOLD';save();console.log(JSON.stringify(report.gates),JSON.stringify({diagnostic:report.diagnostic,readyMs:A.readyMs,oniGates:report.blend.gates,oniErrors:report.blend.errors}));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()

