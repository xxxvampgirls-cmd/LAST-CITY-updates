/* Actual Sakura match rendering: evaluate visible LOD1 skinned geometry in walking, running and attack clip samples. */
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
 const h=player,c=nearestFree({x:480,y:2480},heroRadius(h));let pos;
 for(let i=0;i<50;i++){const p=nearestFree({x:c.x+(i%5)*22,y:c.y+Math.floor(i/5)*22},heroRadius(h));if(!inCover(p)&&free(p.x,p.y+27,10)){pos=p;break}}
 if(!pos)throw Error('no open local area');
 for(const e of heroes)if(e!==h)Object.assign(e,{x:100,y:100});Object.assign(h,pos,{angle:0,walk:0,hp:h.max,spawnEnd:0,revealUntil:0,swing:0,strikeEnd:0,castUntil:0,recoilUntil:0,recallOrigin:null,visualEnemy:null});ClassicHeroDrive.reset(h);clearAttack();joy={x:0,y:0};partyFoxOn=true;pet.summoned=false;cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraGoal=cameraZoom=1;draw();
 return {id:heroStyle(h),hidden:hidden(h),rig:modernRenderer.info().riggedHeroes};
 });assert.equal(init.hidden,false);assert.equal(init.rig,10);console.log('INIT',init);

 const results=await page.evaluate(async()=>{
 const h=player,team=h.team,enemy=heroes.find(z=>z.team!==team),ally=heroes.find(z=>z!==h&&z.team===team);
 const start={x:h.x,y:h.y};const out=[];
 const choose=(origin,range)=>{for(let i=0;i<32;i++){const a=i*Math.PI/16,q={x:origin.x+Math.cos(a)*range,y:origin.y+Math.sin(a)*range};if(free(q.x,q.y,heroRadius(enemy))&&!inCover(q)&&lineClear(origin,q))return q}throw Error('no legal visible target')};
 for(const species of ['buran','oreshek']){
  h.companionSpecies=species;let f=classicFoxParty.foxes[heroStyle(h)];Object.assign(f,{species,x:start.x,y:start.y+27,visible:true,state:'follow',pose:null,speed:0,attack:false,terminal:false});
  time+=40;renderClock=time;Object.assign(pet,{x:start.x,y:start.y+27,summoned:true,flameReadyAt:0,angle:0,attackUntil:0,summonTime:time-3});
  Object.assign(h,{petBattleXP:54,petBattleLevel:6,hp:h.max});
  const q=choose(pet,species==='oreshek'?135:80);Object.assign(enemy,q,{hp:enemy.max,spawnEnd:0,revealUntil:time+20,shield:0,petFrostUntil:0,petSlowUntil:0});
  Object.assign(ally,choose(pet,45),{hp:ally.max,spawnEnd:0,revealUntil:time+20});const ahp=ally.hp,ehp=enemy.hp;
  act('petUlt');const below=enemy.hp===ehp;Object.assign(h,{petBattleXP:72,petBattleLevel:7});act('petUlt');const after=enemy.hp;act('petUlt');const cooldown=enemy.hp===after;
  let scale=[];
  for(let lv=1;lv<=7;lv++){h.petBattleLevel=lv;draw();await new Promise(r=>setTimeout(r,20));const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const root=scene.transformNodes.find(n=>n.name==='companion-'+species&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3);if(root)scale.push(root.scaling.asArray());}
  for(let i=0;i<90&&scale.length===0;i++){draw();await new Promise(r=>setTimeout(r,30));const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const root=scene.transformNodes.find(n=>n.name==='companion-'+species&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3);if(root)scale.push(root.scaling.asArray());}
  scale=[];for(let lv=1;lv<=7;lv++){h.petBattleLevel=lv;draw();const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const root=scene.transformNodes.find(n=>n.name==='companion-'+species&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3);if(root)scale.push(root.scaling.asArray());}
  out.push({species,range:D(pet,enemy),below,damage:ehp-after,cooldown,allyUnhurt:ally.hp===ahp,frost:enemy.petFrostUntil>time,scale,rig:modernRenderer.info().partyFoxStats});
 }
 return out;
 });
 console.log('ULTIMATES',JSON.stringify(results));for(const r of results){assert.ok(r.below&&r.damage>0&&r.cooldown&&r.allyUnhurt);assert.equal(r.frost,r.species==='buran');assert.equal(r.scale.length,7);assert.ok(r.scale.every(x=>JSON.stringify(x)===JSON.stringify(r.scale[0])));assert.ok(r.rig.companions.some(x=>x.species===r.species));}assert.deepEqual(errors,[]);console.log('PASS owner level 7, effects, cooldown, ally safety and invariant scale');
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
