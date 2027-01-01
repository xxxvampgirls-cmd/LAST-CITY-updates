// Actual current .11.6 committed arena. Generate/replay exact canonical cache for this real integrated package.
// No media downloads, no deployment or device FPS claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const cfg=require('./pins-plasma-natural-growth.json');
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
const report={scope:'One exact native scene, two existing plasma camp anchors, day/night A/B/A2 on actual render mesh; no physical FPS or final art claim',status:'HOLD',base:cfg.base,tree:cfg.tree,cycles:[],terminalChunks:[],errors:[],blockedMedia:[],blockedExternal:[],sourceRows:{},externalRows:{},routeTiming:[],externalTiming:[]};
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
 const phoneProfile=false;report.requestedBrowserProfile={viewport:[832,384],dpr:1.44,phoneProfile,scope:'Explicit lower-DPR diagnostic only; high DPR prior HOLD; no physical phone claim'};
 
 async function boot(flag,id){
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
 report.status='LOADING';save();const B=await boot(null,'plasma-natural-growth');
 report.readyMs=B.readyMs;report.strictReady90s=B.readyMs<=90000;
 await p.evaluate(()=>{window.__finalBuranParse?.restore();delete window.__finalBuranParse;});
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),state=()=>p.evaluate(()=>{
  const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));
  const nav=[];for(let x=100;x<=2900;x+=100)for(let y=100;y<=2900;y+=100)nav.push([free(x,y,heroRadius(player)),!!inCover({x,y})]);
  return {rows:window.plasmaNaturalGrowthInspect?.(),resources:[s.meshes.length,s.materials.length,s.textures.length,s.lights.length],shared:window.mineralGlowInspect?.()?.material,glow:window.mineralGlowInspect?.()?.level,nav,actors:camps.filter(c=>c.species==='plasmabeast'||c.name==='Плазмозверь').map(c=>({name:c.name,owner:c.owner,x:c.home?.x??c.x,y:c.home?.y??c.y,hp:c.hp,kind:c.kind,r:c.r}))};
 });
 const switchLane=async lane=>{if(!await p.evaluate(l=>window.setPlasmaNaturalGrowthQA?.(l),lane))throw Error('actual lane switch failed')};
 report.initial=await state();report.groups=[];save();
 const allRows=rows=>rows?.length===2&&rows.every(r=>r.exact&&r.report.active&&r.vertices<r.originalVertices&&r.indices<r.originalIndices&&!r.pickable&&!r.collisions&&r.lit&&r.warmup.length===4&&r.emission==='Living Night / mineral emission ramp');
 if(!allRows(report.initial.rows))throw Error('two exact actual natural reactor trim meshes not prepared');
 const previous=await p.evaluate(()=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));const q={time,paused,freezeUntil,accumulator,animations:s.animationsEnabled,player:{x:player.x,y:player.y,angle:player.angle},cam:{x:cam.x,y:cam.y},cameraFree,thirdYaw,thirdYawGoal,thirdPitch,thirdPose,cameraZoom,cameraGoal,third:modernRenderer.info().cameraMode===0};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;s.animationsEnabled=false;return q});
 try{
  for(const [id,ax,az,cx,cz] of [['west',902,537,830,712],['east',2098,2463,2170,2288]])for(const [phase,clock] of [['day',150],['night',390]])for(const third of id==='west'?[false,true]:[true]){
   const site=await p.evaluate(({ax,az,cx,cz,clock,third})=>{
    const main=Math.atan2(cz-az,cx-ax);let selected;
    for(const d of [108,130,152,180]){if(selected)break;for(const o of [0,.25,-.25,.5,-.5,1,-1,Math.PI]){
     const x=ax+Math.cos(main+o)*d,y=az+Math.sin(main+o)*d;if(free(x,y,heroRadius(player))&&!inCover({x,y})){selected={x,y};break}
    }}
    if(!selected)throw Error('no legal existing actor station');const yaw=Math.atan2(az-selected.y,ax-selected.x);time=clock;Object.assign(player,selected,{angle:yaw});rememberPose(player);Object.assign(cam,selected);rememberPose(cam);cameraFree=false;setThirdPerson(third);thirdYaw=thirdYawGoal=yaw;thirdPitch=8;thirdPose=null;cameraZoom=cameraGoal=.78;return {...selected,yaw};
   },{ax,az,cx,cz,clock,third});
   await p.waitForFunction(({phase,third})=>modernRenderer.info().dayNight?.phase===phase&&modernRenderer.info().cameraMode===(third?0:1),{phase,third},{timeout:90000});
   // In the previous real scene A/B/A2, paused gameplay still ran the
   // external actor preparation on each browser RAF, drifting unrelated
   // skeleton matrices. Here all three samples render the same native scene
   // synchronously in one browser task, with no gameplay/update/camera tick.
   const raw=await p.evaluate(()=>{
    const canvas=$('artScene'),scene=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===canvas);
    if(!scene||!scene.isReady()||!paused||scene.animationsEnabled!==false||!active3D)throw Error('locked actual native scene unavailable');
    const engine=scene.getEngine(),cam=scene.activeCamera,rows=[];
    const pose=()=>scene.meshes.filter(m=>m.skeleton&&m.isEnabled()&&m.isVisible&&m.getTotalVertices()>0).map(m=>[m.name,Array.from(m.getWorldMatrix().m),Array.from(m.skeleton.getTransformMatrices(m))]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
    for(const lane of ['A','B','A2']){
     if(!window.setPlasmaNaturalGrowthQA(lane==='B'?'B':'A'))throw Error('actual lane switch rejected');
     engine.beginFrame();
     try{
      scene.render(false,true);
      const actual=modernRenderer.info(),lights=scene.lights.map(l=>[l.name,l.isEnabled(),l.intensity,l.diffuse?.asArray(),l.specular?.asArray(),l.direction?.asArray(),l.position?.asArray(),l.range,l.radius]);
      rows.push({image:canvas.toDataURL('image/png').split(',')[1],native:true,phase:actual.dayNight.phase,dayNight:actual.dayNight,dpr:devicePixelRatio,quality:actual.quality,time,actor:{x:player.x,y:player.y,team:player.team},zoom:cameraZoom,viewport:[innerWidth,innerHeight],camera:{position:cam.position.asArray(),mode:cam.mode,view:Array.from(cam.getViewMatrix().m),projection:Array.from(cam.getProjectionMatrix().m)},light:{lights,environment:scene.environmentIntensity,fog:[scene.fogMode,scene.fogDensity,scene.fogColor.asArray()],exposure:scene.imageProcessingConfiguration.exposure},backend:engine.isWebGPU?'WebGPU':'WebGL',resolution:[canvas.width,canvas.height],draws:engine._drawCalls?.current??null,indices:scene.getActiveIndices(),poseRows:pose(),animationsEnabled:scene.animationsEnabled,plasma:{rows:window.plasmaNaturalGrowthInspect(),resources:[scene.meshes.length,scene.materials.length,scene.textures.length,scene.lights.length]}})
     }finally{engine.endFrame()}
    }
    return rows;
   });
   const frames=raw.map((f,i)=>{const lane=['A','B','A2'][i],name=['reactor',id,phase,third?'third':'overhead',lane].join('-')+'.png',b=Buffer.from(f.image,'base64'),{image,poseRows,...meta}=f;
    const frame={...meta,poseSemanticSha256:sha(Buffer.from(JSON.stringify(poseRows))),poseMeshCount:poseRows.length,name,checkpoint:{site,phase,third,lane,anchor:[ax,az],scope:'synchronous actual locked native scene'},commit:report.integratedHead,sha256:sha(b)};
    fs.writeFileSync(path.join(output,name),b);fs.writeFileSync(path.join(output,name.replace('.png','.json')),JSON.stringify(frame,null,2));return frame;
   });
   report.groups.push({id,phase,third,anchor:[ax,az],frames});save();
  }
 }finally{await switchLane('B');await p.evaluate(q=>{const s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(x=>!x.isDisposed&&x.getEngine().getRenderingCanvas()===$('artScene'));time=q.time;Object.assign(player,q.player);rememberPose(player);Object.assign(cam,q.cam);rememberPose(cam);setThirdPerson(q.third);cameraFree=q.cameraFree;thirdYaw=q.thirdYaw;thirdYawGoal=q.thirdYawGoal;thirdPitch=q.thirdPitch;thirdPose=q.thirdPose;cameraZoom=q.cameraZoom;cameraGoal=q.cameraGoal;freezeUntil=q.freezeUntil;accumulator=q.accumulator;paused=q.paused;s.animationsEnabled=q.animations;},previous)}
 report.final=await state();
 const exactRoutes=Object.entries(cfg.routes).every(([route,pin])=>Object.entries(report.sourceRows).some(([k,v])=>k.split('?')[0]==='/'+route&&v.override===false&&v.sha256===pin.sha256&&v.blob===pin.blob&&v.served>0));
 const exactExternal=Object.entries(cfg.external).every(([k,v])=>report.externalRows[k]?.sha256===v.sha256&&report.externalRows[k]?.bytes===v.bytes);
 const fsAll=report.groups.flatMap(g=>g.frames),rawFrames=fsAll.length===18&&fsAll.every(f=>{const b=fs.readFileSync(path.join(output,f.name));return sha(b)===f.sha256&&b.readUInt32BE(16)===f.resolution[0]&&b.readUInt32BE(20)===f.resolution[1]});
 const context=(a,b)=>a.native&&b.native&&a.time===b.time&&a.phase===b.phase&&a.backend===b.backend&&a.quality===b.quality&&a.dpr===b.dpr&&a.zoom===b.zoom&&a.poseSemanticSha256===b.poseSemanticSha256&&a.animationsEnabled===false&&b.animationsEnabled===false&&['actor','camera','light','resolution','viewport','dayNight'].every(k=>equal(a[k],b[k]));
 const geometry=report.groups.every(g=>{const [a,b,c]=g.frames;return allRows(b.plasma.rows)&&a.plasma.rows.every(r=>r.exact&&r.lane==='A'&&r.vertices===r.originalVertices&&r.indices===r.originalIndices)&&c.plasma.rows.every(r=>r.exact&&r.lane==='A')&&a.plasma.rows.every((r,i)=>r.id===b.plasma.rows[i].id&&r.id===c.plasma.rows[i].id&&r.floorId===b.plasma.rows[i].floorId&&r.floorIndices===b.plasma.rows[i].floorIndices&&equal(r.world,b.plasma.rows[i].world)&&equal(r.anchor,b.plasma.rows[i].anchor))&&b.plasma.rows.some(r=>equal(r.anchor,g.anchor)&&r.enabled)&&equal(a.plasma.resources,b.plasma.resources)&&equal(a.plasma.resources,c.plasma.resources)});
 report.gates={exactRoutes,exactExternal,noPageError:!report.errors.length,nativeFrames:rawFrames,strictReady90s:report.strictReady90s,geometry,authority:equal(report.initial.nav,report.final.nav)&&report.initial.nav.length===841&&equal(report.initial.actors,report.final.actors),context:report.groups.every(g=>context(g.frames[0],g.frames[1])&&context(g.frames[0],g.frames[2])),pixelRestore:report.groups.every(g=>g.frames[0].sha256===g.frames[2].sha256),changed:report.groups.every(g=>g.frames[0].sha256!==g.frames[1].sha256),budget:report.groups.every(g=>{const [a,b,c]=g.frames;return a.draws===b.draws&&a.draws===c.draws&&b.indices<=a.indices&&a.indices===c.indices}),dayNight:report.groups.every(g=>{const b=g.frames[1];return b.plasma.rows.every(r=>g.phase==='night'?r.level>0:r.level===0)}),restored:allRows(report.final.rows),noOverrides:Object.values(report.sourceRows).every(r=>r.override===false)};
 report.status=Object.values(report.gates).every(Boolean)?'PLASMA_NATURAL_NATIVE_TECH_PASS_ART_PENDING':'HOLD';save();console.log(JSON.stringify({gates:report.gates,readyMs:report.readyMs,groups:report.groups.map(g=>({id:g.id,phase:g.phase,third:g.third,frames:g.frames.map(f=>({name:f.name,draws:f.draws,indices:f.indices,rows:f.plasma.rows.map(r=>({lane:r.lane,vertices:r.vertices,level:r.level,enabled:r.enabled,exact:r.exact}))}))}))}));if(report.status==='HOLD')process.exitCode=1;
 }catch(e){report.status='HOLD';report.error=e.stack;save();console.error(e.stack);process.exitCode=1}
 finally{await browser?.close();if(server)await new Promise(r=>server.close(r))}
})()
