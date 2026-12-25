const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',companions:{1:'oreshek'}}))});
 if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort()});
 const origin='http://127.0.0.1:'+server.address().port;
 await page.goto(origin+'/?nightHunt=1&gpu=0&quality=low',{waitUntil:'domcontentloaded',timeout:70000});
 await page.waitForFunction(()=>typeof nightHunt==='object'&&!!document.querySelector('#lobby .lc-v2-companion'),null,{timeout:70000});await page.locator('#lobby [data-action="play"]:visible').first().tap();
 await page.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10,null,{timeout:140000});
 const result=await page.evaluate(()=>{
  while(kickoffActive())update(tickDuration);update=()=>{};soundOn=false;time=340;renderClock=time;devBots=true;minions=[];nextWave=1e6;clearAttack();partyFoxOn=true;pet.summoned=false;const h=player;
  for(const e of heroes)if(e!==h){const q=spawnPoint(e);if(q)Object.assign(e,q,{spawnEnd:time+1000});}
  let origin=null;for(let y=560;y<890&&!origin;y+=20)for(let x=420;x<770&&!origin;x+=20){const q={x,y},f={x:x+25,y},w={x:x+70,y};if([q,f,w].every(p=>free(p.x,p.y,18)&&!inCover(p)&&ClassicNightHunt.dryFootprint(river,p.x,p.y,18))&&direct(q,w,6)&&free(x-39,y,6)&&direct(f,{x:x-39,y},6)&&!bases.some(b=>D(b,q)<300))origin=q;}
  if(!origin)throw Error('No legal night fixture');Object.assign(h,origin,{hp:5000,max:5000,spawnEnd:0,revealUntil:time+100,petBattleXP:0,petBattleLevel:1,walk:0,angle:0,castUntil:0,strikeEnd:0,swing:0});ClassicHeroDrive.reset(h);
  for(let i=0;i<260;i++){time+=.05;nightHuntStep(.05);}
  const pack=nightHunt.packs[0],ws=pack.wolves,fox=classicFoxParty.foxes[heroStyle(h)];
  if(!ws.length)throw Error('No night pack');Object.assign(fox,{x:h.x+25,y:h.y,visible:true,ownerX:h.x,ownerY:h.y,ownerSpeed:0,ownerAlive:true,species:'oreshek',state:'follow',nightPanic:null,nightPanicReady:0});
  let wolf=ws[1];Object.assign(wolf,{x:h.x+70,y:h.y,exposed:true,stage:2,hp:wolf.max,agg:time+4,attacker:h,windup:null,readyAt:time+20});for(const z of ws.filter(z=>z!==wolf))Object.assign(z,{stage:2,exposed:true,windup:null,readyAt:time+20});
  Object.assign(pack,{target:h,engageAt:time,engageOrigin:{x:h.x,y:h.y},observeUntil:time-1,nextDecision:time,decoyReady:time,state:'encircle'});
  const weakStart={x:fox.x,y:fox.y};let panic=false,chase=false,run=false,leash=0,weakBite=false;
  for(let i=0;i<70;i++){time+=.05;stepPartyFox(.05);nightHuntStep(.05);resolveHits();panic ||= !!fox.nightPanic;chase ||= !!pack.decoy;run ||= fox.state==='panic'&&fox.moving;weakBite ||= !!fox.nightBite;leash=Math.max(leash,D(h,fox));}
  const weak={panic,chase,run,leash,weakBite,returned:!fox.nightPanic&&fox.state!=='panic',moved:D(weakStart,fox)};
  // A leveled ordinary follower must actively defend, not become a decoy.
  h.petBattleXP=12;h.petBattleLevel=3;wolf=nightTargets().find(w=>w.packId===0&&alive(w));if(!wolf)throw Error('no surviving wolf');
  Object.assign(wolf,{x:h.x+52,y:h.y,exposed:true,stage:2,hp:1000,max:1000,windup:null,readyAt:time+100});for(const w of nightTargets())if(w!==wolf)w.hp=0;
  pack.target=h;pack.decoy=null;const before=wolf.hp;Object.assign(fox,{x:h.x+24,y:h.y,visible:true,ownerX:h.x,ownerY:h.y,nightPanic:null,nightBite:null,nightBiteReady:0});
  let defended=false,strongPanic=false;for(let i=0;i<55;i++){time+=.05;stepPartyFox(.05);defended ||= fox.nightBiteUntil>time;strongPanic ||= !!fox.nightPanic;}
  const strong={defended,strongPanic,damage:before-wolf.hp,level:h.petBattleLevel};
  // Actual respawn deadlines on the same map, no neutral timer change.
  const target=heroes.find(z=>z.team!==h.team);const delays=[];for(const t of [60,360,540,900]){time=t;Object.assign(target,{hp:10,max:10,spawnEnd:0,shield:0});hit(h,target,100);delays.push(target.resp-time);}
  // Render actual Oreshek in the map, ensure specific clip mappings persist.
  time=955;renderClock=time;h.hp=h.max;h.walk=0;h.companionSpecies='oreshek';fox.species='oreshek';fox.visible=true;fox.x=h.x+24;fox.y=h.y;fox.state='follow';fox.pose=null;fox.scoutPose=null;fox.nightPanic=null;pet.summoned=false;cameraFree=false;returnCamera();cam.x=h.x;cam.y=h.y;cameraGoal=cameraZoom=1;draw();
  return {weak,strong,delays,origin};
 });
 console.log('ACTUAL NIGHT',JSON.stringify(result));assert.ok(result.weak.panic&&result.weak.run&&result.weak.returned&&!result.weak.weakBite&&result.weak.leash<=122,JSON.stringify(result.weak));assert.ok(result.strong.defended&&!result.strong.strongPanic&&result.strong.damage>0,JSON.stringify(result.strong));assert.deepEqual(result.delays,[5,7.5,10,15]);
 await page.waitForFunction(()=>modernRenderer.info().partyFoxStats?.companions?.some(c=>c.id==='fox-1'&&c.species==='oreshek')&&modernRenderer.info().partyFoxStats?.animated>0,null,{timeout:45000});
 const locomotion=await page.evaluate(()=>{const f=classicFoxParty.foxes[heroStyle(player)],B=BABYLON,scene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));const root=scene.transformNodes.find(n=>n.name==='companion-oreshek'&&n.isEnabled()&&Math.hypot(n.position.x-f.x,n.position.z-f.y)<3);if(!root)throw Error('missing Oreshek rig');let t=time,rows=[];for(const [name,speed] of [['walk',18],['trot',42],['run',100]]){let min=Infinity,clips=new Set();Object.assign(f,{state:'follow',speed,moving:true,pose:null,attack:false,scoutPose:null});for(let k=0;k<24;k++){t+=1/30;time=renderClock=t;f.x=player.x+Math.min(65,k*speed/30);f.y=player.y+24;draw();scene.render();for(const m of root.getChildMeshes()){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;const p=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),v=new B.Vector3;for(let i=0;i<p.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(p[i],p[i+1],p[i+2],mat,v);min=Math.min(min,v.y-modernRenderer.height(v.x,v.z));}}clips.add(modernRenderer.info().partyFoxStats.companions.find(c=>c.id==='fox-1')?.clip)}rows.push({name,min,clips:[...clips]});}return rows;});
 console.log('ORESHEK',JSON.stringify(locomotion));assert.ok(locomotion.every(r=>r.min>=-.55&&r.clips.length===1&&r.clips[0]===r.name));
 await page.screenshot({path:process.env.NIGHT_SHOT||'/tmp/night-oreshek1794.png'});assert.deepEqual(errs,[]);console.log('PASS actual night pet reaction, levelled defense, respawn, squirrel gait');
}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
