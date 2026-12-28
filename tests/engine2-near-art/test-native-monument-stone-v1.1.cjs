const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const out=path.join(__dirname,'rendered-monument-stone-v1.1');fs.mkdirSync(out,{recursive:true});
const files=new Set(['nature-pack.mjs','nature-ground-loader.mjs','nature-ground-kernel.mjs','nature-ground-worker.mjs','classic-nature-hybrid-pack.bin.gz','rounded-foliage-atlas.webp','green-foliage-atlas.webp','nature-horizon.mjs','sakura-horizon-painted.jpg','nature-contact.mjs','nature-meadow.mjs','nature-meadow-decor-v2.mjs','nature-edge-band.mjs','nature-landscape-composition.mjs','world-composition-system.mjs','river-surface-art.mjs','shore-motif-variation.mjs','smart-river-shader-v1.1.mjs','precinct-composition.mjs','meadow-bed.mjs','architecture-normal-audit.mjs','monument-stone-v1.1.mjs','bridge-normal-audit.mjs','classic-scarab-ruins-normal.mjs','nature-local-contrast.mjs','nature-ridge.mjs','nature-night.mjs','nature-fortress-art.mjs','nature-fortress-uv.mjs','sakura-fortress-trim.jpg','sakura-fortress-emission.png','ground-microdetail.png','stone-moss-albedo-atlas.jpg','terrain-albedo-atlas.jpg']);
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('.local-browsers/chrome-headless-shell-linux64/chrome-headless-shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--enable-precise-memory-info'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Nature preview fallback'))console.log('FALLBACK',m.text());if(m.type()==='error'&&/shader|effect|compile/i.test(m.text())){errors.push(m.text());console.error('SHADERERROR',m.text().slice(0,1200))}});
 await page.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0');localStorage.setItem('classic.dayNight','dynamic')});
 const origin='https://last-city-classic.pages.dev';
 await page.route(origin+'/**',r=>{const u=new URL(r.request().url()),name=u.pathname.split('/').pop();if(name==='babylon-engine.mjs')return r.fulfill({path:path.join(__dirname,'babylon-engine-nature-landscape.mjs'),contentType:'text/javascript'});if(name==='classic-living-camps.mjs')return r.fulfill({path:path.join(__dirname,'classic-living-camps-precinct-C.mjs'),contentType:'text/javascript'});if(name==='classic-energy-quarry.mjs')return r.fulfill({path:path.join(__dirname,'classic-energy-quarry-nature-palette.mjs'),contentType:'text/javascript'});if(name==='classic-plasma-reactor.mjs')return r.fulfill({path:path.join(__dirname,'classic-plasma-reactor-nature-normal.mjs'),contentType:'text/javascript'});if(name==='classic-third-horizon.mjs')return r.fulfill({path:path.join(__dirname,'classic-third-horizon-nature-night.mjs'),contentType:'text/javascript'});if(name==='nature-ground-loader.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-loader-meadow.mjs'),contentType:'text/javascript'});if(name==='nature-ground-kernel.mjs')return r.fulfill({path:path.join(__dirname,'nature-ground-kernel-meadow.mjs'),contentType:'text/javascript'});if(name==='classic-world.mjs')return r.fulfill({path:path.join(__dirname,'classic-world-meadow-bed-C.mjs'),contentType:'text/javascript'});if(name==='classic-terrain.mjs')return r.fulfill({path:path.join(__dirname,'classic-terrain-meadow-bed.mjs'),contentType:'text/javascript'});if(files.has(name))return r.fulfill({path:(name==='sakura-horizon-painted.jpg'||name.startsWith('sakura-fortress-'))?path.join(__dirname,'../materials',name):path.join(__dirname,name),contentType:name.endsWith('.mjs')?'text/javascript':name.endsWith('.jpg')?'image/jpeg':name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'application/octet-stream'});return r.continue()});
 async function boot(profile){const start=Date.now();await page.goto(origin+'/?native=1&gpu=0&nature2='+1+'&natureDetail=1&natureComposition=1&worldArt=B&riverArt=C&shoreArt=1&smartShore=1&smartRiver=off&worldArtAudit=1&precinctArt=C&meadowBed=off',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});await page.locator('#lobby [data-action=play]:visible').first().click();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3&&typeof naturePreviewInspect==='function',null,{timeout:180000});await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false});return {wallMs:Date.now()-start,info:await page.evaluate(()=>naturePreviewInspect())};}

 const profiles=process.argv.slice(2);if(!profiles.length)profiles.push('off','A','B');
 for(const profile of profiles){
 const enabled=await boot(profile);assert.equal(enabled.info.active,true);assert.equal(enabled.info.status.worldArt.profile,'B');
 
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
 if(false){
 const audit=await page.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.meshes.filter(m=>/^camp trim scarab /.test(m.name)&&m.getTotalVertices()===1272).map(m=>{
  const p=m.getVerticesData(BABYLON.VertexBuffer.PositionKind),n=m.getVerticesData(BABYLON.VertexBuffer.NormalKind);let count=0;
  for(let b=0;b<31;b++){const base=84+b*36,c=[0,0];for(let j=0;j<4;j++){c[0]+=p[(base+j)*3]/4;c[1]+=p[(base+j)*3+2]/4}
   for(let j=4;j<36;j+=4){let dx=0,dz=0;const i=base+j;for(let k=0;k<4;k++){dx+=(p[(i+k)*3]-c[0])/4;dz+=(p[(i+k)*3+2]-c[1])/4}
    if(dx*n[i*3]+dz*n[i*3+2]>0&&(j%8!==0||n[i*3+1]>0))count++}}
  return {name:m.name,count,total:248,vertices:m.getTotalVertices(),indices:m.getTotalIndices()}
 }));
 console.log('C outward native',JSON.stringify(audit));assert.equal(audit.length,2);assert.ok(audit.every(x=>x.count===x.total));
 fs.writeFileSync(path.join(root,'normal-audit.json'),JSON.stringify(audit));
 }
 if(false){
 const normalAudit=await page.evaluate(async()=>{
  const {auditNormals}=await import('/arena/architecture-normal-audit.mjs?v=1'),s=BABYLON.EngineStore.LastCreatedScene;
  const vd=BABYLON.VertexData.CreateBox({size:1}),refs=[1,-1].map(sign=>({sign,...auditNormals(vd,sign)})),sign=refs.sort((a,b)=>a.opposed-b.opposed)[0].sign;
  const groups=new Map(),start=performance.now();
  for(const m of s.meshes){
   if(!m.geometry||!m.getTotalVertices())continue;
   const key=m.geometry.id,existing=groups.get(key);
   if(existing){existing.names.push(m.name);continue}
   const positions=m.getVerticesData(BABYLON.VertexBuffer.PositionKind),normals=m.getVerticesData(BABYLON.VertexBuffer.NormalKind),indices=m.getIndices();
   const a=auditNormals({positions,normals,indices},sign);
   groups.set(key,{names:[m.name],material:m.material?.name??null,backFaceCulling:m.material?.backFaceCulling??null,vertices:m.getTotalVertices(),...a});
  }
  return {sign,reference:refs,ms:performance.now()-start,geometries:[...groups.values()]};
 });
 fs.writeFileSync(path.join(root,'architecture-normal-audit.json'),JSON.stringify(normalAudit,null,2));
 console.log('NORMALAUDIT',normalAudit.geometries.length,normalAudit.ms);
 }
 const geometry=await page.evaluate(()=>{const s=BABYLON.EngineStore.LastCreatedScene;return s.meshes.filter(m=>/^camp (floor|trim) /.test(m.name)).map(m=>{const digest=a=>{let h=2166136261;for(const x of a||[])h=Math.imul(h^Math.round(x*1e5),16777619);return h>>>0};return {name:m.name,vertices:m.getTotalVertices(),indices:m.getTotalIndices(),p:digest(m.getVerticesData(BABYLON.VertexBuffer.PositionKind)),n:digest(m.getVerticesData(BABYLON.VertexBuffer.NormalKind)),c:digest(m.getVerticesData(BABYLON.VertexBuffer.ColorKind)),i:digest(m.getIndices())}})});
 for(const [x,y,t] of []){
  await page.evaluate(({x,y,t})=>{time=t;if(thirdPerson)setThirdPerson(false);cameraFree=true;cameraFocus={x,y};cam.x=x;cam.y=y;cameraZoom=cameraGoal=.78;rememberPose(cam)},{x,y,t});
  await shot('precinct-'+x+'-'+y+'-'+t);
 }
 // Near perspective at same path-safe player position already seen in baseline overhead.
 await page.evaluate(()=>{player.x=1390;player.y=1100;cam.x=player.x;cam.y=player.y;time=150;setThirdPerson(true);thirdYaw=thirdYawGoal=.6;thirdPitch=-16;thirdPose=null;cameraFree=false;cameraZoom=cameraGoal=.78;rememberPose(cam)});
 
 if(profile==='C'){
 const orig=await page.evaluate(async()=>{
  const {stoneSurface}=await import('/arena/monument-stone-v1.1.mjs?v=1'),s=BABYLON.EngineStore.LastCreatedScene,B=BABYLON;
  const atlas=s.textures.find(t=>t.name==='Nature preview / rock');
  const meshes=s.meshes.filter(m=>/^camp trim scarab /.test(m.name)&&m.getTotalVertices()===1272);
  if(!atlas||meshes.length!==2)throw Error('monument sources missing');
  const records=meshes.map(m=>({m,material:m.material,g:{positions:Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)),normals:Array.from(m.getVerticesData(B.VertexBuffer.NormalKind)),colors:Array.from(m.getVerticesData(B.VertexBuffer.ColorKind)),indices:Array.from(m.getIndices())}}));
  const mat=meshes[0].material.clone('monument laboratory shared rock atlas');mat.diffuseTexture=atlas;mat.diffuseColor.set(.98*Math.pow(255/128,2.2),.98*Math.pow(255/128,2.2),.98*Math.pow(255/128,2.2));
  window.monumentStoneSwitch=profile=>{for(const r of records){const g=profile==='off'?r.g:stoneSurface(r.g,profile);r.m.material=profile==='off'?r.material:mat;r.m.setVerticesData(B.VertexBuffer.ColorKind,g.colors);if(profile!=='off')r.m.setVerticesData(B.VertexBuffer.UVKind,g.uvs);else r.m.removeVerticesData(B.VertexBuffer.UVKind)}return {meshes:records.length,texture:atlas.name,textureCount:s.textures.length,faces:profile==='off'?0:279*records.length}};
  return {meshes:records.length,texture:atlas.name};
 });
 console.log('MONUMENT',orig);
 for(const t of [150,390]){
  await page.evaluate(t=>{time=t;if(thirdPerson)setThirdPerson(false);cameraFree=true;cameraFocus={x:2375,y:1125};cam.x=2375;cam.y=1125;cameraZoom=cameraGoal=1;rememberPose(cam)},t);
  for(const variant of ['off','B']){console.log('STONE',variant,await page.evaluate(v=>monumentStoneSwitch(v),variant));await shot('stone-'+t+'-'+variant)}
 }
 await page.evaluate(()=>{player.x=2310;player.y=1165;cam.x=player.x;cam.y=player.y;time=150;setThirdPerson(true);thirdYaw=thirdYawGoal=2.15;thirdPitch=-16;thirdPose=null;cameraFree=false;cameraZoom=cameraGoal=.78;rememberPose(cam)});
 for(const variant of ['off','B']){await page.evaluate(v=>monumentStoneSwitch(v),variant);await shot('stone-third-'+variant)}
 await page.evaluate(()=>monumentStoneSwitch('off'));
 const bridges=await page.evaluate(async()=>{
  const {bridgePhysicalNormals,correctBridgeSideNormals}=await import('/arena/bridge-normal-audit.mjs?v=1'),B=BABYLON,s=B.EngineStore.LastCreatedScene;
  const records=s.meshes.filter(m=>m.name==='vermilion stone crossing').map(m=>({m,p:Array.from(m.getVerticesData(B.VertexBuffer.PositionKind)),n:Array.from(m.getVerticesData(B.VertexBuffer.NormalKind)),indices:Array.from(m.getIndices())}));
  window.bridgeNormalSwitch=on=>records.map(r=>{const f=on?correctBridgeSideNormals(r.p,r.n):r.n;r.m.setVerticesData(B.VertexBuffer.NormalKind,f);return {physical:bridgePhysicalNormals(r.p,f),vertices:r.p.length/3,indices:r.indices.length,positionExact:r.p.every((v,i)=>v===r.m.getVerticesData(B.VertexBuffer.PositionKind)[i]),indicesExact:r.indices.every((v,i)=>v===r.m.getIndices()[i])}});
  return {before:bridgeNormalSwitch(false),after:bridgeNormalSwitch(true),bounds:records.map(r=>{const p=r.p,x=p.filter((_,i)=>i%3===0),z=p.filter((_,i)=>i%3===2);return [(Math.min(...x)+Math.max(...x))/2,(Math.min(...z)+Math.max(...z))/2]})};
 });
 console.log('BRIDGE physical',JSON.stringify(bridges));assert.equal(bridges.before.length,3);assert.ok(bridges.before.every(r=>r.physical.sideIn===392));assert.ok(bridges.after.every(r=>r.physical.sideOut===392&&r.positionExact&&r.indicesExact));
 fs.writeFileSync(path.join(root,'bridge-physical-audit.json'),JSON.stringify(bridges,null,2));
 const [bx,by]=bridges.bounds[1];await page.evaluate(({x,y})=>{time=150;if(thirdPerson)setThirdPerson(false);cameraFree=true;cameraFocus={x,y};cam.x=x;cam.y=y;cameraZoom=cameraGoal=1;rememberPose(cam)},{x:bx,y:by});
 for(const on of [false,true]){await page.evaluate(on=>bridgeNormalSwitch(on),on);await shot('bridge-'+(on?'after':'before'))}

 }
 await page.evaluate(q=>{player.x=q.x;player.y=q.y;cam.x=q.x;cam.y=q.y;time=q.t;if(thirdPerson)setThirdPerson(false);cameraFree=false;thirdPose=null;rememberPose(cam);freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0},initial);
 assert.deepEqual(await page.evaluate(()=>({x:player.x,y:player.y,t:time,score:[...score],bases:bases.map(b=>b.hp)})),initial);
 let full=null;
 if(process.env.MEADOW_MATCH===profile){
  while(true){full=await page.evaluate(()=>{const dt=tickDuration;for(let k=0;k<900&&!over;k++){if(alive(player))bot(player,dt);update(dt)}freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return {time,over,settled,score:[...score],bases:bases.map(b=>b.hp),rigs:modernRenderer.info().customHeroAssets,passable:river.bridgeState.bridges.filter(river.bridgeState.isPassable).length}});if(full.over||full.time>1500)break}
  assert.ok(full.over&&full.settled&&full.rigs===10&&full.passable>=1);console.log('FULL',profile,JSON.stringify(full));
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(root,'report.json'),JSON.stringify({profile,enabled,geometry,frames,full,errors},null,2));
 console.log('PASS',profile);
 }
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
