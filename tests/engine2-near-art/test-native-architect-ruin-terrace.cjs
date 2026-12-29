const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const out=path.join(__dirname,'rendered-architect-ruin-terrace');fs.mkdirSync(out,{recursive:true});
const files=new Set(['ruin-foundation-contact.mjs','ruin-pier-contact.mjs','nature-pack.mjs','nature-ground-loader.mjs','nature-ground-kernel.mjs','nature-ground-worker.mjs','classic-nature-hybrid-pack.bin.gz','rounded-foliage-atlas.webp','green-foliage-atlas.webp','nature-horizon.mjs','sakura-horizon-painted.jpg','nature-contact.mjs','nature-meadow.mjs','nature-meadow-decor-v2.mjs','nature-edge-band.mjs','nature-landscape-composition.mjs','world-composition-system.mjs','village-precinct.mjs','village-precinct-premium.mjs','village-courtyard-premium-paint.mjs','integrated-nature.mjs','grove-garden-v2.mjs','grove-garden-ground.mjs','smart-ground-detail-garden.mjs','terrain-material-detail-garden.png','nature-night-garden.mjs','nature-night-cinematic.mjs','premium-pavilion.mjs','premium-pavilion-c.mjs','village-courtyard-premium-mosaic.mjs','river-surface-art.mjs','shore-motif-variation.mjs','smart-river-shader-v1.1.mjs','precinct-composition.mjs','riverbank-natural-v1.1.mjs','focal-bridge-art.mjs','quarry-world-kit.mjs','quarry-landmark-kit.mjs','quarry-light-kit.mjs','smart-ground-detail.mjs','terrain-material-detail-atlas.png','river-shoal-kit.mjs','tower-pavilion-shell.mjs','focal-river-shader.mjs','bridge-normal-audit.mjs','classic-scarab-ruins-normal.mjs','nature-local-contrast.mjs','nature-ridge.mjs','nature-night.mjs','nature-fortress-art.mjs','nature-fortress-uv.mjs','sakura-fortress-trim.jpg','sakura-fortress-emission.png','ground-microdetail.png','stone-moss-albedo-atlas.jpg','terrain-albedo-atlas.jpg']);
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('../../.local-browsers/chrome-headless-shell-linux64/chrome-headless-shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[];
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
 await page.route(origin+'/**',r=>{const u=new URL(r.request().url()),name=u.pathname.split('/').pop();if(name==='classic-combat.mjs')return r.fulfill({path:path.join(__dirname,'classic-combat-mint-lod.mjs'),contentType:'text/javascript'});if(name==='coin-rim-lod.mjs')return r.fulfill({path:path.join(__dirname,name),contentType:'text/javascript'});if(name==='Architect-Ruin-Collapsed-Hall.glb')return r.fulfill({path:path.join(__dirname,'architect-ruin-foundation-f.glb'),contentType:'model/gltf-binary'});if(name==='SmartRuin-strong.glb')return r.fulfill({path:path.join(__dirname,'SmartRuin-strong-trim.glb'),contentType:'model/gltf-binary'});if(name==='SmartLantern-focal.glb')return r.fulfill({path:path.join(__dirname,name),contentType:'model/gltf-binary'});if(name==='classic-shader-retention.mjs')return r.fulfill({path:path.join(__dirname,'classic-shader-retention-perspective.mjs'),contentType:'text/javascript'});if(name==='babylon-engine.mjs')return r.fulfill({path:path.join(__dirname,'babylon-engine-premium-precinct-c.mjs'),contentType:'text/javascript'});if(name==='classic-lord-sanctuary.mjs')return r.fulfill({path:path.join(__dirname,'classic-lord-sanctuary-final.mjs'),contentType:'text/javascript'});if(name==='classic-living-camps.mjs')return r.fulfill({path:path.join(__dirname,'classic-living-camps-sunken-final.mjs'),contentType:'text/javascript'});if(name==='classic-energy-quarry.mjs')return r.fulfill({path:path.join(__dirname,'classic-energy-quarry-nature-palette.mjs'),contentType:'text/javascript'});if(name==='classic-plasma-reactor.mjs')return r.fulfill({path:path.join(__dirname,'classic-plasma-reactor-nature-normal.mjs'),contentType:'text/javascript'});if(name==='classic-third-horizon.mjs')return r.fulfill({path:path.join(__dirname,'classic-third-horizon-cinematic.mjs'),contentType:'text/javascript'});if(name==='nature-ground-loader.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-loader-world.mjs'),contentType:'text/javascript'});if(name==='nature-ground-kernel.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-kernel-world.mjs'),contentType:'text/javascript'});if(name==='classic-world.mjs')return r.fulfill({path:path.join(__dirname,'classic-world-architect-ruin-terrace.mjs'),contentType:'text/javascript'});if(name==='classic-terrain.mjs')return r.fulfill({path:path.join(__dirname,'classic-terrain-precinct.mjs'),contentType:'text/javascript'});if(files.has(name))return r.fulfill({path:(name==='sakura-horizon-painted.jpg'||name.startsWith('sakura-fortress-'))?path.join(__dirname,'../materials',name):path.join(__dirname,name),contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'application/octet-stream'});return r.continue()});
 async function boot(profile){const start=Date.now();await page.goto(origin+'/?native=1&gpu=0&nature2='+1+'&natureDetail=1&natureComposition=1&worldArt=B&riverArt=C&shoreArt=1&smartShore=1&smartRiver=B&smartRiverLab=1&worldArtAudit=1&precinctArt=C&bridgeNormals=1&naturalRiverbank=B&focalBridge=B&quarryKit=C&quarryLights=off&perspectiveRetention=1&groundDetail=B&shrineArt=C&mintRim=B&areaRing=B&cinematicNight=1&integratedNature=F&towerPavilion='+(profile==='C'?'Q':'B')+'&premiumPrecinct='+(profile==='C'?'1':'0')+'&architectRuin=1&architectRuinPremium=1',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});await page.locator('#lobby [data-action=play]:visible').first().click();try{await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3&&typeof naturePreviewInspect==='function',null,{timeout:100000});}catch(e){console.log('BOOT STATE',JSON.stringify(await page.evaluate(()=>({inMatch:typeof inMatch!=='undefined'&&inMatch,assetLoading:typeof assetLoading!=='undefined'&&assetLoading,active3D:typeof active3D!=='undefined'&&active3D,time:typeof time!=='undefined'&&time,renderer:typeof modernRenderer!=='undefined'&&modernRenderer?.info?.(),nature:window.naturePreviewInspect?.(),ground:window.smartGroundInspect?.(),body:document.body.innerText.slice(0,1200)}))));throw e;}await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false});return {wallMs:Date.now()-start,info:await page.evaluate(()=>naturePreviewInspect())};}







 const profiles=process.argv.slice(2);if(!profiles.length)profiles.push('C');
 for(const profile of profiles){
 const root=path.join(out,profile);fs.mkdirSync(root,{recursive:true});
 const enabled=await boot(profile);assert.ok(enabled.info.active);
 const stat=enabled.info.status.villagePrecinct;
 if(profile==='C'){assert.ok(stat&&stat.routeCount===3&&stat.moved>=150&&stat.paint.patches>=180,JSON.stringify(stat));}else assert.equal(stat,null);
 console.log('VILLAGE',profile,JSON.stringify(stat));
 const foundationContact=enabled.info.status.ruinFoundationContact;
 const foundationPaint=enabled.info.status.ruinFoundationPaint;
 assert.ok(foundationContact&&foundationPaint,JSON.stringify(enabled.info.status).slice(-2000));
 assert.ok(foundationContact.nativeUpload.indicesEqual&&foundationContact.nativeUpload.maxHorizontalDelta===0&&foundationContact.nativeUpload.maxUpperYDelta===0&&foundationContact.nativeUpload.maxUVDelta===0,JSON.stringify(foundationContact.nativeUpload));
 const snapshot=await page.evaluate(()=>worldArtAuditSnapshot('village'));
 fs.writeFileSync(path.join(root,'snapshot.json'),JSON.stringify(snapshot));
 if(profile==='C'){assert.ok(snapshot.items.filter(a=>a.village).length>=150);assert.ok(snapshot.items.filter(a=>a.village).every(a=>a.clear&&a.actualClear));}
 const geometry=await page.evaluate(()=>{const s=BABYLON.EngineStore.LastCreatedScene;return s.meshes.filter(m=>m.name==='classic / ruin'||m.name==='classic / ruin-smart'||m.name==='classic / ruin-architect').map(m=>({name:m.name,verts:m.getTotalVertices(),tri:m.getTotalIndices()/3,texture:m.material?.diffuseTexture?.name||null,ready:m.material?.diffuseTexture?.isReady()||false,uid:m.uniqueId}))});
 if(profile==='C'){assert.equal(snapshot.items.filter(q=>q.key==='ruin-smart').length,1);assert.equal(snapshot.items.filter(q=>q.key==='ruin-architect').length,1);assert.ok(geometry.some(q=>q.name==='classic / ruin-architect'&&q.tri<=1572&&q.texture==='Nature fortress trim'&&q.ready));assert.ok(geometry.some(q=>q.name==='classic / ruin-smart'&&q.tri===1310&&q.texture==='Nature fortress trim'&&q.ready));}
 else assert.equal(snapshot.items.filter(q=>q.key==='ruin-smart').length,0);
 // Audit the original GLB UV stream versus Babylon runtime upload, no second boot.
 const raw=fs.readFileSync(path.join(__dirname,'architect-ruin-foundation-f.glb')),jsonLen=raw.readUInt32LE(12),gltf=JSON.parse(raw.subarray(20,20+jsonLen).toString('utf8')),uvAcc=gltf.accessors[gltf.meshes[0].primitives[0].attributes.TEXCOORD_0],uvView=gltf.bufferViews[uvAcc.bufferView],binStart=20+jsonLen+8;
 const uvRaw=Array.from({length:uvAcc.count*2},(_,i)=>raw.readFloatLE(binStart+(uvView.byteOffset||0)+(uvAcc.byteOffset||0)+i*4));
 const runtimeAudit=await page.evaluate(({uvRaw,contact})=>{
   const mesh=BABYLON.EngineStore.LastCreatedScene.meshes.find(m=>m.name==='classic / ruin-architect');
   const uv=mesh.getVerticesData(BABYLON.VertexBuffer.UVKind),position=mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind),normal=mesh.getVerticesData(BABYLON.VertexBuffer.NormalKind);
   let same=0,flip=0;for(let i=0;i<uv.length;i++){same=Math.max(same,Math.abs(uv[i]-uvRaw[i]));flip=Math.max(flip,Math.abs(uv[i]-(i%2?1-uvRaw[i]:uvRaw[i])));}
   const matrix=contact.matrix; let maxMeshVertexGap=-Infinity,maxSampleDisagreement=0;for(const q of contact.samples){const p=[position[q.index*3],position[q.index*3+1],position[q.index*3+2]],y=matrix[5]*p[1]+matrix[13];maxMeshVertexGap=Math.max(maxMeshVertexGap,y-q.terrainY);maxSampleDisagreement=Math.max(maxSampleDisagreement,Math.abs(y-q.afterY));}
   return {...contact.nativeUpload,uvCount:uv.length,rawCount:uvRaw.length,maxRawDelta:same,maxVFlipDelta:flip,invertY:mesh.material.diffuseTexture.invertY??mesh.material.diffuseTexture._invertY??null,meshVertices:position.length/3,allNormalsFinite:Array.from(normal).every(Number.isFinite),maxMeshVertexGap,maxSampleDisagreement};
 },{uvRaw,contact:foundationContact});
 assert.equal(runtimeAudit.uvCount,runtimeAudit.rawCount);assert.ok(runtimeAudit.maxRawDelta<1e-6,JSON.stringify(runtimeAudit));assert.ok(runtimeAudit.maxSampleDisagreement<1e-3&&runtimeAudit.allNormalsFinite,JSON.stringify(runtimeAudit));console.log('ACTUAL RUIN',JSON.stringify(runtimeAudit));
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
  {label:'village-mirror-overhead',mode:'moba',x:1800,y:2175,t:150,zoom:.78}
 ];
 const frames=[];
 for(const view of views){
  const position=await page.evaluate(o=>{
   time=o.t;accumulator=0;freezeUntil=Number.MAX_SAFE_INTEGER;
   if(o.mode==='moba'){setThirdPerson(false);cameraFree=true;cameraFocus={x:o.x,y:o.y};cam.x=o.x;cam.y=o.y;}
   else{
    const p=nearestFree({x:o.x,y:o.y},heroRadius(player));player.x=p.x;player.y=p.y;player.angle=o.yaw;cam.x=p.x;cam.y=p.y;setThirdPerson(true);thirdYaw=thirdYawGoal=o.yaw;thirdPitch=-16;thirdPose=null;cameraFree=false;
   }cameraZoom=cameraGoal=o.zoom;rememberPose(cam);return {x:player.x,y:player.y};
  },view);
  const f=await page.evaluate(async()=>{const s=BABYLON.EngineStore.LastCreatedScene,e=s.getEngine(),counts=[],times=[];let stamp=0;
   await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('no frames')),45000);let b=s.onBeforeRenderObservable.add(()=>stamp=performance.now());let h=s.onAfterRenderObservable.add(()=>{counts.push([e._drawCalls.current,s.getActiveIndices()/3,s.textures.length]);times.push(performance.now()-stamp);if(counts.length>=12){clearTimeout(timeout);s.onBeforeRenderObservable.remove(b);s.onAfterRenderObservable.remove(h);resolve()}})});
   return {time,camera:modernRenderer.info().cameraMode,eye:s.activeCamera.position.asArray(),target:s.activeCamera.target.asArray(),counts:counts.at(-1),countsTail:counts.slice(-3),cpuMedianMs:times.slice(-7).sort((a,b)=>a-b)[3],gpuTimer:!!e.getCaps().timerQuery,rigs:modernRenderer.info().customHeroAssets,lighting:s.lights.slice(0,2).map(l=>({name:l.name,intensity:l.intensity,direction:l.direction?.asArray()}))};
  });
  frames.push({label:view.label,position,...f});console.log(profile,view.label,JSON.stringify(f));
  await page.screenshot({path:path.join(root,view.label+'.png')});
  fs.writeFileSync(path.join(root,'report.json'),JSON.stringify({profile,enabled,geometry,towerGeometry,foundationContact,foundationPaint,runtimeAudit,frames,errors},null,2));
 }
 assert.ok(frames.every(f=>f.rigs===10));assert.deepEqual(errors,[]);console.log('PASS',profile);
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
