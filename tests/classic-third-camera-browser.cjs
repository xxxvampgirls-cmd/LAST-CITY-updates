const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.CAMERA_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],...(process.env.CAMERA_TEST_ORIGIN&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{})});try{
 for(const touch of process.env.CAMERA_TOUCH_ONLY?[true]:process.env.CAMERA_DESKTOP_ONLY?[false]:[true,false]){
  const context=await browser.newContext({viewport:touch?{width:832,height:384}:{width:1280,height:720},isMobile:touch,hasTouch:touch,ignoreHTTPSErrors:!!process.env.CAMERA_TEST_ORIGIN});try{
   const page=await context.newPage(),issues=[];
   page.on('pageerror',e=>{issues.push(e.message);console.error('PAGEERROR',e.message)});
   if(process.env.CAMERA_TEST_ORIGIN)await page.route(origin+'/**',r=>{const u=new URL(r.request().url());const name=u.pathname==='/'?'index.html':u.pathname.split('/').pop();if(['index.html','babylon-engine.mjs','classic-third-camera.js','classic-hud.js','classic-third-horizon.mjs','classic-living-respawn.js','classic-shader-retention.mjs'].includes(name))return r.fulfill({path:path.join(root,name),contentType:mime[path.extname(name)]});return r.continue()});
   else if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
   await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
   await page.goto(origin+'/?gpu=0',{waitUntil:'domcontentloaded'});
   const play=page.locator('#lobby [data-action="play"]:visible').first();await (touch?play.tap():play.click());
   await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3,null,{timeout:180000});
   const b=page.locator('#thirdPersonCamera');await b.waitFor({state:'visible'});assert.equal(await page.evaluate(()=>$('home').nextElementSibling.id),'thirdPersonCamera');
   assert.equal(await page.evaluate(()=>modernRenderer.info().cameraMode),1);assert.equal(await page.evaluate(()=>modernRenderer.info().thirdHorizon.enabled),false);const retention=await page.evaluate(()=>modernRenderer.info().shaderRetention);assert.ok(retention&&retention.retained>0&&retention.retained<=64,JSON.stringify(retention));const declaration=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/\bconst CLASSIC_RELEASE\s*=\s*([^;]+);/);assert.ok(declaration,'source release declaration exists');const literal=declaration[1].match(/^['"]([^'"]+)['"]$/),versioned=declaration[1].match(/^new URLSearchParams\(location\.search\)\.get\('v'\)==='([^']+)'\?'([^']+)':'([^']+)'$/);assert.ok(literal||versioned,'source release declaration must be a literal or exact version selector');const expectedRelease=literal?literal[1]:new URL(page.url()).searchParams.get('v')===versioned[1]?versioned[2]:versioned[3];assert.equal(await page.evaluate(()=>CLASSIC_RELEASE),expectedRelease);
   await(touch?b.tap():b.click());await page.waitForFunction(()=>thirdPerson&&thirdPose&&modernRenderer?.info().cameraMode===0);
   const projection=await page.evaluate(()=>{const B=BABYLON,scene=B.EngineStore.LastCreatedScene,c=scene.activeCamera,p=project3(player.x,player.y,42),z=modernRenderer.height(player.x,player.y)+42,xyz=B.Vector3.Project(new B.Vector3(player.x,z,player.y),B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),c.viewport.toGlobal(CW,CH));return {error:Math.hypot(xyz.x-p.x,xyz.y-p.y),y:p.y,H:CH,skyCorners:[[0,0],[CW,0],[CW,CH],[0,CH]].map(([x,y])=>screenGround(x,y,true)),rigs:modernRenderer.info().customHeroAssets}});
   const background=await page.evaluate(()=>modernRenderer.info().thirdHorizon);assert.equal(background.enabled,true);assert.equal(background.drawLayer,1);assert.equal(background.width,1024);assert.equal(background.height,512);assert.ok(projection.error<1);assert.ok(projection.y>projection.H*.12&&projection.y<projection.H*.80);assert.equal(projection.rigs,10);
   assert.ok(projection.skyCorners.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
   const a=await page.evaluate(()=>({x:player.x,y:player.y,time,yaw:thirdYaw}));
   let cdp;if(touch){cdp=await context.newCDPSession(page);const j=await page.locator('#stick').boundingBox(),p={x:Math.round(j.x+j.width/2),y:Math.round(j.y+j.height/2),id:1};await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,y:p.y-Math.round(j.height*.32)}]});}else await page.keyboard.down('w');
   await page.waitForFunction(t=>time>t+1.1,a.time,{timeout:30000});
   if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up('w');
   const moved=await page.evaluate(()=>({x:player.x,y:player.y,time,thirdPerson}));assert.equal(moved.thirdPerson,true);assert.ok(Math.hypot(moved.x-a.x,moved.y-a.y)>15);
   // Sample a real map obstacle with the actual camera collision query, without altering the match.
   const obstacle=await page.evaluate(()=>{
    const pick=rocks.filter(r=>r.x>400&&r.x<S-400&&r.y>400&&r.y<S-400&&r.r>24&&r.r<95).flatMap(r=>[0,Math.PI/2,Math.PI,Math.PI*1.5].map(a=>({a,x:r.x+Math.cos(a)*(r.r+45),y:r.y+Math.sin(a)*(r.r+45)}))).find(q=>thirdCameraClear(q.x,q.y)&&thirdCameraClear(q.x+Math.cos(q.a)*150,q.y+Math.sin(q.a)*150));
    if(!pick)throw Error('No real map rock for camera sweep');
    let p=null,clear=true,raised=0,detour=0;
    for(let i=0;i<=75;i++){
     const h={x:pick.x+Math.cos(pick.a)*(150-i*2),y:pick.y+Math.sin(pick.a)*(150-i*2)};
     p=ClassicThirdCamera.pose(h,pick.a,0,(x,y)=>modernRenderer.height(x,y),thirdCameraClear,S,172,p,1/30);
     clear=clear&&thirdCameraClear(p.eye.x,p.eye.y);raised=Math.max(raised,p.eye.z-modernRenderer.height(h.x,h.y));detour=Math.max(detour,Math.abs(p.avoidance));
    }
    return{clear,raised,detour};
   });
   assert.ok(obstacle.clear&&obstacle.raised<110&&obstacle.detour>.12,JSON.stringify(obstacle));
   const yaw=await page.evaluate(()=>thirdYawGoal);
   if(touch){const r=await page.locator('#stage').boundingBox(),p={x:Math.round(r.x+r.width*.47),y:Math.round(r.y+r.height*.44),id:2};await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,x:p.x+60}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   else{await page.mouse.move(420,200);await page.mouse.down({button:'right'});await page.mouse.move(500,200,{steps:4});await page.mouse.up({button:'right'});}
   await page.waitForFunction(y=>Math.abs(thirdYawGoal-y)>.1,yaw,{timeout:10000});
   const at=await page.evaluate(()=>time);await page.waitForFunction(t=>time>t+.2,at,{timeout:15000});
   const turned=await page.evaluate(()=>modernRenderer.info().thirdHorizon);assert.ok(Math.abs(turned.angle-background.angle)>.005);await page.evaluate(()=>{const d=$('classicDayNight');d.value='night';d.dispatchEvent(new Event('change'));});await page.waitForFunction(t=>modernRenderer.info().thirdHorizon.tint[0]<t,turned.tint[0]);
   if(process.env.CAMERA_SHOTS)await page.screenshot({path:path.join(process.env.CAMERA_SHOTS,touch?'mobile-third.png':'desktop-third.png'),timeout:90000});
   await(touch?b.tap():b.click());await page.waitForFunction(()=>!thirdPerson&&modernRenderer?.info().cameraMode===1);assert.equal(await b.getAttribute('aria-pressed'),'false');assert.equal(await page.evaluate(()=>modernRenderer.info().thirdHorizon.drawLayer),0);
   const t=await page.evaluate(()=>time);await page.waitForFunction(x=>time>x+.15,t);
   // Explicit opt-out retains the old HUD; normal entry has the camera button but starts in MOBA mode.
   await page.goto(origin+'/?thirdperson=0&gpu=0',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.LAST_CITY_TEST);assert.equal(await page.locator('#thirdPersonCamera').count(),0);
   assert.deepEqual(issues,[]);console.log(JSON.stringify({touch,projectionError:projection.error,move:Math.hypot(moved.x-a.x,moved.y-a.y),rigs:projection.rigs,passed:true}));
  }finally{await context.close();}
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
