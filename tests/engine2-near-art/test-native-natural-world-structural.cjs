const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const out=path.join(__dirname,'rendered-natural-world-structural');fs.mkdirSync(out,{recursive:true});
const config=JSON.parse(fs.readFileSync(path.join(__dirname,'natural-world-structural-config.json'),'utf8'));
const phase=process.argv[2]||'baseline';assert.ok(['baseline','candidate'].includes(phase));
const files=new Set(['architecture-terrain-audit-runtime.mjs','architecture-terrain-reference.mjs','architecture-terrain-placement.mjs','architect-terrain-foundation.mjs','architecture-foundation-material.mjs','tree-ground-integration.mjs','tree-ground-material.mjs','terrain-ground-contact-paint.mjs','tree-root-contact.mjs','tree-root-composition.mjs','tree-root-composition-paint.mjs','architecture-exterior-audit-runtime.mjs','nature-pack.mjs','nature-ground-loader.mjs','nature-ground-kernel.mjs','nature-ground-worker.mjs','classic-nature-hybrid-pack.bin.gz','rounded-foliage-atlas.webp','green-foliage-atlas.webp','nature-horizon.mjs','sakura-horizon-painted.jpg','nature-contact.mjs','nature-meadow.mjs','nature-meadow-decor-v2.mjs','nature-edge-band.mjs','nature-landscape-composition.mjs','world-composition-system.mjs','village-precinct.mjs','village-precinct-premium.mjs','village-courtyard-premium-paint.mjs','integrated-nature.mjs','grove-garden-v2.mjs','grove-garden-ground.mjs','smart-ground-detail-garden.mjs','terrain-material-detail-garden.png','nature-night-garden.mjs','nature-night-cinematic.mjs','premium-pavilion.mjs','premium-pavilion-c.mjs','village-courtyard-premium-mosaic.mjs','river-surface-art.mjs','shore-motif-variation.mjs','smart-river-shader-v1.1.mjs','precinct-composition.mjs','riverbank-natural-v1.1.mjs','focal-bridge-art.mjs','quarry-world-kit.mjs','quarry-landmark-kit.mjs','quarry-light-kit.mjs','smart-ground-detail.mjs','terrain-material-detail-atlas.png','river-shoal-kit.mjs','tower-pavilion-shell.mjs','focal-river-shader.mjs','bridge-normal-audit.mjs','classic-scarab-ruins-normal.mjs','nature-local-contrast.mjs','nature-ridge.mjs','nature-night.mjs','nature-fortress-art.mjs','nature-fortress-uv.mjs','sakura-fortress-trim.jpg','sakura-fortress-emission.png','ground-microdetail.png','stone-moss-albedo-atlas.jpg','terrain-albedo-atlas.jpg']);
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../../.local-browsers/chrome-headless-shell-linux64/chrome-headless-shell'),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[];const pending=new Map();page.on('request',r=>pending.set(r.url(),Date.now()));page.on('requestfinished',r=>pending.delete(r.url()));page.on('requestfailed',r=>{console.log('REQFAIL',r.url(),r.failure()?.errorText);pending.delete(r.url())});
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log('CONSOLE',m.type(),m.text().slice(0,1800));if(m.type()==='warning'&&m.text().includes('Nature preview fallback'))console.log('FALLBACK',m.text());if(m.type()==='error'&&/shader|effect|compile/i.test(m.text())){errors.push(m.text());console.error('SHADERERROR',m.text().slice(0,1200))}});
 await page.addInitScript(()=>{
  const records=[],shaderIds=new WeakMap(),programShaders=new WeakMap(),contexts=new WeakMap();let seq=0,phase='startup';
  const ctxId=c=>{if(!contexts.has(c))contexts.set(c,++seq);return contexts.get(c)};
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)}
  for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype])if(proto){
   for(const [name,wrap] of [
    ['shaderSource',orig=>function(shader,source){shaderIds.set(shader,hash(String(source)));return orig.call(this,shader,source)}],
    ['attachShader',orig=>function(program,shader){let q=programShaders.get(program);if(!q)programShaders.set(program,q=[]);q.push(shader);return orig.call(this,program,shader)}],
    ['linkProgram',orig=>function(program){const now=performance.now(),signature=(programShaders.get(program)||[]).map(s=>shaderIds.get(s)||'unknown').join('/');try{return orig.call(this,program)}finally{records.push({phase,context:ctxId(this),signature,t:now,callMs:performance.now()-now})}}]
   ]){const fn=proto[name];if(typeof fn!=='function'||fn.__lcTrace)continue;const replacement=wrap(fn);Object.defineProperty(replacement,'__lcTrace',{value:true});proto[name]=replacement}
  }
  window.__lcShaderTrace={records,ctxId,mark:s=>phase=s,current:()=>phase};
 });
 await page.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0');localStorage.setItem('classic.dayNight','dynamic')});
 const origin='https://last-city-classic.pages.dev';
 await page.route(origin+'/**',r=>{const u=new URL(r.request().url()),name=u.pathname.split('/').pop();if(phase==='baseline'&&config.baselineRoutes?.[name])return r.fulfill({path:path.join(__dirname,config.baselineRoutes[name]),contentType:'text/javascript'});if(config.commonFiles?.includes(name))return r.fulfill({path:path.join(__dirname,name),contentType:'text/javascript'});if(phase==='candidate'&&config.routes?.[name])return r.fulfill({path:path.join(__dirname,config.routes[name]),contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':'application/octet-stream'});if(phase==='candidate'&&config.files?.includes(name))return r.fulfill({path:path.join(__dirname,name),contentType:'text/javascript'});if(name==='classic-combat.mjs')return r.fulfill({path:path.join(__dirname,'classic-combat-mint-lod.mjs'),contentType:'text/javascript'});if(name==='coin-rim-lod.mjs')return r.fulfill({path:path.join(__dirname,name),contentType:'text/javascript'});if(name==='Architect-Ruin-Collapsed-Hall.glb')return r.fulfill({path:path.join(__dirname,'architect-ruin-foundation-f.glb'),contentType:'model/gltf-binary'});if(name==='SmartRuin-strong.glb')return r.fulfill({path:path.join(__dirname,'SmartRuin-strong-trim.glb'),contentType:'model/gltf-binary'});if(name==='SmartLantern-focal.glb')return r.fulfill({path:path.join(__dirname,name),contentType:'model/gltf-binary'});if(name==='classic-shader-retention.mjs')return r.fulfill({path:path.join(__dirname,'classic-shader-retention-perspective.mjs'),contentType:'text/javascript'});if(name==='babylon-engine.mjs')return r.fulfill({path:path.join(__dirname,'babylon-engine-premium-precinct-c.mjs'),contentType:'text/javascript'});if(name==='classic-lord-sanctuary.mjs')return r.fulfill({path:path.join(__dirname,'classic-lord-sanctuary-final.mjs'),contentType:'text/javascript'});if(name==='classic-living-camps.mjs')return r.fulfill({path:path.join(__dirname,'classic-living-camps-sunken-final.mjs'),contentType:'text/javascript'});if(name==='classic-energy-quarry.mjs')return r.fulfill({path:path.join(__dirname,'classic-energy-quarry-nature-palette.mjs'),contentType:'text/javascript'});if(name==='classic-plasma-reactor.mjs')return r.fulfill({path:path.join(__dirname,'classic-plasma-reactor-nature-normal.mjs'),contentType:'text/javascript'});if(name==='classic-third-horizon.mjs')return r.fulfill({path:path.join(__dirname,'classic-third-horizon-cinematic.mjs'),contentType:'text/javascript'});if(name==='nature-ground-loader.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-loader-world.mjs'),contentType:'text/javascript'});if(name==='nature-ground-kernel.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-kernel-world.mjs'),contentType:'text/javascript'});if(phase==='candidate'&&config.routes?.[name])return r.fulfill({path:path.join(__dirname,config.routes[name]),contentType:'text/javascript'});if(name==='classic-world.mjs')return r.fulfill({path:path.join(__dirname,'classic-world-tree-composition-candidate.mjs'),contentType:'text/javascript'});if(name==='classic-terrain.mjs')return r.fulfill({path:path.join(__dirname,'classic-terrain-precinct.mjs'),contentType:'text/javascript'});if(files.has(name))return r.fulfill({path:(name==='sakura-horizon-painted.jpg'||name.startsWith('sakura-fortress-'))?path.join(__dirname,'../materials',name):path.join(__dirname,name),contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'application/octet-stream'});const cached=path.join(__dirname,'native-world-cache',u.pathname);if(fs.existsSync(cached)&&fs.statSync(cached).isFile())return r.fulfill({path:cached,contentType:cached.endsWith('.glb')?'model/gltf-binary':'application/octet-stream'});return r.continue()});
 async function boot(profile){const start=Date.now();await page.goto(origin+'/?native=1&gpu=0&nature2='+1+'&natureDetail=1&natureComposition=1&worldArt=B&riverArt=C&shoreArt=1&smartShore=1&smartRiver=B&smartRiverLab=1&worldArtAudit=1&precinctArt=C&bridgeNormals=1&naturalRiverbank=B&focalBridge=B&quarryKit=C&quarryLights=off&perspectiveRetention=1&groundDetail=B&shrineArt=C&mintRim=B&areaRing=B&cinematicNight=1&integratedNature=F&towerPavilion='+(profile==='C'?'Q':'B')+'&premiumPrecinct='+(profile==='C'?'1':'0')+'&architectRuin=1&architectureTerrainAudit=1&architectureTerrainCandidate=1&treeGroundCandidate=1&treeCompositionCandidate=1'+(phase==='candidate'?'&naturalWorldFinal=1&naturalWorldMaterials=1&naturalWorldStructural=1':''),{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});await page.locator('#lobby [data-action=play]:visible').first().click();try{await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&modernRenderer.info().worldInstances>=2235&&modernRenderer.info().worldInstances<=2287&&typeof naturePreviewInspect==='function'&&naturePreviewInspect().active,null,{timeout:180000});}catch(e){console.log('PENDING',JSON.stringify([...pending.entries()].map(([u,t])=>[u,Date.now()-t])));console.log('BOOT STATE',JSON.stringify(await page.evaluate(()=>({inMatch:typeof inMatch!=='undefined'&&inMatch,assetLoading:typeof assetLoading!=='undefined'&&assetLoading,active3D:typeof active3D!=='undefined'&&active3D,time:typeof time!=='undefined'&&time,renderer:typeof modernRenderer!=='undefined'&&modernRenderer?.info?.(),nature:window.naturePreviewInspect?.(),ground:window.smartGroundInspect?.(),body:document.body.innerText.slice(0,1200)}))));throw e;}await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false;if(kickoffActive())advanceKickoff(60)});return {wallMs:Date.now()-start,info:await page.evaluate(()=>naturePreviewInspect())};}








 const root=path.join(out,phase);fs.mkdirSync(root,{recursive:true});
 const enabled=await boot('C');assert.ok(enabled.info.active);
 const snapshot=await page.evaluate(()=>worldArtAuditSnapshot('naturalWorldFinal'));
 fs.writeFileSync(path.join(root,'snapshot.json'),JSON.stringify(snapshot));
 const frames=[];
 for(const view of config.views){
  const position=await page.evaluate(o=>{
    time=o.t;accumulator=0;freezeUntil=Number.MAX_SAFE_INTEGER;
    const p=nearestFree({x:o.heroX??o.x,y:o.heroY??o.y},heroRadius(player));
    player.x=p.x;player.y=p.y;player.angle=o.yaw??0;
    cam.x=p.x;cam.y=p.y;
    if(o.mode==='moba'){setThirdPerson(false);cameraFree=true;cameraFocus={x:o.x,y:o.y};cam.x=o.x;cam.y=o.y;}
    else{setThirdPerson(true);thirdYaw=thirdYawGoal=o.yaw;thirdPitch=-16;thirdPose=null;cameraFree=false;}
    cameraZoom=cameraGoal=o.zoom;rememberPose(cam);
    if(window.__finalCameraObserver){const s=BABYLON.EngineStore.LastCreatedScene;s.onBeforeRenderObservable.remove(window.__finalCameraObserver);window.__finalCameraObserver=null;}
    if(o.eye&&o.target){
      const s=BABYLON.EngineStore.LastCreatedScene;
      window.__finalCameraObserver=s.onBeforeRenderObservable.add(()=>{const c=s.activeCamera;c.mode=BABYLON.Camera.PERSPECTIVE_CAMERA;c.position.set(...o.eye);c.setTarget(new BABYLON.Vector3(...o.target));c.fov=o.fov??.85;});
    }
    return {x:player.x,y:player.y,angle:player.angle};
  },view);
  const f=await page.evaluate(async()=>{
   const s=BABYLON.EngineStore.LastCreatedScene,e=s.getEngine(),counts=[],times=[],intervals=[];let stamp=0,last=0;
   await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('no frames')),60000);let b=s.onBeforeRenderObservable.add(()=>stamp=performance.now());let h=s.onAfterRenderObservable.add(()=>{const now=performance.now();counts.push([e._drawCalls.current,s.getActiveIndices()/3,s.textures.length]);times.push(now-stamp);if(last)intervals.push(now-last);last=now;if(counts.length>=15){clearTimeout(timeout);s.onBeforeRenderObservable.remove(b);s.onAfterRenderObservable.remove(h);resolve()}})});
   const percentile=(a,p)=>{let b=a.slice().sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.max(0,Math.ceil(b.length*p)-1))]};
   const c=s.activeCamera,tail=counts.slice(-7),cpu=times.slice(-7);
   return {time,camera:modernRenderer.info().cameraMode,eye:c.position.asArray(),target:c.target.asArray(),fov:c.fov,ortho:[c.orthoLeft,c.orthoRight,c.orthoTop,c.orthoBottom],counts:counts.at(-1),countsTail:tail,cpuSceneSamplesMs:cpu,cpuMedianMs:percentile(cpu,.5),cpuP95Ms:percentile(cpu,.95),intervalSamplesMs:intervals.slice(-7),gpuTimer:!!e.getCaps().timerQuery,rigs:modernRenderer.info().customHeroAssets,lighting:s.lights.slice(0,2).map(l=>({name:l.name,intensity:l.intensity,direction:l.direction?.asArray()})),resolution:[e.getRenderWidth(),e.getRenderHeight()]};
  });
  frames.push({label:view.label,position,...f});console.log(phase,view.label,JSON.stringify(f));
  await page.screenshot({path:path.join(root,view.label+'.png')});
  fs.writeFileSync(path.join(root,'report.json'),JSON.stringify({phase,enabled,frames,errors},null,2));
 }
 const a=await page.evaluate(region=>window.captureNaturalWorldFinal(region),config.region);fs.writeFileSync(path.join(root,'native-probes.json'),JSON.stringify(a,null,2));
 if(phase==='candidate'){
  const smart=await page.evaluate(()=>window.smartGroundInspect?.());fs.writeFileSync(path.join(root,'shader-inspect.json'),JSON.stringify(smart,null,2));
  const occlusion=await page.evaluate(async()=>{
    const s=BABYLON.EngineStore.LastCreatedScene,wait=()=>new Promise((ok,no)=>{let n=0;const timer=setTimeout(()=>no(Error('occlusion frames timeout')),60000),h=s.onAfterRenderObservable.add(()=>{if(++n>=8){clearTimeout(timer);s.onAfterRenderObservable.remove(h);ok()}})});
    const probe=nearestFree({x:2465,y:725},heroRadius(player));player.x=probe.x;player.y=probe.y;cam.x=probe.x;cam.y=probe.y;cameraFree=false;setThirdPerson(true);cameraZoom=cameraGoal=.78;const playerStart={x:player.x,y:player.y,angle:player.angle};const rows=[];
    const trees=[{x:2489.6,y:700.3},{x:2437,y:763.9},{x:2519.5,y:705.3},{x:2415.3,y:758.3}];
    const yaws=trees.map(t=>Math.atan2(probe.y-t.y,probe.x-t.x));yaws.push(yaws[0]+Math.PI/2);
    // Natural camera motion, no manual scene camera override; same hero and time, rotating actual camera.
    for(const delta of yaws){
     thirdYaw=thirdYawGoal=delta;thirdPose=null;rememberPose(cam);await wait();
     rows.push({delta,player:{x:player.x,y:player.y},camera:s.activeCamera.position.asArray(),target:s.activeCamera.target.asArray(),inspection:window.thirdTreeFadeInspect?.()});
    }
    return {playerStart,rows};
  });fs.writeFileSync(path.join(root,'occlusion-inspect.json'),JSON.stringify(occlusion,null,2));
 }

 assert.ok(frames.every(f=>f.rigs===10));assert.deepEqual(errors,[]);console.log('PASS NATURAL WORLD FINAL',phase);
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
