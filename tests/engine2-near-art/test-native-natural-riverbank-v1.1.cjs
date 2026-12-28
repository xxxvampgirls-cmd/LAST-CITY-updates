const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const out=path.join(__dirname,'rendered-natural-riverbank-v1.1');fs.mkdirSync(out,{recursive:true});
const files=new Set(['nature-pack.mjs','nature-ground-loader.mjs','nature-ground-kernel.mjs','nature-ground-worker.mjs','classic-nature-hybrid-pack.bin.gz','rounded-foliage-atlas.webp','green-foliage-atlas.webp','nature-horizon.mjs','sakura-horizon-painted.jpg','nature-contact.mjs','nature-meadow.mjs','nature-meadow-decor-v2.mjs','nature-edge-band.mjs','nature-landscape-composition.mjs','world-composition-system.mjs','river-surface-art.mjs','shore-motif-variation.mjs','smart-river-shader-v1.1.mjs','precinct-composition.mjs','riverbank-natural-v1.1.mjs','bridge-normal-audit.mjs','classic-scarab-ruins-normal.mjs','nature-local-contrast.mjs','nature-ridge.mjs','nature-night.mjs','nature-fortress-art.mjs','nature-fortress-uv.mjs','sakura-fortress-trim.jpg','sakura-fortress-emission.png','ground-microdetail.png','stone-moss-albedo-atlas.jpg','terrain-albedo-atlas.jpg']);
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('.local-browsers/chrome-headless-shell-linux64/chrome-headless-shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Nature preview fallback'))console.log('FALLBACK',m.text());if(m.type()==='error'&&/shader|effect|compile/i.test(m.text())){errors.push(m.text());console.error('SHADERERROR',m.text().slice(0,1200))}});
 await page.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0');localStorage.setItem('classic.dayNight','dynamic')});
 const origin='https://last-city-classic.pages.dev';
 await page.route(origin+'/**',r=>{const u=new URL(r.request().url()),name=u.pathname.split('/').pop();if(name==='babylon-engine.mjs')return r.fulfill({path:path.join(__dirname,'babylon-engine-nature-landscape.mjs'),contentType:'text/javascript'});if(name==='classic-living-camps.mjs')return r.fulfill({path:path.join(__dirname,'classic-living-camps-precinct-C.mjs'),contentType:'text/javascript'});if(name==='classic-energy-quarry.mjs')return r.fulfill({path:path.join(__dirname,'classic-energy-quarry-nature-palette.mjs'),contentType:'text/javascript'});if(name==='classic-plasma-reactor.mjs')return r.fulfill({path:path.join(__dirname,'classic-plasma-reactor-nature-normal.mjs'),contentType:'text/javascript'});if(name==='classic-third-horizon.mjs')return r.fulfill({path:path.join(__dirname,'classic-third-horizon-nature-night.mjs'),contentType:'text/javascript'});if(name==='nature-ground-loader.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-loader-world.mjs'),contentType:'text/javascript'});if(name==='nature-ground-kernel.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-kernel-world.mjs'),contentType:'text/javascript'});if(name==='classic-world.mjs')return r.fulfill({path:path.join(__dirname,'classic-world-natural-riverbank-v1.1.mjs'),contentType:'text/javascript'});if(name==='classic-terrain.mjs')return r.fulfill({path:path.join(__dirname,'classic-terrain-precinct.mjs'),contentType:'text/javascript'});if(files.has(name))return r.fulfill({path:(name==='sakura-horizon-painted.jpg'||name.startsWith('sakura-fortress-'))?path.join(__dirname,'../materials',name):path.join(__dirname,name),contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'application/octet-stream'});return r.continue()});
 async function boot(profile){const start=Date.now();await page.goto(origin+'/?native=1&gpu=0&nature2='+1+'&natureDetail=1&natureComposition=1&worldArt=B&riverArt=C&shoreArt=1&smartShore=1&smartRiver=B&smartRiverLab=1&worldArtAudit=1&precinctArt=C&bridgeNormals=1&naturalRiverbank='+profile,{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});await page.locator('#lobby [data-action=play]:visible').first().click();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3&&typeof naturePreviewInspect==='function',null,{timeout:180000});await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false});return {wallMs:Date.now()-start,info:await page.evaluate(()=>naturePreviewInspect())};}

 const profiles=process.argv.slice(2);if(!profiles.length)profiles.push('off','A','B');
 for(const profile of profiles){
 const enabled=await boot(profile);assert.equal(enabled.info.active,true);assert.equal(enabled.info.status.worldArt.profile,'B');
 if(profile!=='off')assert.ok(enabled.info.status.naturalRiverbank?.stones>400,JSON.stringify(enabled.info.status));
 const initial=await page.evaluate(()=>({x:player.x,y:player.y,t:time,score:[...score],bases:bases.map(b=>b.hp)}));
 const frames=[];const root=path.join(out,profile);fs.mkdirSync(root,{recursive:true});
 const shot=async(label)=>{
 // Wait for sampling after camera/LOD settle. Exactly final frame counters from observer.
 const row=await page.evaluate(async()=>{
  const s=BABYLON.EngineStore.LastCreatedScene,e=s.getEngine();
  let ms=[],counts=[],prev=0,intervals=[],st;
  const before=s.onBeforeRenderObservable.add(()=>st=performance.now());
  const after=s.onAfterRenderObservable.add(()=>{ms.push(performance.now()-st);if(prev)intervals.push(performance.now()-prev);prev=performance.now();counts.push([e._drawCalls.current,s.getActiveIndices()/3,s.textures.length])});
  try{await new Promise((resolve,reject)=>{let tries=0;function poll(){if(ms.length>=18)return resolve();if(++tries>500)return reject(Error('frames'));setTimeout(poll,35)}poll()});
   const m=a=>{const b=a.slice(-12).sort((a,b)=>a-b);return b[Math.floor(b.length/2)]};
   return {time,mode:modernRenderer.info().cameraMode,counts:counts.at(-1),countsTail:counts.slice(-5),cpuRenderMs:m(ms),intervalMs:m(intervals),gpuTimerSupported:!!e.getCaps().timerQuery,heap:performance.memory?.usedJSHeapSize??null,rigs:modernRenderer.info().customHeroAssets,eye:s.activeCamera.position.asArray(),target:s.activeCamera.target.asArray(),lighting:s.lights.slice(0,2).map(l=>({name:l.name,intensity:l.intensity,direction:l.direction?.asArray()}))};
  }finally{s.onBeforeRenderObservable.remove(before);s.onAfterRenderObservable.remove(after)}
 });
 frames.push({label,...row});await page.screenshot({path:path.join(root,label+'.png')});console.log(profile,label,JSON.stringify(row));
 };
 const snapshot=await page.evaluate(()=>worldArtAuditSnapshot('precinct'));
 fs.writeFileSync(path.join(root,'snapshot.json'),JSON.stringify(snapshot));
 const geometry=await page.evaluate(async()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,{bridgePhysicalNormals}=await import('/arena/bridge-normal-audit.mjs?v=1');
 const digest=a=>{let h=2166136261;for(const x of a||[])h=Math.imul(h^Math.round(x*1e5),16777619);return h>>>0};
 return {meshes:s.meshes.filter(m=>m.name==='vermilion stone crossing'||m.name==='river of lanterns'||/^camp (floor|trim) /.test(m.name)).map(m=>({name:m.name,vertices:m.getTotalVertices(),indices:m.getTotalIndices(),p:digest(m.getVerticesData(B.VertexBuffer.PositionKind)),n:digest(m.getVerticesData(B.VertexBuffer.NormalKind)),i:digest(m.getIndices()),uv:digest(m.getVerticesData(B.VertexBuffer.UVKind)),physical:m.name==='vermilion stone crossing'?bridgePhysicalNormals(m.getVerticesData(B.VertexBuffer.PositionKind),m.getVerticesData(B.VertexBuffer.NormalKind)):null})),shader:smartRiverInspect()};
 });
 assert.ok(geometry.shader.ready&&geometry.shader.mode==='B');assert.ok(geometry.meshes.filter(x=>x.physical).length===3&&geometry.meshes.filter(x=>x.physical).every(x=>x.physical.sideOut===392));
 for(const [x,y,t,z,label] of profile==='off'?[]:[[1500,1500,150,1,'bridge-day'],[1815,1715,150,1,'shore-day'],[1500,1500,390,1,'bridge-night']]){
  await page.evaluate(({x,y,t,z})=>{time=t;if(thirdPerson)setThirdPerson(false);cameraFree=true;cameraFocus={x,y};cam.x=x;cam.y=y;cameraZoom=cameraGoal=z;rememberPose(cam)},{x,y,t,z});await shot(label);
 }
 await page.evaluate(()=>{if(typeof river.blocked==='function'&&river.blocked(1920,1620))throw Error('camera hero spawn blocked');player.x=1920;player.y=1620;cam.x=player.x;cam.y=player.y;time=150;setThirdPerson(true);thirdYaw=thirdYawGoal=2.15;thirdPitch=-16;thirdPose=null;cameraFree=false;cameraZoom=cameraGoal=.78;rememberPose(cam)});
 await shot('shore-third-day');
 await page.evaluate(()=>{time=390;thirdPose=null;rememberPose(cam)});await shot('shore-third-night');
 await page.evaluate(q=>{player.x=q.x;player.y=q.y;cam.x=q.x;cam.y=q.y;time=q.t;if(thirdPerson)setThirdPerson(false);cameraFree=false;thirdPose=null;rememberPose(cam);freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0},initial);
 assert.deepEqual(await page.evaluate(()=>({x:player.x,y:player.y,t:time,score:[...score],bases:bases.map(b=>b.hp)})),initial);
 let full=null;
 if(process.env.NATURAL_RIVER_MATCH===profile){
  while(true){full=await page.evaluate(()=>{const dt=tickDuration;for(let k=0;k<900&&!over;k++){if(alive(player))bot(player,dt);update(dt)}freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return {time,over,settled,score:[...score],bases:bases.map(b=>b.hp),rigs:modernRenderer.info().customHeroAssets,passable:river.bridgeState.bridges.filter(river.bridgeState.isPassable).length}});if(full.over||full.time>1500)break}
  assert.ok(full.over&&full.settled&&full.rigs===10&&full.passable>=1);console.log('FULL',profile,JSON.stringify(full));
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(root,'report.json'),JSON.stringify({profile,enabled,geometry,frames,full,errors},null,2));
 console.log('PASS',profile);
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
