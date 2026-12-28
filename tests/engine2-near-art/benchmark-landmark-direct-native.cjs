const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const out=process.env.OUT||path.join(__dirname,'rendered-landmark-direct-native');fs.mkdirSync(out,{recursive:true});
const rockAssets=Object.fromEntries(['crag','peak'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-sculpt.json')))]));
const fringe=Object.fromEntries(['sakura','maple'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-tiered-fringe.json')))]));
const assets=Object.fromEntries(['sakura','maple'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+(k==='sakura'?'-sculpt-uv.json':'-sculpt.json'))))]));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 const page=await browser.newPage({viewport:{width:1024,height:576},deviceScaleFactor:1,ignoreHTTPSErrors:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
 await page.addInitScript(()=>{let seed=0x1c2026;Math.random=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','High');localStorage.setItem('classic.fps','60');localStorage.setItem('classic.dayNight','dynamic')});
 await page.route('**/classic-world.mjs*',r=>r.fulfill({body:require('./patch-world-landmark-direct-native.cjs'),contentType:'text/javascript'}));
 const start=Date.now();await page.goto('https://last-city-classic.pages.dev/?native=1&gpu=0',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});
 await page.locator('#lobby [data-action="play"]:visible').first().click();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3&&typeof window.engine2CanopyToggle==='function'&&typeof window.engine2RockToggle==='function'&&typeof window.engine2LandmarkCandidates==='function',null,{timeout:180000});
 console.log('boot',Date.now()-start);
 await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;cameraFree=false;cameraZoom=cameraGoal=.78;time=150;setThirdPerson(true)});
 await page.waitForFunction(()=>thirdPerson&&thirdPose&&modernRenderer.info().cameraMode===0,null,{timeout:30000});
 const report={bootMs:Date.now()-start,shots:[],toggles:[],errors};
 async function pose(x,y,yaw,pitch,t){await page.evaluate(({x,y,yaw,pitch,t})=>{player.x=x;player.y=y;cam.x=x;cam.y=y;thirdYaw=thirdYawGoal=yaw;thirdPitch=pitch;thirdPose=null;time=t;rememberPose(cam)},{x,y,yaw,pitch,t});await page.waitForTimeout(900)}
 async function toggle(enable,which=assets){const records=await page.evaluate(({enable,assets})=>window.engine2CanopyToggle(enable,assets),{enable,assets:which});console.log('toggle',enable,JSON.stringify(records));report.toggles.push({enable,records});}
 async function capture(label){
  await page.waitForTimeout(750);
  const z=await page.evaluate(async()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,e=s.getEngine(),rows=[];let prev=null;const a=s.onAfterRenderObservable.add(()=>{const now=performance.now();rows.push({draws:e._drawCalls.current,triangles:s.getActiveIndices()/3,interval:prev===null?null:now-prev});prev=now});while(rows.length<6)await new Promise(r=>setTimeout(r,80));s.onAfterRenderObservable.remove(a);const avg=k=>rows.filter(v=>v[k]!=null).reduce((a,b)=>a+b[k],0)/rows.filter(v=>v[k]!=null).length;return {time,mode:modernRenderer.info().cameraMode,camera:s.activeCamera.position.asArray(),cameraTarget:s.activeCamera.target.asArray(),arm:thirdPose?Math.hypot(thirdPose.eye.x-player.x,thirdPose.eye.y-player.y):null,draws:avg('draws'),triangles:avg('triangles'),interval:avg('interval'),textures:s.textures.length,rigs:modernRenderer.info().customHeroAssets,level:modernRenderer.info().foliageLevels,trees:s.meshes.filter(m=>/^classic \/ (sakura|sakura-landmark|maple|crag|peak|limestone|basalt)$/.test(m.name)).map(m=>({name:m.name,v:m.getTotalVertices(),i:m.getTotalIndices(),thin:m.thinInstanceCount}))}});
  await page.screenshot({path:path.join(out,label+'.png')});console.log(label,JSON.stringify(z));report.shots.push({label,...z});
 }
 const url=n=>'data:image/'+(n.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(path.join(__dirname,n)).toString('base64');
 const rock=await page.evaluate(assets=>window.engine2RockToggle(true,assets),rockAssets);report.toggles.push({rock});await page.evaluate(require('./rock-material.cjs'),url('slate-albedo.jpg'));
 await toggle(true,fringe);await page.evaluate(require('./fringe-material.cjs'),url('foliage-alpha-atlas.png'));
 const horizon=await page.evaluate(require(fs.existsSync(path.join(__dirname,'../painted-horizon.cjs'))?'../painted-horizon.cjs':'../engine2-painted-horizon.cjs'),{url:url(fs.existsSync(path.join(__dirname,'../materials/sakura-horizon-painted.jpg'))?'../materials/sakura-horizon-painted.jpg':'../engine2-materials/sakura-horizon-painted.jpg'),raise:.018});assert.equal(horizon.seamMax,0);
 // Select a visible original tree from the known, actual forest camera.
 await pose(1138.74756,2328.19012,-.22208190,-20,150);
 const scan=await page.evaluate(()=>{
  const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera,e=s.getEngine(),v=c.viewport.toGlobal(e.getRenderWidth(),e.getRenderHeight()),mesh=s.getMeshByName('classic / sakura');
  const rows=engine2LandmarkCandidates().map(site=>{
   const pt=B.Vector3.Project(new B.Vector3(site.x,site.ground+site.h*.55,site.y),B.Matrix.Identity(),s.getTransformMatrix(),v);
   const dist=Math.hypot(site.x-c.position.x,site.y-c.position.z),forward=B.Vector3.Dot(new B.Vector3(site.x-c.position.x,0,site.y-c.position.z),new B.Vector3(c.target.x-c.position.x,0,c.target.z-c.position.z));
   const matrix=mesh._thinInstanceDataStorage?.matrixData;let active=false;
   for(let i=0;i<mesh.thinInstanceCount;i++){if(Math.hypot(matrix[i*16+12]-site.x,matrix[i*16+14]-site.y)<3)active=true}
   return {site,pt:pt.asArray(),dist,forward,active};
  }).filter(q=>q.active&&q.forward>0&&q.pt[0]>75&&q.pt[0]<460&&q.pt[1]>130&&q.pt[1]<485&&q.site.dp>q.site.r+4).sort((a,b)=>a.dist-b.dist);
  return {rows:rows.slice(0,8)};
 });console.log('VISIBLE NATIVE TREE',JSON.stringify(scan));report.scan=scan;assert.ok(scan.rows.length,'no visible tree in fixed forest shot');const q={...(scan.rows.find(z=>z.pt[0]>225&&z.site.nearRock>2&&z.site.nearTree>0)||scan.rows[0]),x:1138.74756,y:2328.19012,yaw:-.22208190,pitch:-20};
 await capture('landmark-before-day');
 const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'landmark-tree-airy.json')));const result=await page.evaluate(({raw,site,url})=>window.engine2LandmarkToggle(true,raw,site,url),{raw,site:q.site,url:url('landmark-atlas.png')});report.landmark=result;console.log('LANDMARK',JSON.stringify(result));assert.equal(result.total,result.originalTotal);assert.equal(result.landmarks,1);assert.ok(result.nativeShadow&&result.ghostShared&&result.alphaTest&&!result.alphaBlend);
 await capture('landmark-after-day');report.coverage=await page.evaluate(()=>engine2LandmarkInspect(false));console.log('COVERAGE',JSON.stringify(report.coverage));
 // Additional closer actual-engine camera inspection; no generated or debug frames.
 await page.evaluate(site=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera;window.e2CloseObs=s.onBeforeRenderObservable.add(()=>{c.position.set(site.x-52,site.ground+40,site.y+55);c.setTarget(new B.Vector3(site.x,site.ground+site.h*.52,site.y));c.getViewMatrix(true)});},q.site);
 await capture('landmark-native-close-art');
 await page.evaluate(()=>BABYLON.EngineStore.LastCreatedScene.onBeforeRenderObservable.remove(window.e2CloseObs));
 await pose(q.x,q.y,q.yaw,q.pitch,300);await capture('landmark-after-sunset');
 // Actual MOBA view with same world item. Only one landmark in native batch.
 await page.evaluate(({x,y})=>{setThirdPerson(false);cameraFree=true;cameraFocus={x,y};cam.x=x;cam.y=y;cameraZoom=cameraGoal=.78;rememberPose(cam)},q.site);
 await page.waitForFunction(()=>!thirdPerson&&modernRenderer.info().cameraMode!==0,null,{timeout:30000});await capture('landmark-moba-after');
 const restored=await page.evaluate(()=>window.engine2LandmarkToggle(false));report.restored=restored;assert.equal(restored.total,restored.originalTotal);console.log('RESTORED',JSON.stringify(restored));await capture('landmark-moba-restored');
 assert.deepEqual(errors,[]);assert.ok(report.shots.every(q=>q.rigs===10));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS actual 181.0 renderer and LOD A/B');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
