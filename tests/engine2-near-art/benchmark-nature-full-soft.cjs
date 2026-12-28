const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const out=process.env.OUT||path.join(__dirname,'rendered-nature-full-soft');fs.mkdirSync(out,{recursive:true});
const softAssets=Object.fromEntries(['pine','bamboo','bush','grass','flower'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-soft-green-plant.json')))]));
const mossAssets=Object.fromEntries(['crag','peak','limestone','basalt'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-moss-rock.json')))]));
const greenAssets=Object.fromEntries(['pine','bamboo','bush','grass','flower'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-green-plant.json')))]));
const rockAssets=Object.fromEntries(['crag','peak'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-sculpt.json')))]));
const fringe=Object.fromEntries(['sakura','maple'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,k+'-ordinary-airy.json')))]));
const airy={...fringe,'sakura-rich':fringe.sakura,'maple-rich':fringe.maple};
const mixed={...fringe,...Object.fromEntries(['sakura','maple'].map(k=>[k+'-rich',JSON.parse(fs.readFileSync(path.join(__dirname,k+'-ordinary-rich.json')))]))};
const rounded=Object.fromEntries(['sakura-airy','sakura-rich','maple-airy','maple-rich'].map(k=>[k.replace('-airy',''),JSON.parse(fs.readFileSync(path.join(__dirname,k+'-round-canopy.json')))]));
const assets=mixed;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||path.resolve('.local-browsers/chrome-linux/headless_shell'),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
try{
 const page=await browser.newPage({viewport:{width:832,height:384},deviceScaleFactor:1.44,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('PAGEERROR',e.message)});page.on('console',msg=>{if(msg.type()==='error'&&/shader|effect|compile/i.test(msg.text())){errors.push(msg.text());console.error('SHADERERROR',msg.text())}});
 await page.addInitScript(()=>{let seed=813;Math.random=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete'}));localStorage.setItem('last-city.classic.quality','Ultra');localStorage.setItem('classic.fps','60');localStorage.setItem('classic.dayNight','dynamic')});
 await page.route('**/classic-world.mjs*',r=>r.fulfill({body:require('./patch-world-round-lifecycle.cjs'),contentType:'text/javascript'}));
 const start=Date.now();await page.goto('https://last-city-classic.pages.dev/?native=1&gpu=0',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.BABYLON&&!!document.querySelector('#lobby [data-action=play]'),null,{timeout:90000});
 await page.locator('#lobby [data-action="play"]:visible').first().click();await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().customHeroAssets===10&&time>3&&typeof window.engine2CanopyToggle==='function'&&typeof window.engine2RockToggle==='function',null,{timeout:180000});
 console.log('boot',Date.now()-start);
 await page.evaluate(()=>{freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;soundOn=false;cameraFree=false;cameraZoom=cameraGoal=.78;setThirdPerson(true)});
 await page.waitForFunction(()=>thirdPerson&&thirdPose&&modernRenderer.info().cameraMode===0,null,{timeout:30000});
 const report={bootMs:Date.now()-start,shots:[],toggles:[],errors};
 async function pose(x,y,yaw,pitch,t){await page.evaluate(({x,y,yaw,pitch,t})=>{player.x=x;player.y=y;cam.x=x;cam.y=y;thirdYaw=thirdYawGoal=yaw;thirdPitch=pitch;thirdPose=null;time=t;rememberPose(cam)},{x,y,yaw,pitch,t});await page.waitForTimeout(900)}
 async function toggle(enable,which=assets){const records=await page.evaluate(({enable,assets})=>window.engine2CanopyToggle(enable,assets),{enable,assets:which});console.log('toggle',enable,JSON.stringify(records));report.toggles.push({enable,records});}
 async function capture(label){
  await page.waitForTimeout(750);
  const z=await page.evaluate(async()=>{const B=BABYLON,s=B.EngineStore.LastCreatedScene,e=s.getEngine(),rows=[];let prev=null;const a=s.onAfterRenderObservable.add(()=>{const now=performance.now();rows.push({draws:e._drawCalls.current,triangles:s.getActiveIndices()/3,interval:prev===null?null:now-prev});prev=now});while(rows.length<6)await new Promise(r=>setTimeout(r,80));s.onAfterRenderObservable.remove(a);const avg=k=>rows.filter(v=>v[k]!=null).reduce((a,b)=>a+b[k],0)/rows.filter(v=>v[k]!=null).length;return {time,mode:modernRenderer.info().cameraMode,camera:s.activeCamera.position.asArray(),cameraTarget:s.activeCamera.target.asArray(),arm:thirdPose?Math.hypot(thirdPose.eye.x-player.x,thirdPose.eye.y-player.y):null,draws:avg('draws'),triangles:avg('triangles'),interval:avg('interval'),textures:s.textures.length,rigs:modernRenderer.info().customHeroAssets,level:modernRenderer.info().foliageLevels,trees:s.meshes.filter(m=>/^classic \/ (sakura|maple|sakura-rich|maple-rich|crag|peak|limestone|basalt|pine|bamboo|bush|cedar|vermilion|grass|flower)$/.test(m.name)).map(m=>({name:m.name,v:m.getTotalVertices(),i:m.getTotalIndices(),thin:m.thinInstanceCount}))}});
  await page.screenshot({path:path.join(out,label+'.png')});console.log(label,JSON.stringify(z));report.shots.push({label,...z});
 }
 const initial=await page.evaluate(()=>({time,x:player.x,y:player.y,score:[...score],bases:bases.map(b=>b.hp)}));report.initial=initial;
 const url=n=>'data:image/'+(n.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(path.join(__dirname,n)).toString('base64');
 const rock=await page.evaluate(assets=>window.engine2RockToggle(true,assets),mossAssets);report.toggles.push({rock});
 report.rockMaterial=await page.evaluate(require('./moss-stone-material-coherent.cjs'),{url:url('stone-moss-albedo-atlas.jpg'),blend:false});assert.ok(report.rockMaterial.ready);
 const horizon=await page.evaluate(require(fs.existsSync(path.join(__dirname,'../painted-horizon.cjs'))?'../painted-horizon.cjs':'../engine2-painted-horizon.cjs'),{url:url(fs.existsSync(path.join(__dirname,'../materials/sakura-horizon-painted.jpg'))?'../materials/sakura-horizon-painted.jpg':'../engine2-materials/sakura-horizon-painted.jpg'),raise:.018});assert.equal(horizon.seamMax,0);
 await toggle(true,rounded);await page.evaluate(require('./mixed-fringe-material.cjs'),url('rounded-foliage-atlas.png'));
 const ground={url:url('terrain-albedo-atlas.jpg'),strength:.82,meanLuma:JSON.parse(fs.readFileSync(path.join(__dirname,'terrain-materials.json'))).meanLuma};
 report.ground=await page.evaluate(require('./terrain-material-baked.cjs'),ground);
 async function green(on){if(!on)await page.evaluate(()=>engine2GreenMaterial.restore());const r=await page.evaluate(({on,assets})=>engine2GreenToggle(on,assets),{on,assets:softAssets});report.toggles.push({green:on,r});console.log('GREEN TOGGLE',JSON.stringify(r));if(on){const material=await page.evaluate(require('./green-material.cjs'),url('green-foliage-atlas.png'));report.toggles.push({greenMaterial:material});console.log('GREEN MATERIAL',JSON.stringify(material));assert.ok(material.meshes.filter(m=>m.name.startsWith('classic /')).every(m=>m.alphaTest&&!m.alphaBlend));}}
 await green(true);
 const landmarkRaw=JSON.parse(fs.readFileSync(path.join(__dirname,'landmark-tree-rounded.json')));
 const site=await page.evaluate(()=>engine2LandmarkScenery().filter(q=>['sakura','sakura-rich'].includes(q.key)).sort((a,b)=>Math.hypot(a.x-1047.4931,a.y-2279.8349)-Math.hypot(b.x-1047.4931,b.y-2279.8349))[0]);
 assert.ok(site&&Math.hypot(site.x-1047.4931,site.y-2279.8349)<.01,'existing landmark site');
 report.landmark=await page.evaluate(({raw,site})=>window.engine2LandmarkToggle(true,raw,site,''),{raw:landmarkRaw,site});console.log('LANDMARK',JSON.stringify(report.landmark));assert.equal(report.landmark.total,report.landmark.originalTotal);
 // Isolated visual pose only; restore exact gameplay position, time and camera before first simulation tick.
 await pose(1138.74756,2328.19012,-.22208190,-20,150);await capture('etalon-day');report.landmarkInspect=await page.evaluate(()=>engine2LandmarkInspect());console.log('LANDMARK INSPECT',JSON.stringify(report.landmarkInspect));
 await pose(1416.36844,2450.16489,-.22208190,-20,300);await capture('etalon-sunset');
 await pose(1138.74756,2328.19012,-.22208190,-20,390);await capture('etalon-night');
 // Native occlusion/fade pilot at four front/back orientations, frozen simulation.
 report.fade=[];
 await page.evaluate(()=>{setThirdPerson(false);cameraFree=false;cameraZoom=cameraGoal=.78});
 for(const [dx,dy] of [[0,-26],[0,26],[-26,0],[26,0]]){
   await page.evaluate(({x,y})=>{player.x=x;player.y=y;cam.x=x;cam.y=y;rememberPose(cam);freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0},{x:site.x+dx,y:site.y+dy});await page.waitForTimeout(500);
   const f=await page.evaluate(()=>{const s=BABYLON.EngineStore.LastCreatedScene;return {landmark:engine2LandmarkInspect(),ordinary:s.meshes.filter(m=>/^canopy fade (sakura|maple|pine|bamboo)(-rich)?$/.test(m.name)&&m.isEnabled()&&m.thinInstanceCount>0).map(m=>({name:m.name,thin:m.thinInstanceCount,alphaTest:m.material.needAlphaTesting(),alphaBlend:m.material.needAlphaBlending()}))}});report.fade.push({dx,dy,...f});
   console.log('FADE',JSON.stringify({dx,dy,...f}));if(f.landmark.ghostEnabled){await page.screenshot({path:path.join(out,'landmark-ghost.png')});break;}
 }
 assert.ok(report.fade.some(f=>f.landmark.ghostEnabled&&f.landmark.ghostAlphaTest&&f.landmark.ghostAlphaBlend),'native landmark fade active');
 await page.evaluate(({x,y,t})=>{player.x=x;player.y=y;cam.x=x;cam.y=y;time=t;setThirdPerson(false);cameraFree=false;cameraZoom=cameraGoal=.78;thirdPose=null;rememberPose(cam);freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0},{x:initial.x,y:initial.y,t:initial.time});
 const restore=await page.evaluate(()=>({time,x:player.x,y:player.y,score:[...score],bases:bases.map(b=>b.hp)}));assert.deepEqual(restore,initial);report.restoredInitial=restore;
 for(const target of [150,390,600]){
   while(true){const q=await page.evaluate(t=>{const dt=tickDuration;for(let k=0;k<900&&!over&&time<t;k++){if(alive(player))bot(player,dt);update(dt)}freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return {time,over}},target);if(q.over||q.time>=target)break;}
   const overNow=await page.evaluate(()=>over);if(overNow)break;
   await page.evaluate(()=>{cameraFree=false;if(thirdPerson)setThirdPerson(false);cam.x=player.x;cam.y=player.y;cameraZoom=cameraGoal=.78;rememberPose(cam)});await capture('natural-'+target+'-moba');
   await page.evaluate(()=>{if(!thirdPerson)setThirdPerson(true);thirdPose=null;thirdPitch=-12;rememberPose(cam)});await capture('natural-'+target+'-third');
 }
 let full=null;while(true){full=await page.evaluate(()=>{const dt=tickDuration;for(let k=0;k<900&&!over;k++){if(alive(player))bot(player,dt);update(dt)}freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return {time,over,settled,score:[...score],bases:bases.map(b=>b.hp),rigs:modernRenderer.info().customHeroAssets,passable:river.bridgeState.bridges.filter(river.bridgeState.isPassable).length}});if(full.over||full.time>1500)break;}
 report.full=full;console.log('FULL MATCH',JSON.stringify(full));assert.ok(full.over&&full.settled&&full.rigs===10&&full.passable>=1,'natural 5x5 completion');
 const lr=await page.evaluate(()=>engine2LandmarkToggle(false));report.landmarkRestore=lr;assert.equal(lr.total,lr.originalTotal);
 const teardown=await page.evaluate(({rounded,softAssets,mossAssets})=>{const s=BABYLON.EngineStore.LastCreatedScene,before={tex:s.textures.length,mesh:s.meshes.length};engine2Fringe.restore();const trees=engine2CanopyToggle(false,rounded);engine2GreenMaterial.restore();const plants=engine2GreenToggle(false,softAssets);engine2MossMaterial.restore();const rocks=engine2RockToggle(false,mossAssets);engine2Terrain.restore();return {before,after:{tex:s.textures.length,mesh:s.meshes.length},trees,plants,rocks,landmarks:s.meshes.filter(m=>m.name.includes('sakura-landmark')).length,retained:s.textures.filter(t=>/^E2 (botanical alpha atlas|shared green sprig atlas|stone and moss albedo atlas)$/.test(t.name)).map(t=>t.name)}},{rounded,softAssets,mossAssets});report.teardown=teardown;console.log('TEARDOWN',JSON.stringify(teardown));assert.equal(teardown.landmarks,0);assert.deepEqual(teardown.retained,[]);assert.equal(teardown.trees.reduce((n,q)=>n+q.placements,0),238);assert.equal(teardown.plants.reduce((n,q)=>n+q.placements,0),935);assert.equal(teardown.rocks.reduce((n,q)=>n+q.placements,0),306);
 assert.deepEqual(errors,[]);assert.ok(report.shots.every(q=>q.rigs===10));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS actual 181.0 natural 5x5, candidate art, landmark and native LOD');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
