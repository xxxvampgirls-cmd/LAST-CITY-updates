/* Final04 preview, actual Classic gameplay scene. Existing release remains unchanged. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0&final04=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:150000});

 const init=await page.evaluate(()=>{
 while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=100;renderClock=time;devBots=true;minions=[];nextWave=1e6;
 const h=player;const c=nearestFree({x:480,y:2480},heroRadius(h));
 for(const e of heroes){const id=e.team*5+e.i;const q=nearestFree({x:c.x+((id%5)-2)*63,y:c.y+(e.team?50:-50)},heroRadius(e));Object.assign(e,q,{walk:0,cd:0,combo:0,hp:e.max,shield:0,spawnEnd:0,angle:Math.PI*.5,revealUntil:0,recoilUntil:0,castUntil:0,swing:0,strikeEnd:0,visualEnemy:null,recallOrigin:null,poseProbeX:q.x,poseProbeY:q.y,poseProbeTime:time-1/30});ClassicHeroDrive.reset(e);e.castContext=ClassicCastContext.createCastContext(id);}
 clearAttack();joy={x:0,y:0};cameraFree=false;returnCamera();cam.x=c.x;cam.y=c.y;cameraGoal=cameraZoom=1;renderClock=time;draw();
 const B=BABYLON;window.habitScene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));
 window.habitFrames=[];habitScene.onBeforeRenderObservable.add(()=>{
  const frame=[];for(const e of heroes){const id=e.team*5+e.i,root=habitScene.getTransformNodeByName('custom-hero-'+id),m=root?.getChildMeshes().find(m=>m.skeleton&&m.getTotalVertices());if(!m||!root.isEnabled())continue;const sk=m.skeleton;const names=id===0?['Hips','Chest','Head','LeftHand','RightHand']:['pelvis','chest','head','hand-1','hand1'];sk.computeAbsoluteMatrices(true);const bones=names.map(n=>sk.bones.find(b=>b.name===n)).filter(Boolean);const mat=m.computeWorldMatrix(true);frame.push({id,points:bones.map(b=>B.Vector3.TransformCoordinates(b.getAbsolutePosition(),mat).asArray()),rotation:bones.map(b=>b.getRotationQuaternion(B.Space.LOCAL).asArray()),root:root.position.asArray(),clip:id===0?habitScene.animationGroups.filter(g=>g.name==='Plant a seed'&&g.isStarted).length:0,headNode:id===0?sk.bones.find(b=>b.name==='Head')?.getTransformNode()?.rotationQuaternion?.asArray():null});}
  habitFrames.push(frame);if(habitFrames.length>50)habitFrames.shift();
 });
 return {rigs:modernRenderer.info().riggedHeroes,coords:heroes.map(e=>[e.team*5+e.i,e.x,e.y]),visible:heroes.filter(e=>habitScene.getTransformNodeByName('custom-hero-'+(e.team*5+e.i)).isEnabled()).length};
 });console.log('INIT',init);assert.equal(init.rigs,10);assert.equal(init.visible,10);
 const data=await page.evaluate(async(capture)=>{
 const {heroHabit}=await import('./classic-personality.mjs?v=habits1770');
 const get=()=>habitFrames.at(-1);
 const sample=[],shots=[];
 for(const [phase,at] of [['entrance',100],['habit',101.1],['settle',103.6]]){
  time=at;renderClock=time;
  for(const e of heroes){const id=e.team*5+e.i;e.castContext.restAt=100-(4.5+id*.36);e.visualEnemy=null;e.walk=0;e.poseProbeX=e.x;e.poseProbeY=e.y;e.poseProbeTime=time-1/30;}
  draw();sample.push({phase,at,frame:get(),contexts:heroes.map(e=>({id:e.team*5+e.i,context:e.castContext.intent,habit:heroHabit(e.team*5+e.i,e.castContext)}))});
  if(capture)shots.push(document.querySelector('#artScene').toDataURL('image/png'));
 }
 const stance=sample.find(x=>x.phase==='habit');const native=stance.frame.find(x=>x.id===0);
 // Challenge cancellation: real visible threat in the hero context.
 time=104;renderClock=time;for(const e of heroes){const id=e.team*5+e.i;e.castContext.restAt=time-(4.5+id*.36+1);e.visualEnemy={x:e.x+90,y:e.y,hp:100};}
 draw();const combat=heroes.map(e=>({id:e.team*5+e.i,habit:heroHabit(e.team*5+e.i,e.castContext)}));
 return {sample,shots,native,combat};
 },!!process.env.HABIT_SHOTS);for(const s of data.sample)console.log('SAMPLE',s.phase,JSON.stringify(s.contexts));console.log('NATIVE',data.native);console.log('COMBAT',data.combat);
 const mid=data.sample[1];assert.equal(mid.frame.length,10);assert.ok(mid.contexts.every(x=>x.habit));assert.equal(data.native.clip,0);assert.ok(data.native.headNode,'native head remains connected');assert.ok(data.combat.every(x=>x.habit===null));
 const before=data.sample[0].frame,after=data.sample[1].frame;const delta=after.map(q=>{const n=before.find(x=>x.id===q.id);return {id:q.id,head:Math.hypot(...q.points[2].map((v,j)=>v-n.points[2][j])),maxRotation:Math.max(...q.rotation.map((r,k)=>2*Math.acos(Math.min(1,Math.abs(r.reduce((sum,v,j)=>sum+v*n.rotation[k][j],0))))))}});console.log('MOTION',JSON.stringify(delta));assert.ok(delta.every(x=>x.maxRotation>.07),'signature motion static');assert.deepEqual(errors,[]);
 if(process.env.HABIT_SHOTS)for(let i=0;i<data.shots.length;i++)fs.writeFileSync(path.join(process.env.HABIT_SHOTS,'habits-'+i+'.png'),Buffer.from(data.shots[i].split(',')[1],'base64'));
 console.log('PASS all ten real rigs, signature motions, native Sakura original idle and head glance, stop near threats');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
