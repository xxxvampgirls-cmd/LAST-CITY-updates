const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const out=process.env.OUT||path.join(__dirname,'rendered-rocks-v2');fs.mkdirSync(out,{recursive:true});
const rockAssets=Object.fromEntries(['crag','peak'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-sculpt.json')))]));
const assets=Object.fromEntries(['sakura','maple'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+(k==='sakura'?'-sculpt-uv.json':'-sculpt.json'))))]));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 const page=await browser.newPage({viewport:{width:1024,height:576},deviceScaleFactor:1,ignoreHTTPSErrors:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
 await page.addInitScript(()=>{let seed=0x1c2026;Math.random=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','High');localStorage.setItem('classic.fps','60');localStorage.setItem('classic.dayNight','dynamic')});
 await page.route('**/classic-world.mjs*',r=>r.fulfill({body:require('./patch-world-rocks.cjs'),contentType:'text/javascript'}));
 const start=Date.now();await page.goto('https://last-city-classic.pages.dev/?native=1&gpu=0',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});
 await page.locator('#lobby [data-action="play"]:visible').first().click();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3&&typeof window.engine2CanopyToggle==='function'&&typeof window.engine2RockToggle==='function',null,{timeout:180000});
 console.log('boot',Date.now()-start);
 await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;cameraFree=false;cameraZoom=cameraGoal=.78;time=150;setThirdPerson(true)});
 await page.waitForFunction(()=>thirdPerson&&thirdPose&&modernRenderer.info().cameraMode===0,null,{timeout:30000});
 const report={bootMs:Date.now()-start,shots:[],toggles:[],errors};
 async function pose(x,y,yaw,pitch,t){await page.evaluate(({x,y,yaw,pitch,t})=>{player.x=x;player.y=y;cam.x=x;cam.y=y;thirdYaw=thirdYawGoal=yaw;thirdPitch=pitch;thirdPose=null;time=t;rememberPose(cam)},{x,y,yaw,pitch,t});await page.waitForTimeout(900)}
 async function toggle(enable){const records=await page.evaluate(({enable,assets})=>window.engine2CanopyToggle(enable,assets),{enable,assets});console.log('toggle',enable,JSON.stringify(records));report.toggles.push({enable,records});}
 async function capture(label){
  await page.waitForTimeout(750);
  const z=await page.evaluate(async()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,e=s.getEngine(),rows=[];let prev=null;const a=s.onAfterRenderObservable.add(()=>{const now=performance.now();rows.push({draws:e._drawCalls.current,triangles:s.getActiveIndices()/3,interval:prev===null?null:now-prev});prev=now});while(rows.length<6)await new Promise(r=>setTimeout(r,80));s.onAfterRenderObservable.remove(a);const avg=k=>rows.filter(v=>v[k]!=null).reduce((a,b)=>a+b[k],0)/rows.filter(v=>v[k]!=null).length;return {time,mode:modernRenderer.info().cameraMode,camera:s.activeCamera.position.asArray(),cameraTarget:s.activeCamera.target.asArray(),arm:thirdPose?Math.hypot(thirdPose.eye.x-player.x,thirdPose.eye.y-player.y):null,draws:avg('draws'),triangles:avg('triangles'),interval:avg('interval'),textures:s.textures.length,rigs:modernRenderer.info().customHeroAssets,level:modernRenderer.info().foliageLevels,trees:s.meshes.filter(m=>/^classic \/ (sakura|maple|crag|peak|limestone|basalt)$/.test(m.name)).map(m=>({name:m.name,v:m.getTotalVertices(),i:m.getTotalIndices(),thin:m.thinInstanceCount}))}});
  await page.screenshot({path:path.join(out,label+'.png')});console.log(label,JSON.stringify(z));report.shots.push({label,...z});
 }
 await pose(1138.74756,2328.19012,-.22208190,-20,150);
 const url=n=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,n)).toString('base64');
 const rock=async enable=>{const rows=await page.evaluate(({enable,assets})=>window.engine2RockToggle(enable,assets),{enable,assets:rockAssets});console.log('ROCK',enable,JSON.stringify(rows));report.toggles.push({enable,rock:rows});}
 await toggle(true);await page.evaluate(require('./petal-material.cjs'),url('sakura-petal-atlas.jpg'));
 // Same artwork, camera, time and scene actors for all rock A/B comparisons.
 const horizon=await page.evaluate(require(fs.existsSync(path.join(__dirname,'../painted-horizon.cjs'))?'../painted-horizon.cjs':'../engine2-painted-horizon.cjs'),{url:url(fs.existsSync(path.join(__dirname,'../materials/sakura-horizon-painted.jpg'))?'../materials/sakura-horizon-painted.jpg':'../engine2-materials/sakura-horizon-painted.jpg'),raise:.018});assert.equal(horizon.seamMax,0);
 await capture('forest-day-rock-original');await rock(true);console.log('SLATE',JSON.stringify(await page.evaluate(require('./rock-material.cjs'),url('slate-albedo.jpg'))));await capture('forest-day-rock-painted');
 const dof=await page.evaluate(require(fs.existsSync(path.join(__dirname,'../reuse-depth-dof-v3.cjs'))?'../reuse-depth-dof-v3.cjs':'../engine2-reuse-depth-dof-v3.cjs'));console.log('FOCUS',JSON.stringify(dof));await page.waitForFunction(()=>window.engine2ReuseDepth.info().last?.valid,null,{timeout:30000});await capture('forest-day-composed-focus');await page.evaluate(()=>window.engine2ReuseDepth.restore());
 await pose(1416.36844,2450.16489,-.22208190,-20,300);
 await capture('forest-sunset-rock-painted');await page.evaluate(()=>engine2RockMaterial.restore());await rock(false);await capture('forest-sunset-rock-original');
 await rock(true);await page.evaluate(require('./rock-material.cjs'),url('slate-albedo.jpg'));
 await page.evaluate(()=>{setThirdPerson(false);cameraFree=true;cameraFocus={x:1416.36844,y:2450.16489};cam.x=1416.36844;cam.y=2450.16489;cameraZoom=cameraGoal=.68;rememberPose(cam)});
 await page.waitForFunction(()=>!thirdPerson&&modernRenderer.info().cameraMode!==0,null,{timeout:30000});await capture('moba-rock-after');await page.evaluate(()=>window.engine2RockMaterial.restore());await rock(false);await capture('moba-rock-restored');
 assert.deepEqual(errors,[]);assert.ok(report.shots.every(q=>q.rigs===10));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS actual 181.0 renderer and LOD A/B');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
