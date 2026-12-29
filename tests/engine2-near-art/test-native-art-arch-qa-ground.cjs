const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const started=Date.now(),mode=process.env.LC_QA_GROUND_MODE;if(!['capture','restore'].includes(mode)||!process.env.LC_QA_ART_CONFIG||!process.env.LC_QA_OUT)throw Error('Explicit next-candidate LC_QA_GROUND_MODE, LC_QA_ART_CONFIG, LC_QA_OUT required; do not rerun045 just to seal');
const out=path.resolve(__dirname,process.env.LC_QA_OUT);if(fs.existsSync(out))throw Error('QA output directory already exists');fs.mkdirSync(out,{recursive:true});
const crypto=require('node:crypto'),historicalIndex=path.join(__dirname,'../public-1810/index.html'),historicalBytes=fs.readFileSync(historicalIndex),historicalGitBlob=crypto.createHash('sha1').update(Buffer.from('blob '+historicalBytes.length+'\0')).update(historicalBytes).digest('hex');assert.equal(historicalGitBlob,'fa7869b2b20bbcdebdbd43e46eb33dd5e291825d');
const routeConfig=JSON.parse(fs.readFileSync(path.resolve(__dirname,process.env.LC_QA_ART_CONFIG),'utf8'));
const files=new Set(['architecture-terrain-audit-runtime.mjs','architecture-terrain-reference.mjs','architecture-terrain-placement.mjs','architect-terrain-foundation.mjs','architecture-foundation-material.mjs','tree-ground-integration.mjs','tree-ground-material.mjs','terrain-ground-contact-paint.mjs','tree-root-contact.mjs','nature-pack.mjs','nature-ground-loader.mjs','nature-ground-kernel.mjs','nature-ground-worker.mjs','classic-nature-hybrid-pack.bin.gz','rounded-foliage-atlas.webp','green-foliage-atlas.webp','nature-horizon.mjs','sakura-horizon-painted.jpg','nature-contact.mjs','nature-meadow.mjs','nature-meadow-decor-v2.mjs','nature-edge-band.mjs','nature-landscape-composition.mjs','world-composition-system.mjs','village-precinct.mjs','village-precinct-premium.mjs','village-courtyard-premium-paint.mjs','integrated-nature.mjs','grove-garden-v2.mjs','grove-garden-ground.mjs','smart-ground-detail-garden.mjs','terrain-material-detail-garden.png','nature-night-garden.mjs','nature-night-cinematic.mjs','premium-pavilion.mjs','premium-pavilion-c.mjs','village-courtyard-premium-mosaic.mjs','river-surface-art.mjs','shore-motif-variation.mjs','smart-river-shader-v1.1.mjs','precinct-composition.mjs','riverbank-natural-v1.1.mjs','focal-bridge-art.mjs','quarry-world-kit.mjs','quarry-landmark-kit.mjs','quarry-light-kit.mjs','smart-ground-detail.mjs','terrain-material-detail-atlas.png','river-shoal-kit.mjs','tower-pavilion-shell.mjs','focal-river-shader.mjs','bridge-normal-audit.mjs','classic-scarab-ruins-normal.mjs','nature-local-contrast.mjs','nature-ridge.mjs','nature-night.mjs','nature-fortress-art.mjs','nature-fortress-uv.mjs','sakura-fortress-trim.jpg','sakura-fortress-emission.png','ground-microdetail.png','stone-moss-albedo-atlas.jpg','terrain-albedo-atlas.jpg']);
// Exact same ground-local resolution used by preflight and actual route.
// Candidate routeConfig override always wins; remote bytes pinned only from
// prior complete actual capture with explicit opt-in.
const worldFile=path.resolve(__dirname,routeConfig.routes?.['classic-world.mjs']||'classic-world-art-arch-qa-ground.mjs');
const groundOverrides={'classic-world.mjs':worldFile,'qa-static-ground-snapshot.mjs':path.join(__dirname,'qa-static-ground-snapshot.mjs'),'classic-terrain.mjs':path.join(__dirname,'classic-terrain-precinct.mjs'),'nature-ground-loader.mjs':path.join(__dirname,'nature-ground-loader-world.mjs'),'nature-ground-kernel.mjs':path.join(__dirname,'nature-ground-kernel-world.mjs'),'classic-energy-quarry.mjs':path.join(__dirname,'classic-energy-quarry-nature-palette.mjs'),'classic-living-camps.mjs':path.join(__dirname,'classic-living-camps-sunken-final.mjs'),'classic-plasma-reactor.mjs':path.join(__dirname,'classic-plasma-reactor-nature-normal.mjs')};
function groundLocal(name){
 if(name==='index.html')return historicalIndex;
 if(routeConfig.routes?.[name])return path.resolve(__dirname,routeConfig.routes[name]);
 if(groundOverrides[name])return groundOverrides[name];
 if(routeConfig.files?.includes(name)||files.has(name)){const p=path.join(__dirname,name);if(fs.existsSync(p))return p}
 if(['classic-drone-canopy.mjs','classic-battleground.mjs','classic-scarab-ruins.mjs'].includes(name)){const p=path.join(__dirname,'../public-1810',name);if(fs.existsSync(p))return p}
 return null
}
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../../.local-browsers/chrome-headless-shell-linux64/chrome-headless-shell'),headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});try{
 const {REQUIRED_GROUND_SOURCES_044}=await import('./qa-static-ground-snapshot.mjs'),{extractGroundPipeline,createGroundSourceInventory,prepareGroundRestoreInventory,saveCapturedQAGround}=await import('./qa-ground-source-inventory.mjs');
 extractGroundPipeline(fs.readFileSync(worldFile));const requiredGround=new Set([...REQUIRED_GROUND_SOURCES_044,'classic-world.mjs']);
 const origin='https://last-city-classic.pages.dev',inventory=createGroundSourceInventory({dir:path.join(out,'ground-cache'),origin}),localBytes=new Map();
 for(const n of REQUIRED_GROUND_SOURCES_044){const p=groundLocal(n);if(p&&fs.existsSync(p))localBytes.set(n,fs.readFileSync(p))}
 let restore=null,restoreInvalid=null,reference=null;
 if(mode==='restore'&&process.env.LC_QA_GROUND_REFERENCE){const dir=path.resolve(__dirname,process.env.LC_QA_GROUND_REFERENCE);reference={dir,manifest:JSON.parse(fs.readFileSync(path.join(dir,'ground-snapshot-sealed.json'),'utf8')),bytes:fs.readFileSync(path.join(dir,'ground-snapshot.bin'))};const priorInventory=JSON.parse(fs.readFileSync(path.join(dir,'ground-source-inventory.json'),'utf8'));for(const {name} of priorInventory.sourceManifest.files){requiredGround.add(name);const p=groundLocal(name);if(p&&fs.existsSync(p))localBytes.set(name,fs.readFileSync(p));}restore=await prepareGroundRestoreInventory({dir,localBytes,worldBytes:fs.readFileSync(worldFile),pinRemote:process.env.LC_QA_PIN_REMOTE==='1'});if(!restore.ok){restoreInvalid=restore.reason;console.log('QA GROUND PRECHECK MISS',restore.reason)}}
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[],pendingRequests=new Map();page.on("request",r=>pendingRequests.set(r.url(),Date.now()));page.on("requestfinished",r=>pendingRequests.delete(r.url()));page.on("requestfailed",r=>{console.log("REQFAIL",r.url(),r.failure()?.errorText);pendingRequests.delete(r.url());});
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
 page.context().on('response',response=>inventory.observe(response));
 if(restore?.ok)await page.addInitScript(({manifest,sourceManifest,bytesURL})=>{window.__lcQAGroundRestore={manifest,sourceManifest,bytesURL}},{manifest:reference.manifest,sourceManifest:restore.sourceManifest,bytesURL:origin+'/__qa-ground-snapshot.bin'});
 await page.route(origin+'/**',r=>{const u=new URL(r.request().url()),name=u.pathname.split('/').pop();if(u.pathname==='/__qa-ground-snapshot.bin'){if(!restore?.ok||restoreInvalid)return r.fulfill({status:409,body:'QA snapshot unavailable'});return r.fulfill({body:reference.bytes,contentType:'application/octet-stream'});}
 if(requiredGround.has(name)&&name!=='classic-world-ground-pipeline'){const local=groundLocal(name);if(local&&fs.existsSync(local)){const body=fs.readFileSync(local),expected=restore?.ok&&restore.sourceManifest.files.find(q=>q.name===name);if(expected&&crypto.createHash('sha256').update(body).digest('hex')!==expected.sha256)restoreInvalid='source changed during request '+name;return r.fulfill({body,contentType:name==='index.html'?'text/html; charset=utf-8':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.bin.gz')?'application/octet-stream':'text/javascript'});}
 const pin=restore?.ok&&restore.pins.get(name);if(pin){if(!pin.urls.includes(u.href)){restoreInvalid='unexpected frozen source URL '+u.href;return r.continue()}return r.fulfill({body:pin.bytes,contentType:name==='index.html'?'text/html; charset=utf-8':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.bin.gz')?'application/octet-stream':'text/javascript'});}}
if(u.pathname==='/'||u.pathname==='/index.html')return r.fulfill({body:historicalBytes,contentType:'text/html; charset=utf-8'});if(routeConfig.routes?.[name]){const p=path.join(__dirname,routeConfig.routes[name]);return r.fulfill({path:p,contentType:p.endsWith('.glb')?'model/gltf-binary':p.endsWith('.png')?'image/png':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.webp')?'image/webp':'text/javascript'});}if(name==='classic-combat.mjs')return r.fulfill({path:path.join(__dirname,'classic-combat-mint-lod.mjs'),contentType:'text/javascript'});if(name==='coin-rim-lod.mjs')return r.fulfill({path:path.join(__dirname,name),contentType:'text/javascript'});if(name==='Architect-Ruin-Collapsed-Hall.glb')return r.fulfill({path:path.join(__dirname,'architect-ruin-foundation-f.glb'),contentType:'model/gltf-binary'});if(name==='SmartRuin-strong.glb')return r.fulfill({path:path.join(__dirname,'SmartRuin-strong-trim.glb'),contentType:'model/gltf-binary'});if(name==='SmartLantern-focal.glb')return r.fulfill({path:path.join(__dirname,name),contentType:'model/gltf-binary'});if(name==='classic-shader-retention.mjs')return r.fulfill({path:path.join(__dirname,'classic-shader-retention-perspective.mjs'),contentType:'text/javascript'});if(name==='babylon-engine.mjs')return r.fulfill({path:path.join(__dirname,'babylon-engine-premium-precinct-c.mjs'),contentType:'text/javascript'});if(name==='classic-lord-sanctuary.mjs')return r.fulfill({path:path.join(__dirname,'classic-lord-sanctuary-final.mjs'),contentType:'text/javascript'});if(name==='classic-living-camps.mjs')return r.fulfill({path:path.join(__dirname,'classic-living-camps-sunken-final.mjs'),contentType:'text/javascript'});if(name==='classic-energy-quarry.mjs')return r.fulfill({path:path.join(__dirname,'classic-energy-quarry-nature-palette.mjs'),contentType:'text/javascript'});if(name==='classic-plasma-reactor.mjs')return r.fulfill({path:path.join(__dirname,'classic-plasma-reactor-nature-normal.mjs'),contentType:'text/javascript'});if(name==='classic-third-horizon.mjs')return r.fulfill({path:path.join(__dirname,'classic-third-horizon-cinematic.mjs'),contentType:'text/javascript'});if(name==='nature-ground-loader.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-loader-world.mjs'),contentType:'text/javascript'});if(name==='nature-ground-kernel.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-kernel-world.mjs'),contentType:'text/javascript'});if(name==='classic-world.mjs')return r.fulfill({path:path.join(__dirname,'classic-world-art-arch-pr222.mjs'),contentType:'text/javascript'});if(routeConfig.files?.includes(name))return r.fulfill({path:path.join(__dirname,name),contentType:'text/javascript'});if(name==='classic-terrain.mjs')return r.fulfill({path:path.join(__dirname,'classic-terrain-precinct.mjs'),contentType:'text/javascript'});if(files.has(name))return r.fulfill({path:(name==='sakura-horizon-painted.jpg'||name.startsWith('sakura-fortress-'))?path.join(__dirname,'../materials',name):path.join(__dirname,name),contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'application/octet-stream'});const cached=path.join(__dirname,'native-world-cache',u.pathname);if(fs.existsSync(cached)&&fs.statSync(cached).isFile())return r.fulfill({path:cached,contentType:cached.endsWith('.glb')?'model/gltf-binary':'application/octet-stream'});const pinned=path.join(__dirname,'../public-1810',name);if(['classic-drone-canopy.mjs','classic-battleground.mjs','classic-scarab-ruins.mjs'].includes(name)&&fs.existsSync(pinned))return r.fulfill({path:pinned,contentType:'text/javascript'});return r.continue()});
 async function boot(profile){const start=Date.now();await page.goto(origin+'/?native=1&gpu=0&nature2='+1+'&natureDetail=1&natureComposition=1&worldArt=B&riverArt=C&shoreArt=1&smartShore=1&smartRiver=B&smartRiverLab=1&worldArtAudit=1&precinctArt=C&bridgeNormals=1&naturalRiverbank=B&focalBridge=B&quarryKit=C&quarryLights=off&perspectiveRetention=1&groundDetail=B&shrineArt=C&mintRim=B&areaRing=B&cinematicNight=1&integratedNature=F&towerPavilion='+(profile==='C'?'Q':'B')+'&premiumPrecinct='+(profile==='C'?'1':'0')+'&architectRuin=1&architectureTerrainAudit=1&architectureTerrainCandidate=1&treeGroundCandidate=1&shrinePrecinctFinal=1'+(routeConfig.query||'').replace(/&groundSnapshot044=1/g,'')+'&qaGroundCapture=1'+(mode==='restore'?'&qaGroundRestore=1':''),{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});await page.locator('#lobby [data-action=play]:visible').first().click();try{await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&modernRenderer.info().worldInstances>=2235&&typeof naturePreviewInspect==='function'&&naturePreviewInspect().active,null,{timeout:540000});}catch(e){console.log('PENDING',JSON.stringify([...pendingRequests.entries()].map(([u,t])=>[u,Date.now()-t])));console.log('BOOT STATE',JSON.stringify(await page.evaluate(()=>({turboPrep:window.__turboPrep?{phase:window.__turboPrep.phase,loaded:window.__turboPrep.loaded(),pending:window.__turboPrep.pending()}:null,inMatch:typeof inMatch!=='undefined'&&inMatch,assetLoading:typeof assetLoading!=='undefined'&&assetLoading,active3D:typeof active3D!=='undefined'&&active3D,time:typeof time!=='undefined'&&time,renderer:typeof modernRenderer!=='undefined'&&modernRenderer?.info?.(),nature:window.naturePreviewInspect?.(),ground:window.smartGroundInspect?.(),body:document.body.innerText.slice(0,1200)}))));throw e;}await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false;if(kickoffActive())advanceKickoff(60)});return {wallMs:Date.now()-start,info:await page.evaluate(()=>naturePreviewInspect())};}







 const profiles=['C'];
 const assetRows=[];for(const a of routeConfig.assetManifest||[]){const p=path.resolve(__dirname,a.path),bytes=fs.statSync(p).size,hash=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');assetRows.push({...a,bytes,sha256:hash});assert.ok(bytes<=25*1024*1024,'Cloudflare per-file 25MiB '+a.path);if(a.sha256)assert.equal(hash,a.sha256,'declared exact asset hash');}
 assert.ok(assetRows.length>0,'explicit candidate assetManifest required');
 
 for(const profile of profiles){
 const root=path.join(out,profile);fs.mkdirSync(root,{recursive:true});fs.writeFileSync(path.join(root,'asset-manifest.json'),JSON.stringify(assetRows,null,2));
 const enabled=await boot(profile);assert.ok(enabled.info.active);
 const stat=enabled.info.status.villagePrecinct;
 const snapshot=await page.evaluate(()=>worldArtAuditSnapshot('turbo-precinct'));
 const qaGround=enabled.info.status.qaGroundSnapshot||null;
 if(qaGround?.restored){const inv=await inventory.finalize(),expected=new Map(restore.sourceManifest.files.map(q=>[q.name,q.sha256]));const mismatched=inv.entries.filter(q=>expected.has(q.name)&&expected.get(q.name)!==q.sha256);assert.ok(!restoreInvalid&&!mismatched.length&&!inv.conflicts.length&&!inv.errors.length,'QA restored source request drift');console.log('QA GROUND RESTORED',JSON.stringify(qaGround));}
 else{const saved=await saveCapturedQAGround(page,inventory,path.join(out,'ground-cache'));console.log('QA GROUND CAPTURE',JSON.stringify({...saved,sources:saved.sources?{complete:saved.sources.complete,missing:saved.sources.missing,errors:saved.sources.errors,conflicts:saved.sources.conflicts}:null}));}
 fs.writeFileSync(path.join(root,'snapshot.json'),JSON.stringify(snapshot));
 assert.ok(snapshot.items.length>=(routeConfig.minInstances??2235)&&snapshot.items.length<=(routeConfig.maxInstances??2300),'declared snapshot item budget');
 const geometry=await page.evaluate(names=>{const s=BABYLON.EngineStore.LastCreatedScene;return s.meshes.filter(m=>names.includes(m.name)||/^classic \/ (ruin|shrine)/.test(m.name)).map(m=>({name:m.name,verts:m.getTotalVertices(),tri:m.getTotalIndices()/3,texture:m.material?.diffuseTexture?.name||null,ready:m.material?.diffuseTexture?.isReady()||false,uid:m.uniqueId}))},(routeConfig.qa?.geometryTargets||[]).map(q=>q.name));
  const towerAnchors=await page.evaluate(()=>towers.map(t=>({x:t.x,y:t.y,team:t.team})));
 const blue=towerAnchors.filter(t=>t.team===0).sort((a,b)=>Math.hypot(a.x-1500,a.y-1500)-Math.hypot(b.x-1500,b.y-1500))[0],red=towerAnchors.filter(t=>t.team===1).sort((a,b)=>Math.hypot(a.x-1500,a.y-1500)-Math.hypot(b.x-1500,b.y-1500))[0];
 const towerView=(label,t,day)=>({label,mode:'third',x:t.x+48,y:t.y+85,yaw:Math.atan2(-85,-48)+.42,t:day,zoom:.78});
 const towerGeometry=await page.evaluate(()=>{const s=BABYLON.EngineStore.LastCreatedScene;return s.transformNodes.filter(m=>/^tower:[01]:[0-9.]+:[0-9.]+$/.test(m.name)).map(r=>({name:r.name,position:r.position.asArray(),parts:r.getChildMeshes().map(m=>({name:m.name,tri:m.getTotalIndices()/3,material:m.material?.name}))}));});
 assert.ok(towerGeometry.length>=2);
 const views=[
 {label:'village-day-overhead',mode:'moba',x:1200,y:825,t:150,zoom:.78},
 {label:'village-night-overhead',mode:'moba',x:1200,y:825,t:390,zoom:.78},
 {label:'village-day-third',mode:'third',x:1165,y:905,yaw:-.93,t:150,zoom:.78},
 {label:'village-night-third',mode:'third',x:1165,y:905,yaw:-.93,t:390,zoom:.78},
 ...(routeConfig.extraViews||[])
 ];
  const candidateStatus=enabled.info.status;
 const candidateAudit=await page.evaluate(()=>captureArchitectureTerrain());candidateAudit.errors=errors.slice();fs.writeFileSync(path.join(root,'architecture-audit.json'),JSON.stringify(candidateAudit));
 const declared=routeConfig.supportHook || 'captureTurboPrecinctSupports';
 const support=await page.evaluate(name=>typeof window[name]==='function'?window[name]():null,declared);fs.writeFileSync(path.join(root,'role-support.json'),JSON.stringify(support,null,2));
  const textures=(await import('./texture-ownership-audit.mjs')).captureTextureOwnership;
 const texSource=textures.toString();
 const textureRows={};
 const captureTextures=label=>page.evaluate(({source,label})=>new Function('return ('+source+')')()(BABYLON.EngineStore.LastCreatedScene,label),{source:texSource,label});
 textureRows.prepare=await captureTextures('prepare');
 // Read-only gameplay inventory/point smoke evidence. Archived 044 has no corresponding
 // runtime grid, so this cannot claim dynamic A/B navigation equivalence.
 const gameProof=await page.evaluate(()=>{
  const pos=o=>({x:o.x,y:o.y,r:o.r??null,kind:o.kind??null,team:o.team??null});
  const obs=navigationIndex().all.map(pos);
  const probe=[];for(let y=700;y<=1000;y+=20)for(let x=1040;x<=1360;x+=20){const p={x,y};probe.push({x,y,free:free(x,y,14),cover:inCover(p),nearest:nearestFree(p,14)});}
  const bridges=(river?.bridgeState?.bridges||[]).map(b=>({id:b.id??null,x:b.x??null,y:b.y??null,hp:b.hp??null,passable:river.bridgeState.isPassable?.(b)??null}));
  return {map:idx,size:S,heroR:heroRadius(player),obstacles:obs,cover:bush.map(pos),bridges,probes:probe,limitations:['candidate-only actual collision and cover grid, baseline 044 has no matching game grid; exact canonical world/strategy and pinned source compared separately']};
 });
 fs.writeFileSync(path.join(root,'gameplay-proof.json'),JSON.stringify(gameProof,null,2));
 const frames=[];
 for(const view of views){
  const position=await page.evaluate(o=>{
   time=o.t;accumulator=0;freezeUntil=Number.MAX_SAFE_INTEGER;
   if(o.mode==='moba'){setThirdPerson(false);cameraFree=true;cameraFocus={x:o.x,y:o.y};cam.x=o.x;cam.y=o.y;}
   else{
    const p=nearestFree({x:o.x,y:o.y},heroRadius(player));player.x=p.x;player.y=p.y;player.angle=o.yaw;cam.x=p.x;cam.y=p.y;setThirdPerson(true);thirdYaw=thirdYawGoal=o.yaw;thirdPitch=-16;thirdPose=null;cameraFree=false;
   }cameraZoom=cameraGoal=o.zoom;rememberPose(cam);const s=BABYLON.EngineStore.LastCreatedScene;if(window.__turboObserver){s.onBeforeRenderObservable.remove(window.__turboObserver);window.__turboObserver=null;}if(o.eye&&o.target){window.__turboObserver=s.onBeforeRenderObservable.add(()=>{const c=s.activeCamera;c.mode=BABYLON.Camera.PERSPECTIVE_CAMERA;c.position.set(...o.eye);c.setTarget(new BABYLON.Vector3(...o.target));c.fov=o.fov??.85;});}return {x:player.x,y:player.y};
  },view);
  const f=await page.evaluate(async()=>{const s=BABYLON.EngineStore.LastCreatedScene,e=s.getEngine(),counts=[],times=[];let stamp=0;
   await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('no frames')),45000);let b=s.onBeforeRenderObservable.add(()=>stamp=performance.now());let h=s.onAfterRenderObservable.add(()=>{counts.push([e._drawCalls.current,s.getActiveIndices()/3,s.textures.length]);times.push(performance.now()-stamp);if(counts.length>=12){clearTimeout(timeout);s.onBeforeRenderObservable.remove(b);s.onAfterRenderObservable.remove(h);resolve()}})});
   return {time,camera:modernRenderer.info().cameraMode,eye:s.activeCamera.position.asArray(),target:s.activeCamera.target.asArray(),counts:counts.at(-1),countsTail:counts.slice(-3),cpuSceneSamplesMs:times.slice(-7),cpuMedianMs:times.slice(-7).sort((a,b)=>a-b)[3],cpuP95Ms:Math.max(...times.slice(-7)),resolution:[e.getRenderWidth(),e.getRenderHeight()],gpuTimer:!!e.getCaps().timerQuery,rigs:modernRenderer.info().customHeroAssets,lighting:s.lights.slice(0,2).map(l=>({name:l.name,intensity:l.intensity,direction:l.direction?.asArray()}))};
  });
  const modularNative=await page.evaluate(()=>window.captureArtArch222Native?.()||[]);frames.push({label:view.label,position,...f,modularNative});console.log(profile,view.label,JSON.stringify(f));
  await page.screenshot({path:path.join(root,view.label+'.png')});textureRows[view.label]=await captureTextures(view.label);fs.writeFileSync(path.join(root,'texture-ownership.json'),JSON.stringify(textureRows));
  fs.writeFileSync(path.join(root,'report.json'),JSON.stringify({profile,enabled,geometry,towerGeometry,frames,errors,historicalGitBlob,assetManifest:assetRows,sourceHash:require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname,routeConfig.routes?.['classic-world.mjs']||'classic-world-art-arch-pr222.mjs'))).digest('hex'),elapsedMs:Date.now()-started},null,2));
 }
 const fadeAvailable=await page.evaluate(()=>{const s=BABYLON.EngineStore.LastCreatedScene;if(window.__turboObserver){s.onBeforeRenderObservable.remove(window.__turboObserver);window.__turboObserver=null;}return ['__lcOcclusionSites','__lcOcclusionPredict','thirdTreeFadeInspect'].every(n=>typeof window[n]==='function')});
 const fade={status:'PENDING_DIAGNOSTIC_HOOKS',fixture:null,rows:[]};
 if(fadeAvailable && routeConfig.fade===true){
  const fixture=await page.evaluate(()=>{
   const started=performance.now(),sites=window.__lcOcclusionSites().filter(a=>a.height>32&&a.x>250&&a.y>250&&a.x<S-250&&a.y<S-250);
   sites.sort((a,b)=>Math.hypot(a.x-2465,a.y-725)-Math.hypot(b.x-2465,b.y-725));
   const pose=(p,yaw)=>ClassicThirdCamera.pose(p,yaw,-16,(x,y)=>modernRenderer.height(x,y),thirdCameraClear,S,172,null,1/60);
   const hit=(p,e)=>window.__lcOcclusionPredict(p,e);
   for(const tree of sites.slice(0,35)){
    const same=t=>t.key===tree.key&&Math.hypot(t.x-tree.x,t.y-tree.y)<.001;
    const R=(tree.renderRadius??tree.r)*.83+3;
    for(let k=0;k<12;k++){const yaw=k*Math.PI/6,fx=Math.cos(yaw),fy=Math.sin(yaw);
     for(const dist of [75,100,120])for(const side of [0,R*.45,-R*.45,R*.82,-R*.82]){
      if(performance.now()-started>15000)return {failed:true,reason:'bounded fixture search timeout',sites:sites.length};
      const p={x:tree.x+fx*dist-fy*side,y:tree.y+fy*dist+fx*side};const legal=nearestFree(p,heroRadius(player));if(Math.hypot(legal.x-p.x,legal.y-p.y)>1e-5)continue;
      const positive=pose(p,yaw),a=hit(p,positive.eye);if(!a.some(t=>same(t)&&t.hits?.some(h=>h.trianglesHit>0)))continue;
      const negative=pose(p,yaw+Math.PI),b=hit(p,negative.eye);if(b.some(t=>same(t)&&t.hits?.some(h=>h.trianglesHit>0)))continue;
      return {tree,p,yaw,positive,negative,positivePredicted:a,negativePredicted:b,heroGround:modernRenderer.height(p.x,p.y),sites:sites.length};
     }
    }
   }return {failed:true,reason:'no legal actual canopy triangle fixture',sites:sites.length};
  });
  fade.fixture=fixture;fade.status=fixture.failed?'FAIL_NO_POSITIVE_TRIANGLE_FIXTURE':'CAPTURED_PENDING_VERIFY';
  if(!fixture.failed)for(const [label,delta] of [['fade-positive',0],['fade-negative',Math.PI],['fade-return',0]]){
   const row=await page.evaluate(async a=>{
    time=150;accumulator=0;freezeUntil=Number.MAX_SAFE_INTEGER;player.x=a.p.x;player.y=a.p.y;player.angle=a.yaw;cam.x=player.x;cam.y=player.y;if(!thirdPerson)setThirdPerson(true);thirdYaw=thirdYawGoal=a.yaw+a.delta;thirdPitch=-16;thirdPose=null;cameraFree=false;cameraZoom=cameraGoal=.78;rememberPose(cam);
    const s=BABYLON.EngineStore.LastCreatedScene,e=s.getEngine();let n=0,counts=[];
    await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error('fade frames timeout')),60000),h=s.onAfterRenderObservable.add(()=>{counts.push([e._drawCalls.current,s.getActiveIndices()/3,s.textures.length]);if(++n>=10){clearTimeout(timer);s.onAfterRenderObservable.remove(h);ok()}})});
    const c=s.activeCamera,eye={x:c.position.x,y:c.position.z,z:c.position.y},hero={x:player.x,y:player.y};
    return {player:hero,eye,target:c.target.asArray(),mode:c.mode,time,rigs:modernRenderer.info().customHeroAssets,counts:counts.at(-1),prediction:window.__lcOcclusionPredict(hero,eye),inspection:window.thirdTreeFadeInspect(),pose:thirdPose};
   },{...fixture,delta});
   fade.rows.push({label,...row});await page.screenshot({path:path.join(root,label+'.png')});fs.writeFileSync(path.join(root,'fade-report.json'),JSON.stringify(fade,null,2));
  }
 }
 if(routeConfig.fade!==true)fade.status='NOT_REPEATED_PREVIOUS_TARGETED_GATE';
 fs.writeFileSync(path.join(root,'fade-report.json'),JSON.stringify(fade,null,2));
 fs.writeFileSync(path.join(root,'timing.json'),JSON.stringify({elapsedMs:Date.now()-started,bootMs:enabled.wallMs,viewCount:frames.length,fadeStatus:fade.status,errors},null,2));
  assert.ok(frames.every(f=>f.rigs===10));assert.deepEqual(errors,[]);console.log('NATIVE CAPTURE COMPLETE',profile,fade.status);
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
