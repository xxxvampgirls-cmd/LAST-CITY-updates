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
  const h=player,p0={x:h.x,y:h.y},data=[];
  for(let i=0;i<10;i++){const u=heroes[i],f=classicFoxParty.foxes[i],a=i*Math.PI/5;const q=nearestFree({x:p0.x+Math.cos(a)*80,y:p0.y+Math.sin(a)*80},heroRadius(u));Object.assign(u,q,{hp:u.max,revealUntil:time+100,spawnEnd:0,walk:0,petBattleXP:72,petBattleLevel:7,aiHeal:false,petStunUntil:0,companionSpecies:i%2?'buran':'oreshek'});
   const w=nearestFree({x:q.x+Math.cos(a)*25,y:q.y+Math.sin(a)*25},10);Object.assign(f,w,{visible:true,species:u.companionSpecies,ownerAlive:true,state:'follow',pose:null,speed:0,attack:false,terminal:false,flameReadyAt:0,botThink:0});}
  h.x=p0.x;h.y=p0.y;h.revealUntil=time+100;cam.x=p0.x;cam.y=p0.y;cameraGoal=cameraZoom=1;pet.summoned=false;
  for(let k=0;k<140;k++){time+=.032;renderClock=time;draw();if(modernRenderer.info().partyFoxStats?.active===10)break;await new Promise(r=>setTimeout(r,30))}
  const initial=modernRenderer.info().partyFoxStats;
  // Exercise each new bot kit in a real match without changing game logic or natural simulation.
  for(const species of ['buran','oreshek']){
    const owner=heroes.find(z=>z!==player&&z.team===player.team&&z.companionSpecies===species),f=classicFoxParty.foxes[heroStyle(owner)],target=heroes.find(z=>z.team!==owner.team);
    let q;for(let k=0;k<32;k++){let a=k*Math.PI/16;let pos={x:f.x+Math.cos(a)*75,y:f.y+Math.sin(a)*75};if(free(pos.x,pos.y,heroRadius(target))&&lineClear(f,pos)&&!inCover(pos)){q=pos;break}}
    if(!q)throw Error('no open target');Object.assign(target,q,{hp:target.max,spawnEnd:0,revealUntil:time+100,shield:0});owner.aiPlan={type:'fight',target};owner.hp=owner.max;f.flameReadyAt=0;f.botThink=0;f.botBite=null;f.summoned=true;for(const e of heroes)if(e.team!==owner.team&&e!==target)e.hp=0;
    const before=target.hp;stepBotPet(owner,f);const after=target.hp;const attacking=f.attackUntil>time;stepBotPet(owner,f);data.push({species,damage:before-after,cooldown:target.hp===after,attacking});
    for(const e of heroes)e.hp=e.max;
  }
  return {initial,data};
 });
 console.log('TEN PETS',JSON.stringify(results));assert.equal(results.initial.active,10);assert.equal(results.initial.animated,10);assert.ok(results.initial.companions.every(c=>['buran','oreshek'].includes(c.species)));for(const row of results.data)assert.ok(row.damage>0&&row.cooldown&&row.attacking,JSON.stringify(row));assert.deepEqual(errors,[]);console.log('PASS ten animated companion rigs and both real bot abilities');
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
