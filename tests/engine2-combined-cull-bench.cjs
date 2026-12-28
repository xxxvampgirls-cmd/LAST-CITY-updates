// Private diagnostic of original Classic 181.0 -- identify rendered triangle bursts,
// not software FPS. Deterministic natural 5x5. No retained instrumented public runtime.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
(async()=>{const browser=await chromium.launch({executablePath:path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});let errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});
 await page.addInitScript(()=>{let seed=813;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','0');localStorage.setItem('classic.dayNight','dynamic')});
 const origin=process.env.ORIGIN||'https://last-city-classic.pages.dev';
 await page.goto(origin+'/?v=181.0&gpu=0&native=1',{waitUntil:'domcontentloaded',timeout:90000});await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});
 await page.locator('#lobby [data-action="play"]:visible').first().tap();
 await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3,null,{timeout:180000});
 const boot=await page.evaluate(()=>({release:CLASSIC_RELEASE,quality:classicHUD.quality,api:modernBackend,rigs:modernRenderer.info().customHeroAssets}));console.log('boot',JSON.stringify(boot));assert.equal(boot.release,'181.0');assert.equal(boot.rigs,10);
 await page.evaluate(()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,e=s.getEngine();
  freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false;cameraFree=true;cameraZoom=cameraGoal=1;
  const shadow=s.lights.map(l=>l.getShadowGenerator?.()).find(q=>q?.getShadowMap?.())?.getShadowMap();if(!shadow)throw Error('shadow RTT not found');let shadowPass=false;shadow.onBeforeRenderObservable.add(()=>shadowPass=true);shadow.onAfterRenderObservable.add(()=>shadowPass=false);let sample=null,mesh=null,pass='main',frames=[],want=0,render0=B.Mesh.prototype.render,draw0=e.drawElementsType;
  B.Mesh.prototype.render=function(...args){const previous=mesh,pp=pass;mesh=this;pass='main';try{return render0.apply(this,args)}finally{mesh=previous;pass=pp}};
  for(const key of ['_processRendering','_draw']){const original=B.Mesh.prototype[key];if(typeof original!=='function')continue;B.Mesh.prototype[key]=function(...args){if(mesh)return original.apply(this,args);const prev=pass;mesh=this;pass='auxiliary';try{return original.apply(this,args)}finally{mesh=null;pass=prev}}}
  e.drawElementsType=function(fill,start,count,instances,...rest){if(sample&&fill===B.Material.TriangleFillMode){const name=(shadowPass?'SHADOW / ':pass==='auxiliary'?'aux / ':'')+(mesh?.name||'(unattributed pass)'),k=name.replace(/^(hero|pet):[^:]+:/,'$1:');const q=sample[k]||(sample[k]={name:k,triangles:0,draws:0,maxInstances:0});q.triangles+=count/3*Math.max(1,instances||1);q.draws++;q.maxInstances=Math.max(q.maxInstances,instances||1);}return draw0.call(this,fill,start,count,instances,...rest)};
  s.onBeforeRenderObservable.add(()=>{sample=want?{}:null});
  s.onAfterRenderObservable.add(()=>{if(!sample)return;let a=s.getActiveMeshes(),meshes=a.data.slice(0,a.length).map(m=>({name:m.name,indices:m.getTotalIndices?.()||0,thin:m.thinInstanceCount||0,instances:m.instances?.length||0}));let stack=Object.values(sample).sort((a,b)=>b.triangles-a.triangles);frames.push({time,activeIndices:s.getActiveIndices(),drawTriangles:stack.reduce((n,k)=>n+k.triangles,0),draws:stack.reduce((n,k)=>n+k.draws,0),top:stack.slice(0,40),shadowTriangles:stack.filter(x=>x.name.startsWith('SHADOW / ')).reduce((n,x)=>n+x.triangles,0),mainTriangles:stack.filter(x=>!x.name.startsWith('SHADOW / ')).reduce((n,x)=>n+x.triangles,0),proxyMainTriangles:stack.filter(x=>x.name.startsWith('E2 shadow-only / ')).reduce((n,x)=>n+x.triangles,0),activeMeshes:meshes.sort((a,b)=>b.indices*Math.max(1,b.thin)-a.indices*Math.max(1,a.thin)).slice(0,20),heroCount:heroes.filter(alive).length,minions:minions.filter(alive).length,stats:modernRenderer.info(),camera:[cam.x,cam.y]});want--;sample=null;});
  window.census={frames,request(){want=8},pending(){return want}};
 });
 const setup=await page.evaluate(require('./engine2-shadow-instance-cull.cjs'),require('./engine2-shadow-clip.cjs').toString());console.log('shadow setup',JSON.stringify(setup));const mainSetup=await page.evaluate(require('./engine2-main-instance-cull.cjs'),require('./engine2-frustum-clip.cjs').toString());console.log('main setup',JSON.stringify(mainSetup));
 const snapshots=[];fs.mkdirSync('engine2-lab/combined-cull',{recursive:true});
 for(const target of [390,459]){
  while(true){const q=await page.evaluate(t=>{const dt=tickDuration;for(let k=0;k<900&&!over&&time<t;k++){if(alive(player))bot(player,dt);update(dt)}freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return {time,over}},target);if(q.over||q.time>=target)break;}
  const positions=await page.evaluate(()=>(time<300?[{name:'third yaw 0',x:player.x,y:player.y,yaw:0}]:time<440?Array.from({length:2},(_,i)=>({name:'third yaw '+i,x:player.x,y:player.y,yaw:i*Math.PI/2})): [{name:'third yaw 0',x:player.x,y:player.y,yaw:0},{name:'player',x:player.x,y:player.y}]));
  for(const p of positions){await page.evaluate(p=>{if(p.yaw!==undefined){cameraFree=false;if(!thirdPerson)setThirdPerson(true);thirdYaw=thirdYawGoal=p.yaw;thirdPose=null;thirdPitch=0}else{if(thirdPerson)setThirdPerson(false);cameraFree=true;cameraFocus={x:p.x,y:p.y}}cam.x=p.x;cam.y=p.y;cameraZoom=cameraGoal=1;rememberPose(cam)},p);await page.waitForTimeout(1200);
    const view=[];
    for(const state of ['baseline','candidate','restored']){
     await page.evaluate(st=>{if(st==='candidate'){shadowInstanceCull.enable();mainInstanceCull.enable()}else{shadowInstanceCull.disable();mainInstanceCull.disable()}},state);
     await page.waitForTimeout(1400);
     await page.evaluate(()=>census.request());await page.waitForFunction(()=>census.pending()===0,null,{timeout:30000});
     const frames=await page.evaluate(()=>census.frames.splice(0)),cull=await page.evaluate(()=>({shadow:shadowInstanceCull.stats(),main:mainInstanceCull.stats()}));
     const highest=frames.reduce((a,b)=>b.activeIndices>a.activeIndices?b:a);
     const sums={active:highest.activeIndices/3,shadow:highest.shadowTriangles,main:highest.mainTriangles,proxyMain:highest.proxyMainTriangles,draws:highest.draws,top:highest.top.slice(0,8).map(x=>[x.name,Math.round(x.triangles)]),cull};
     console.log(target,p.name,state,JSON.stringify(sums));
     await page.screenshot({path:'engine2-lab/combined-cull/'+target+'-'+p.name.replaceAll(' ','-')+'-'+state+'.png'});
     view.push({state,frames,cull});
    }
    snapshots.push({target,view:p.name,results:view});
   }
 }
 fs.writeFileSync(process.env.OUT||'engine2-lab/combined-cull/report.json',JSON.stringify({boot,setup,mainSetup,snapshots,errors,note:'Active indices and actual indexed triangle draws are distinct counters. Software renderer; no physical FPS claims.'},null,2));assert.deepEqual(errors,[]);assert.ok(snapshots.some(z=>z.results[1].frames.some(q=>q.top.some(x=>x.name.startsWith('SHADOW / E2 shadow-only / ')))),'proxy must really draw to shadow map');assert.ok(snapshots.some(z=>z.results[1].frames.some(q=>q.top.some(x=>x.name.startsWith('E2 visible / ')))),'main proxy actually renders');assert.ok(snapshots.every(z=>z.results.every(r=>r.frames.every(f=>f.proxyMainTriangles===0))),'no proxy main color pass');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
