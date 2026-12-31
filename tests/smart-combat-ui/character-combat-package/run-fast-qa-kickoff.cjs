// Existing native runner derivative: exact .11.6 with combined temporary UI, engine and world route overrides.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-fast-qa-kickoff.json');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../..')),root=path.join(repo,'arena'),output=path.resolve(process.env.QA_ECONOMY_OUT||'qa-smart-ui-economy-icons');
const git=(...a)=>execFileSync('git',a,{cwd:repo,maxBuffer:32*1024*1024}).toString();
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const media=/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i;
const mime={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',gltf:'model/gltf+json',png:'image/png',webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',wasm:'application/wasm',woff2:'font/woff2',ktx2:'image/ktx2'};
const overlays=new Map(Object.entries(cfg.routes).map(([route,p])=>[route,fs.readFileSync(path.join(__dirname,p.file))]));
function verifyInputs(){for(const [route,b] of overlays){const p=cfg.routes[route];assert.equal(sha(b),p.sha256);assert.equal(blob(b),p.blob);assert.equal(b.length,p.bytes);}for(const [name,digest] of Object.entries(cfg.files))assert.equal(sha(fs.readFileSync(path.join(__dirname,name))),digest,name);}
verifyInputs();
if(process.argv.includes('--verify-inputs')){console.log(JSON.stringify({sourceOnly:true,routes:cfg.routes}));process.exit(0);}
fs.mkdirSync(output,{recursive:true});
const report={scope:'FAST QA-only kickoff speed after exact 3-second shader-owner window; same verified terrain artifact and fresh contexts; production timing unchanged',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;const generated=new Map();
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.equal(git('diff','--name-only',cfg.base,'--','arena').trim(),'','arena must match exact base');
 assert.equal(git('ls-files','--others','--exclude-standard','--','arena').trim(),'','untracked arena files');
 const base=fs.readFileSync(path.join(root,'index.html'));assert.equal(sha(base),cfg.indexSha256);assert.equal(blob(base),cfg.indexBlob);report.routePins=cfg.routes;report.provenance=cfg.provenance;
 if(process.argv.includes('--verify-routes')){report.status='SOURCE_PREFLIGHT_PASS_NATIVE_NOT_RUN';save();return;}
 const tree=new Map(git('ls-tree','-r','-z',cfg.base,'arena').split('\0').filter(Boolean).map(x=>{const [meta,name]=x.split('\t');return [name,meta.split(' ')[2]]}));
 server=http.createServer((req,res)=>{const started=performance.now();res.once('finish',()=>{if(report.routeTiming.length<2048)report.routeTiming.push({path:req.url,status:res.statusCode,start:started,end:performance.now(),duration:performance.now()-started,bytes:Number(res.getHeader('Content-Length'))||null})});try{
  const u=new URL(req.url,'http://localhost'),name=decodeURIComponent(u.pathname).replace(/^\/$/,'/index.html');
  if(media.test(name)){report.blockedMedia.push(name);res.writeHead(403).end();return}
  const rel=path.posix.normalize(name).replace(/^\/+/,''),f=path.resolve(root,rel);
  if(generated.has(rel)){const b=generated.get(rel);report.generatedServes??={};report.generatedServes[rel]=(report.generatedServes[rel]||0)+1;res.writeHead(200,{'Content-Type':rel.endsWith('.json')?'application/json':'image/png','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
  if(overlays.has(rel)){const b=overlays.get(rel),p=cfg.routes[rel];if(p.originalBlob)assert.equal(tree.get('arena/'+rel),p.originalBlob);else assert.equal(tree.has('arena/'+rel),false);const k=name+u.search;report.sourceRows[k]={override:true,sha256:sha(b),blob:blob(b),bytes:b.length,served:(report.sourceRows[k]?.served||0)+1};res.writeHead(200,{'Content-Type':rel==='index.html'?'text/html;charset=utf-8':'text/javascript;charset=utf-8','Content-Length':b.length,'Cache-Control':'no-store'});res.end(b);return;}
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
 assert.equal(sha(json),'5a6a85f638a71e277efda09b9b5602e7d922c269196798def3a6f4943bd48e1d');assert.equal(sha(png),'d6d38de3f71e8355166b38aea59b6e513246b653a9abb8716118204eb6887abf');const meta=JSON.parse(json);assert.equal(sha(Buffer.from(meta.identityCanonical)),meta.identitySHA);
 generated.set('terrain-prebake/sakura-ultra2048.json',json);generated.set('terrain-prebake/sakura-ultra2048.png',png);
 report.bakeArtifact={identitySHA:meta.identitySHA,rgbaSHA:meta.rgbaSHA,pngSHA:meta.pngSHA,bytes:png.length,sourceRun:53009031210};report.status='LOADING';save();
 const actualReplay=r=>r.terrain?.groundBake?.staticPrebake===true&&r.terrain.groundBake.identitySHA===meta.identitySHA&&r.terrain.groundBake.rgbaSHA===meta.rgbaSHA&&r.terrain.groundBake.pngSHA===meta.pngSHA;
 const A=await boot('terrainPrebake','A-normal-kickoff',false);if(!actualReplay(A))throw Error('prior terrain exact profile did not match: '+JSON.stringify({identity:A.terrain?.prebakeIdentity,reason:A.terrain?.prebakeReject}));A.frame=await captureClassic(p,output,'qa-intro-A',{mode:'stock-1x'},report.base);save();await p.context().close();
 const B=await boot('terrainPrebake','B-fast-qa-kickoff',true);B.frame=await captureClassic(p,output,'qa-intro-B',{mode:'stock-4x-after-3.25'},report.base);save();
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),a=A.kickoffWitness,b=B.kickoffWitness;
 const w=x=>(x?.transition?.warmup?.rows??[]).map(r=>[r.mesh,r.keyHash,r.status,r.reason??null]).sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y)));
 const l=x=>(x?.transition?.life?.rows??[]).map(r=>[r.mesh,r.material,r.stage,r.effectReady]).sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y)));
 const exactRoutes=Object.entries(cfg.routes).every(([route,pin])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===true&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const nativeFrames=[A,B].every(x=>x.frame?.native&&sha(fs.readFileSync(path.join(output,x.frame.name)))===x.frame.sha256);
 const sameAuthority=equal(a?.initial,a?.end)&&equal(b?.initial,b?.end)&&equal(a?.end,b?.end);
 report.comparison={aReadyMs:A.readyMs,bReadyMs:B.readyMs,aPostPrepare:A.timing?.postPrepareMs,bPostPrepare:B.timing?.postPrepareMs,aKickoffMs:a?.transition?.wallMs,bKickoffMs:b?.transition?.wallMs,aTicks:a?.ticks,bTicks:b?.ticks,bAcceleratedTicks:b?.acceleratedTicks,firstAccelerated:b?.firstAccelerated,scope:'single exact-profile QA pair, acceleration after full shader-owner window only; NOT production readiness or phone FPS'};
 report.gates={exactRoutes,exactExternal,pageAndRoutesNoError:!report.errors.length,nativeFrames,priorTerrainReused:actualReplay(A)&&actualReplay(B),stockKickoff600:a?.ticks===600&&b?.ticks===600&&a?.acceleratedTicks===0&&b?.acceleratedTicks>0&&b?.firstAccelerated>=3.25,authority:sameAuthority&&a?.end?.time===0&&b?.end?.time===0,restoredSpeed:a?.restored==='1'&&b?.restored==='1',warmupOwners:w(a).length>0&&equal(w(a),w(b))&&equal(l(a),l(b)),worldAndNav:equal(A.world,B.world)&&equal(A.nav,B.nav)&&A.nav.length===841,gameProfile:equal(A.profile,B.profile)&&A.rigs===10&&B.rigs===10,qaStageGain:B.timing?.postPrepareMs<A.timing?.postPrepareMs};
 report.status=Object.values(report.gates).every(Boolean)?'FAST_QA_KICKOFF_PASS_NOT_RELEASE':'HOLD';save();console.log(JSON.stringify(report.gates),JSON.stringify(report.comparison));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
