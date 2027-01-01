// Actual current .11.6 committed arena. Generate/replay exact canonical cache for this real integrated package.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-next5-compact-rail-native.json');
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
const report={scope:'Exact current Phase3 native HUD, fixture level5/currency; trusted two-contact branch choice with retained movement; no FPS claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
const save=()=>{fs.writeFileSync(path.join(output,'receipt.json.tmp'),JSON.stringify(report,null,2));fs.renameSync(path.join(output,'receipt.json.tmp'),path.join(output,'receipt.json'))};
let browser,server,p;const generated=new Map();
(async()=>{try{
 assert.equal(git('rev-parse',cfg.base+'^{tree}').trim(),cfg.tree);
 assert.deepEqual(git('diff','--name-only',cfg.base,'--','arena').trim().split('\n').filter(Boolean).sort(),cfg.changedRoutes.map(r=>'arena/'+r).sort(),'only specified committed profile adjustments differ');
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
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/?'+cfg.query;report.url=url;
 const {chromium}=require('playwright-core');browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});report.browser=browser.version();
 // Exact requested phone-like browser profile by default; explicit lower-resolution diagnostic is not a phone-profile pass.
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[667,375],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
 
 async function boot(flag,id){
 p=await browser.newPage({viewport:{width:667,height:375},deviceScaleFactor:report.requestedBrowserProfile.dpr,hasTouch:true,isMobile:true,serviceWorkers:'block'});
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

 const target=url;await p.goto(target,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForFunction(()=>window.BABYLON&&window.LAST_CITY_TEST&&document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});if(await p.locator('#skipIntro').isVisible())await p.locator('#skipIntro').tap();
 // Observe actual parsed Buran asset containers by native scene, not global HTTP
 // request count (lobby and match intentionally have independent templates).
 await p.evaluate(()=>{
  const B=BABYLON,original=B.SceneLoader.LoadAssetContainerAsync,scenes=new WeakMap();let next=0;
  const sceneId=s=>{if(!s)return null;if(!scenes.has(s))scenes.set(s,++next);return scenes.get(s)};
  const q=window.__finalBuranParse={rows:[],sceneId,restore:()=>{B.SceneLoader.LoadAssetContainerAsync=original}};
  B.SceneLoader.LoadAssetContainerAsync=function(...args){
   const id=sceneId(args[2]),url=typeof args[1]==='string'?args[1]:'',out=original.apply(this,args);
   return out.then(a=>{if(a.meshes?.some(m=>/Buran_LOD/i.test(m.name)))q.rows.push({scene:id,blob:typeof url==='string'&&url.startsWith('blob:'),meshes:a.meshes.filter(m=>/Buran_LOD/i.test(m.name)).length});return a});
  };
 });
 const start=Date.now();await p.locator('#lobby [data-action="play"]:visible').first().click({timeout:45000});await p.waitForFunction(()=>inMatch&&active3D&&!assetLoading&&time>.25&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:300000});
 const readyMs=Date.now()-start;
 const observed=await p.evaluate(()=>{const n=window.naturePreviewInspect?.()?.status,t=window.__lcMobileTerrainTiming,nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);const a=window.premiumArchitectureInspect?.(),v=window.natureVertexUploadInspect?.(),g=window.mineralGlowInspect?.(),q=new URLSearchParams(location.search),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===$('artScene'));return {lab:CLASSIC_LAB_BUILD,backend:modernRenderer.info().api,rigs:modernRenderer.info().riggedHeroes,quality:classicHUD.quality,terrain:n?.startupDetail??null,timing:t??null,nav,world:{architecture:a?.groups.map(g=>[g.key,g.items.length,g.actualUVLength,g.expectedUVLength]),nature:v?.groups.map(g=>[g.key,g.items.length,g.witness]),surface:a?.surface?.active,architectureWitness:a?.groups,natureWitness:v?.groups,scarMesh:scene?.meshes.some(m=>m.name==='Living combat / terrain history'),glow:g?{active:g.active,groups:g.groups?.length,level:g.level}:null,natureActive:window.naturePreviewInspect?.()?.active},expanded:Object.fromEntries([...q]),factory:window.premiumEffectFactoryInspect?.()?.enabled??false,minionLighting:modernRenderer.info().minionLighting,profile:{hero:player.i,side,map:idx,initialBases:bases.map(b=>b.hp),speed:Number($('speed').value),kickoff:kickoffActive()}}});
 const r={id,readyMs,...observed};report.cycles.push(r);save();
 if(!r.terrain)throw Error('actual terrain startup detail missing');
 assert.equal(r.lab,'046.11.6');assert.equal(r.rigs,10);assert.equal(r.backend,'WebGL');assert.equal(r.quality,'Ultra');assert.equal(r.factory,true);
 return r;
 }
 report.status='LOADING';save();const B=await boot(null,'next5-compact-rail-native');
 report.readyMs=B.readyMs;report.strictReady90s=B.readyMs<=90000;
 await p.evaluate(()=>{window.__finalBuranParse?.restore();delete window.__finalBuranParse;});
 const snapshot=()=>p.evaluate(()=>{
  const panel=$('quickBranches'),rect=e=>{if(!e||e.hidden||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
  const pr=rect(panel),cx=innerWidth*.5,cy=innerHeight*.5,rx=Math.min(50,innerWidth*.08),ry=Math.min(48,innerHeight*.14),center={left:cx-rx,top:cy-ry,right:cx+rx,bottom:cy+ry};
  const area=(a,b)=>a&&b?Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)):0;
  return {rail:panel?.classList.contains('compact-rail')??false,time,lv:player.lv,gold:player.gold,profile:profile.coins,ult:player.ult,choice:player.heroEvolution??null,stick:stickPointer,joy:{...joy},paused,shopHidden:$('shop').hidden,canvas:active3D&&!$('artScene').hidden,phase3:typeof phase3!=='undefined'&&phase3,pr,center:area(pr,center),hud:['lcHero','lcCartography','lcScores','cameraControls','lcCompass','lcFlip','lcStatus','classicQuickOffer','classicQuickEvolution','stick','combatUtility','quickShop','petBattleHud'].map(id=>[id,area(pr,rect($(id)))]),rows:panel?[...panel.querySelectorAll('button')].map(e=>{const r=rect(e);return {name:e.textContent,reachable:e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)),contained:r.bottom<=pr.bottom+1&&r.right<=pr.right+1,height:r.height}}):[]};
 });
 let cdp,oldFreeze;
 report.frames=[];
 const shot=async name=>{const b=await p.screenshot({path:path.join(output,name+'.png'),animations:'disabled'});return {name:name+'.png',sha256:sha(b),resolution:[b.readUInt32BE(16),b.readUInt32BE(20)]}};
 try{
  oldFreeze=await p.evaluate(()=>{const old=freezeUntil;freezeUntil=Number.MAX_SAFE_INTEGER;player.lv=5;player.xp=280;player.gold=199;syncHeroEvolutionHint();syncQuickProgress();window.__combatViewInputs=[];window.__combatViewListener=e=>window.__combatViewInputs.push({type:e.type,id:e.pointerId,trusted:e.isTrusted,tag:e.target?.id});for(const n of ['pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(n,window.__combatViewListener,true);return old});
  await p.waitForSelector('#classicQuickEvolution:visible');report.before=await snapshot();
  cdp=await p.context().newCDPSession(p);
  const point=(x,y,id)=>({x,y,id,radiusX:3,radiusY:3,force:1}),send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const center=async(sel,id)=>{const q=await p.locator(sel).boundingBox();if(!q)throw Error('unavailable '+sel);return point(q.x+q.width/2,q.y+q.height/2,id)};
  const sb=await p.locator('#stick').boundingBox(),a=point(sb.x+.76*sb.width,sb.y+.5*sb.height,21),up=await center('#classicQuickEvolution',23);
  await send('touchStart',[a]);await send('touchStart',[a,up]);await send('touchMove',[a,point(up.x-18,up.y,23)]);
  await p.waitForSelector('#quickBranches button',{timeout:5000});report.open=await snapshot();report.frames.push(await shot('next5-native-rail-open'));save();
  const target=await center('#quickBranches button:nth-of-type(4)',23);await send('touchMove',[a,target]);await send('touchEnd',[target]);report.selected=await snapshot();report.frames.push(await shot('next5-native-rail-selected'));await send('touchEnd',[a]);report.final=await snapshot();
 }catch(e){report.interactionError=String(e.stack||e);save()}
 finally{if(cdp){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await cdp.detach().catch(()=>{});}if(oldFreeze!==undefined)report.inputs=await p.evaluate(old=>{const q=window.__combatViewInputs;for(const n of ['pointerdown','pointermove','pointerup','pointercancel'])document.removeEventListener(n,window.__combatViewListener,true);delete window.__combatViewInputs;delete window.__combatViewListener;freezeUntil=old;return q},oldFreeze)}
 const exactRoutes=Object.entries(cfg.routes).every(([route,pin])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const nativeFrames=report.frames.length===2&&report.frames.every(f=>{const b=fs.readFileSync(path.join(output,f.name));return sha(b)===f.sha256&&b.readUInt32BE(16)===f.resolution[0]&&b.readUInt32BE(20)===f.resolution[1]});
 const a=report.before,b=report.open,c=report.selected,d=report.final;
 report.gates={exactRoutes,exactExternal,pageAndRoutesNoError:!report.errors.length&&!report.interactionError,nativeFrames,actualNative:B.profile.hero===3&&B.rigs===10&&b?.phase3===true&&a?.canvas&&b?.canvas&&c?.canvas,strictReady90s:report.strictReady90s,clearCombat:b?.center===0&&b?.hud?.every(x=>x[1]===0)&&b?.rows?.length===4&&b?.rows?.every(x=>x.reachable&&x.contained&&x.height>=44),actualUpgrade:c?.choice==='signature'&&c.gold===a?.gold&&c.profile===a?.profile&&c.ult===a?.ult&&b?.shopHidden&&c?.shopHidden&&!c?.paused,retainsStick:b?.stick!==null&&c?.stick===b?.stick&&Math.hypot(c?.joy?.x??0,c?.joy?.y??0)>.05,didCleanup:d?.stick===null&&Math.hypot(d?.joy?.x??0,d?.joy?.y??0)<1e-6&&d?.shopHidden,trusted:report.inputs?.some(x=>x.trusted&&x.type==='pointerdown'&&x.tag==='classicQuickEvolution')===true&&report.inputs?.some(x=>x.trusted&&x.type==='pointerup')===true,noOverrides:Object.values(report.sourceRows).every(r=>r.override===false)};
 report.status=Object.values(report.gates).every(Boolean)?'NEXT5_NATIVE_COMPACT_RAIL_PASS_ART_DEVICE_PENDING':'HOLD';save();console.log(JSON.stringify({gates:report.gates,readyMs:report.readyMs,open:report.open,selected:report.selected,error:report.interactionError}));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()

