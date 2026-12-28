const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const out=process.env.OUT||path.join(__dirname,'rendered-landmark-direct');fs.mkdirSync(out,{recursive:true});
const rockAssets=Object.fromEntries(['crag','peak'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-sculpt.json')))]));
const fringe=Object.fromEntries(['sakura','maple'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-tiered-fringe.json')))]));
const assets=Object.fromEntries(['sakura','maple'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+(k==='sakura'?'-sculpt-uv.json':'-sculpt.json'))))]));
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 const page=await browser.newPage({viewport:{width:1024,height:576},deviceScaleFactor:1,ignoreHTTPSErrors:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
 await page.addInitScript(()=>{let seed=0x1c2026;Math.random=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','High');localStorage.setItem('classic.fps','60');localStorage.setItem('classic.dayNight','dynamic')});
 await page.route('**/classic-world.mjs*',r=>r.fulfill({body:require('./patch-world-landmark.cjs'),contentType:'text/javascript'}));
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
 const scan=await page.evaluate(()=>{
  const candidates=engine2LandmarkCandidates(),visual=engine2LandmarkScenery(),ox=player.x,oy=player.y,poses=[],w=modernWorld;
  for(const site of candidates.slice(0,25))for(let i=0;i<24;i++)for(const d of [70,90,115,140]){
   const yaw=Math.PI*2*i/24,dx=Math.cos(yaw),dy=Math.sin(yaw),x=site.x-d*dx,y=site.y-d*dy;
   if(!thirdCameraClear(x,y))continue;player.x=x;player.y=y;
   const pose=ClassicThirdCamera.pose(player,yaw,-14,(a,b)=>modernRenderer.height(a,b),thirdCameraClear,S,172,null,1/60);
   const arm=Math.hypot(pose.eye.x-x,pose.eye.y-y);if(arm<135||Math.abs(pose.avoidance)>.18)continue;const projected=ClassicThirdCamera.project(pose,site.x,site.y,site.ground+site.h*.55,1024,576);if(projected.depth<50||Math.abs(projected.x-512)>260||projected.y<70||projected.y>475)continue;
   const ex=pose.eye.x,ey=pose.eye.y,dist=Math.hypot(site.x-ex,site.y-ey);let obstacles=0;
   for(const z of w.rocks){const vx=site.x-ex,vy=site.y-ey,q=((z.x-ex)*vx+(z.y-ey)*vy)/(vx*vx+vy*vy||1);if(q<.05||q>.90)continue;const l=Math.hypot(z.x-ex-q*vx,z.y-ey-q*vy);if(l<z.r*.65)obstacles++}
   let visualBlock=0;
   const vx=site.x-ex,vy=site.y-ey,ty=site.ground+site.h*.58;
   for(const z of visual){if(Math.hypot(z.x-site.x,z.y-site.y)<.001&&z.key==='sakura')continue;const f=((z.x-ex)*vx+(z.y-ey)*vy)/(vx*vx+vy*vy||1);if(f<.03||f>.98)continue;
    const lateral=Math.hypot(z.x-ex-f*vx,z.y-ey-f*vy),height=pose.eye.z+(ty-pose.eye.z)*f;
    if(lateral<z.r*.92&&height>z.ground-4&&height<z.ground+z.h*.96)visualBlock+=1+(1-lateral/(z.r||1))*.7;
   }
   const score=site.score*.7+obstacles*90+visualBlock*240+dist*.15-site.h*.75;
   poses.push({site,x,y,yaw,pitch:-14,arm,dist,obstacles,visualBlock,score,projection:projected,avoidance:pose.avoidance})
  }
  player.x=ox;player.y=oy;poses.sort((a,b)=>a.score-b.score);return {candidates,poses:poses.slice(0,12)};
 });console.log('STRATEGIC SITES',JSON.stringify(scan));report.scan=scan;assert.ok(scan.poses.length,'no existing tree with safe camera');const q=scan.poses[0];
 await pose(q.x,q.y,q.yaw,q.pitch,150);await capture('landmark-before-day');
 const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'landmark-tree.json')));const result=await page.evaluate(({raw,site,url})=>window.engine2LandmarkToggle(true,raw,site,url),{raw,site:q.site,url:url('landmark-atlas.png')});report.landmark=result;console.log('LANDMARK',JSON.stringify(result));assert.equal(result.total,result.originalTotal);assert.equal(result.landmarks,1);assert.ok(result.nativeShadow&&result.ghostShared&&result.alphaTest&&!result.alphaBlend);
 await capture('landmark-after-day');const coverage=await page.evaluate(()=>engine2LandmarkInspect(true));console.log('COVERAGE',JSON.stringify(coverage));report.coverage=coverage;await page.waitForTimeout(900);await page.screenshot({path:path.join(out,'landmark-debug-coverage.png')});await page.evaluate(()=>engine2LandmarkInspect(false));
 // Inspect this actual native object from a dedicated close art camera in the
 // same scene. The player camera shots remain separately labelled.
 await page.evaluate(site=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,c=s.activeCamera;window.e2CloseObs=s.onBeforeRenderObservable.add(()=>{c.position.set(site.x-52,site.ground+40,site.y+55);c.setTarget(new B.Vector3(site.x,site.ground+site.h*.52,site.y));c.getViewMatrix(true)});},q.site);
 const direct=await page.evaluate(require('./direct-landmark-probe.cjs'));console.log('DIRECT',JSON.stringify(direct));report.direct=direct;
 await capture('landmark-real-close-art');await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,m=e2Direct.mesh;window.e2Direct.oldMat=m.material;const q=new B.StandardMaterial('E2 direct debug',s);q.disableLighting=true;q.diffuseColor=B.Color3.Black();q.emissiveColor=new B.Color3(1,0,1);q.backFaceCulling=false; m.material=q;m.useVertexColors=false;});
 await page.waitForTimeout(800);await page.screenshot({path:path.join(out,'landmark-close-debug.png')});await page.evaluate(()=>{const m=e2Direct.mesh,q=m.material;m.material=e2Direct.oldMat;m.useVertexColors=true;q.dispose();e2Direct.restore()});
 await page.evaluate(()=>{engine2LandmarkInspect(false);BABYLON.EngineStore.LastCreatedScene.onBeforeRenderObservable.remove(window.e2CloseObs)});

 await pose(q.x,q.y,q.yaw,q.pitch,300);await capture('landmark-after-sunset');
 // Actual MOBA view with same world item. Only one landmark in native batch.
 await page.evaluate(({x,y})=>{setThirdPerson(false);cameraFree=true;cameraFocus={x,y};cam.x=x;cam.y=y;cameraZoom=cameraGoal=.78;rememberPose(cam)},q.site);
 await page.waitForFunction(()=>!thirdPerson&&modernRenderer.info().cameraMode!==0,null,{timeout:30000});await capture('landmark-moba-after');
 const restored=await page.evaluate(()=>window.engine2LandmarkToggle(false));report.restored=restored;assert.equal(restored.total,restored.originalTotal);console.log('RESTORED',JSON.stringify(restored));await capture('landmark-moba-restored');
 assert.deepEqual(errors,[]);assert.ok(report.shots.every(q=>q.rigs===10));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS actual 181.0 renderer and LOD A/B');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
