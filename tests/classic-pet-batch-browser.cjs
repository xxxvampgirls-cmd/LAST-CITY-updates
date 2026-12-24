/* Actual Sakura match rendering: evaluate visible LOD1 skinned geometry in walking, running and attack clip samples. */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'../arena'),mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg','.woff2':'font/woff2','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;const f=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end()}if(pathname==='/Cute-Pets-Wildlife-FREE-Sample-CC0.zip'&&req.headers.range==='bytes=538940-1046155'){res.writeHead(206,{'content-type':'application/zip','content-range':'bytes 538940-1046155/'+fs.statSync(f).size,'content-length':507216});fs.createReadStream(f,{start:538940,end:1046155}).pipe(res);return}res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{
 const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=async()=>{};localStorage.setItem('last-city-profile-v03',JSON.stringify({hero:1,map:0,tutorial:'complete',companions:{1:'pushinka',3:'persik',4:'volchok'}}));localStorage.setItem('last-city.classic.quality','Medium');localStorage.setItem('classic.dayNight','day')});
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

 const variants=['pushinka','volchok','persik'];const results=[];
 for(let j=0;j<variants.length;j++){
 const species=variants[j],t=140+j*30;
 await page.evaluate(({species,t})=>{const h=player,f=classicFoxParty.foxes[heroStyle(h)];h.companionSpecies=species;Object.assign(f,{species,x:h.x,y:h.y+27,visible:true,state:'sit',speed:0,moving:false,shelter:null,shelterAlpha:1,shelterLift:0,shelterJump:false,pose:null,poseAge:0,attack:false,summon:false,terminal:false,coinGoal:null,social:null});ownerMomentState=ClassicBushLife.createOwnerMoment();bushLifeState=ClassicBushLife.create();time=t;renderClock=time;h.walk=t+100;draw()},{species,t});
 await page.waitForFunction(species=>modernRenderer.info().partyFoxStats?.companions?.some(c=>c.id==='fox-1'&&c.species===species)&&modernRenderer.info().partyFoxStats?.animated>0,species,{timeout:45000});
 const result=await page.evaluate(({species,t})=>{
 const B=BABYLON,scene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1')),h=player,f=classicFoxParty.foxes[heroStyle(h)];
 const root=scene.transformNodes.find(n=>n.name==='companion-'+species&&n.isEnabled()&&Math.hypot(n.position.x-f.x,n.position.z-f.y)<3);if(!root)throw Error('missing '+species);
 const inspect=()=>{let min=Infinity,max=-Infinity;const meshes=[];for(const m of root.getChildMeshes()){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;const p=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),v=new B.Vector3;for(let i=0;i<p.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(p[i],p[i+1],p[i+2],mat,v);const y=v.y-modernRenderer.height(v.x,v.z);min=Math.min(min,y);max=Math.max(max,y)}meshes.push(m.name)}return{min,max,meshes,clip:modernRenderer.info().partyFoxStats.companions.find(c=>c.id==='fox-1')?.clip}};
 const rows=[];let tt=t;
 for(const [state,speed,frames] of [['walk',18,24],['trot',42,24],['run',112,24],['attack',0,24],['jump',0,42]]){
 Object.assign(f,{state,speed,moving:speed>0,walk:speed>0,attack:false});pet.summoned=false;
 if(state==='attack'||state==='jump'){devFoxClip=state}else devFoxClip=null;
 const samples=[];
 for(let k=0;k<frames;k++){tt+=1/30;time=tt;renderClock=tt;f.x=h.x+Math.min(65,k*speed/30);f.y=h.y+27;draw();scene.render();samples.push(inspect())}
 rows.push({state,samples});
 }
 devFoxClip=null;return {species,rows}
 },{species,t});results.push(result);console.log('PET',species,JSON.stringify(result.rows.map(r=>({state:r.state,min:Math.min(...r.samples.map(v=>v.min)),max:Math.max(...r.samples.map(v=>v.max)),clips:[...new Set(r.samples.map(v=>v.clip))]}))));if(process.env.PET_CONTACT_SHOTS){fs.mkdirSync(process.env.PET_CONTACT_SHOTS,{recursive:true});fs.writeFileSync(path.join(process.env.PET_CONTACT_SHOTS,'pet-runtime.json'),JSON.stringify(results));await page.screenshot({path:path.join(process.env.PET_CONTACT_SHOTS,species+'-attack.png')})}
 }
 assert.deepEqual(errors,[]);assert.ok(results.every(r=>r.rows.every(row=>row.samples.every(v=>Number.isFinite(v.min)&&v.min>=-.55&&v.clip===(row.state==='trot'?'walk':row.state)&&v.meshes.length>0))), 'Paw geometry penetrates ground');console.log('PET CONTACT AUDIT DONE');
 {
 const cast=await page.evaluate(async()=>{
  const h=player,ownerId=heroStyle(h),s='pushinka',f=classicFoxParty.foxes[ownerId],ally=heroes.find(z=>z!==h&&z.team===h.team);
  time+=35;renderClock=time;h.walk=0;h.petBattleXP=54;h.petBattleLevel=6;h.hp=h.max-75;h.companionSpecies=s;
  Object.assign(pet,{x:h.x,y:h.y+27,summoned:true,flameReadyAt:0,angle:0,attackUntil:0,speed:0,shelterJump:false,summonTime:time-3});
  Object.assign(f,{species:s,visible:true,x:pet.x,y:pet.y,speed:0,state:'follow'});
  const start=h.hp,ahp=ally.hp;act('petUlt');const below=h.hp===start;h.petBattleXP=72;h.petBattleLevel=7;act('petUlt');const after=h.hp;act('petUlt');const cooldown=h.hp===after;
  const getRig=()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(sc=>sc.getTransformNodeByName('custom-hero-1')).transformNodes.find(n=>n.name==='companion-'+s&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3);
  for(let k=0;k<90&&!getRig();k++){draw();await new Promise(r=>setTimeout(r,30))}
  let scale=[];for(let lv=1;lv<=7;lv++){h.petBattleLevel=lv;draw();const r=getRig();if(r)scale.push(r.scaling.asArray())}
  const pose=modernRenderer.info().partyFoxStats?.companions?.find(x=>x.id==='fox-1')?.clip;const result={below,healed:after-start,cooldown,allyUnhurt:ally.hp===ahp,scale,pose,fx:pet.healPoseUntil>time,rig:modernRenderer.info().partyFoxStats};
  const q=nearestFree({x:h.x+52,y:h.y+27},heroRadius(ally));Object.assign(ally,q,{hp:Math.round(ally.max*.55),revealUntil:time+100,spawnEnd:0,walk:0,petBattleXP:72,petBattleLevel:7,aiHeal:false,petStunUntil:0,companionSpecies:s,aiPlan:null});const af=classicFoxParty.foxes[heroStyle(ally)],w=nearestFree({x:q.x+17,y:q.y},10);Object.assign(af,w,{species:s,visible:true,ownerAlive:true,state:'follow',pose:null,speed:0,attack:false,terminal:false,flameReadyAt:0,botThink:0,botBite:null,summoned:true,attackUntil:0});
  const bhp=ally.hp;stepBotPet(ally,af);const bh2=ally.hp;stepBotPet(ally,af);
  result.bot={heal:bh2-bhp,cd:ally.hp===bh2,pose:af.healPoseUntil>time,range:D(ally,af)};
  return result;
 });
 console.log('HEAL',JSON.stringify(cast));assert.ok(cast.below&&cast.healed===30&&cast.cooldown&&cast.allyUnhurt&&cast.fx);assert.equal(cast.pose,'greet');assert.equal(cast.scale.length,7);assert.ok(cast.scale.every(v=>JSON.stringify(v)===JSON.stringify(cast.scale[0])));assert.equal(cast.bot.heal,30);assert.ok(cast.bot.cd&&cast.bot.pose);assert.deepEqual(errors,[]);console.log('PASS actual owner and bot Frost Balm, visual cast, contact and scale');
 }
 {
 const cast=await page.evaluate(async()=>{
  const h=player,s='volchok',f=classicFoxParty.foxes[heroStyle(h)],ally=heroes.find(z=>z!==h&&z.team===h.team);
  const c=camps.find(z=>z.kind==='camp'&&z.species!=='scarab'),p0=nearestFree({x:h.x+27,y:h.y+20},10);
  time+=35;renderClock=time;h.walk=0;h.petBattleXP=54;h.petBattleLevel=6;h.hp=h.max;h.companionSpecies=s;
  Object.assign(pet,p0,{summoned:true,flameReadyAt:0,angle:0,attackUntil:0,speed:0,shelterJump:false,summonTime:time-3});
  Object.assign(f,{species:s,visible:true,x:pet.x,y:pet.y,speed:0,state:'follow'});
  Object.assign(c,{x:pet.x+12,y:pet.y,hp:1000,max:1000,shield:0});
  if(!lineClear(h,c)||!lineClear(pet,c))throw Error('test camp obstructed');
  hit(h,c,20,h);const base=1000-c.hp;c.hp=1000;
  act('petUlt');const below=!(h.petHuntUntil>time);h.petBattleXP=72;h.petBattleLevel=7;act('petUlt');const buff=h.petHuntUntil-time;hit(h,c,20,h);const boosted=1000-c.hp;const cd=pet.flameReadyAt;act('petUlt');const cooldown=pet.flameReadyAt===cd;
  const getRig=()=>BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(sc=>sc.getTransformNodeByName('custom-hero-1')).transformNodes.find(n=>n.name==='companion-'+s&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3);
  for(let k=0;k<90&&!getRig();k++){draw();await new Promise(r=>setTimeout(r,30))}
  let scale=[];for(let lv=1;lv<=7;lv++){h.petBattleLevel=lv;draw();const r=getRig();if(r)scale.push(r.scaling.asArray())}
  const pose=modernRenderer.info().partyFoxStats?.companions?.find(x=>x.id==='fox-1')?.clip;
  const result={below,buff,base,boosted,cooldown,scale,pose,fx:pet.huntPoseUntil>time};
  const q=nearestFree({x:h.x+52,y:h.y+27},heroRadius(ally));Object.assign(ally,q,{hp:ally.max,revealUntil:time+100,spawnEnd:0,walk:0,petBattleXP:72,petBattleLevel:7,aiHeal:false,petStunUntil:0,companionSpecies:s,aiPlan:{type:'fight',target:c}});
  const af=classicFoxParty.foxes[heroStyle(ally)],w=nearestFree({x:q.x+17,y:q.y},10);Object.assign(af,w,{species:s,visible:true,ownerAlive:true,state:'follow',pose:null,speed:0,attack:false,terminal:false,flameReadyAt:0,botThink:0,botBite:null,summoned:true,attackUntil:0});
  Object.assign(c,{x:af.x+18,y:af.y,hp:1000});if(!lineClear(ally,c)||!lineClear(af,c))throw Error('bot camp obstructed');
  stepBotPet(ally,af);result.bot={hunt:ally.petHuntUntil-time,cd:af.flameReadyAt-time,pose:af.huntPoseUntil>time,range:D(ally,af)};
  return result;
 });
 console.log('HUNT',JSON.stringify(cast));assert.ok(cast.below&&cast.buff===4&&cast.cooldown&&cast.fx);assert.ok(Math.abs(cast.boosted/cast.base-1.12)<1e-5);assert.equal(cast.pose,'howl');assert.equal(cast.scale.length,7);assert.ok(cast.scale.every(v=>JSON.stringify(v)===JSON.stringify(cast.scale[0])));assert.equal(cast.bot.hunt,4);assert.equal(cast.bot.cd,32);assert.ok(cast.bot.pose);assert.deepEqual(errors,[]);console.log('PASS actual owner and bot Hunting Call, visual cast, contact and scale');
 }
 {
 const ability=await page.evaluate(async()=>{
  let h=player,team=h.team,enemy=heroes.find(z=>z.team!==team),ally=heroes.find(z=>z!==h&&z.team===team);h.companionSpecies='persik';ally.companionSpecies='persik';
  const start={x:h.x,y:h.y},choose=(origin,range)=>{for(let i=0;i<40;i++){const a=i*Math.PI/20,q={x:origin.x+Math.cos(a)*range,y:origin.y+Math.sin(a)*range};if(free(q.x,q.y,heroRadius(enemy))&&!inCover(q)&&lineClear(origin,q))return q}throw Error('no legal visible target')};
  time+=35;renderClock=time;Object.assign(pet,{x:start.x,y:start.y+27,summoned:true,flameReadyAt:0,angle:0,attackUntil:0,summonTime:time-3});
  Object.assign(h,{petBattleXP:54,petBattleLevel:6,hp:h.max});Object.assign(enemy,choose(pet,80),{hp:enemy.max,spawnEnd:0,revealUntil:time+20,shield:0,petFrostUntil:0,petSlowUntil:0});Object.assign(ally,choose(pet,45),{hp:ally.max,spawnEnd:0,revealUntil:time+20});const ahp=ally.hp,ehp=enemy.hp;
  act('petUlt');const below=enemy.hp===ehp;Object.assign(h,{petBattleXP:72,petBattleLevel:7});act('petUlt');const after=enemy.hp,angle=pet.angle,expectedAngle=Math.atan2(enemy.y-pet.y,enemy.x-pet.x);act('petUlt');const cooldown=enemy.hp===after;
  let scale=[];const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));
  for(let i=0;i<90;i++){draw();await new Promise(r=>setTimeout(r,30));if(scene.transformNodes.some(n=>n.name==='companion-persik'&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3))break;}
  for(let lv=1;lv<=7;lv++){h.petBattleLevel=lv;draw();const root=scene.transformNodes.find(n=>n.name==='companion-persik'&&n.isEnabled()&&Math.hypot(n.position.x-pet.x,n.position.z-pet.y)<3);if(root)scale.push(root.scaling.asArray());}
  const ownerResult={range:D(pet,enemy),below,damage:ehp-after,cooldown,allyUnhurt:ally.hp===ahp,angle:Math.abs(angle-expectedAngle),scale};
  const bot=ally,f=classicFoxParty.foxes[heroStyle(bot)];
  let botPos=nearestFree({x:start.x+40,y:start.y-58},heroRadius(bot));Object.assign(bot,botPos,{hp:bot.max,spawnEnd:0,revealUntil:time+100,petBattleXP:72,petBattleLevel:7,aiHeal:false,petStunUntil:0});
  Object.assign(f,{species:'persik',x:bot.x,y:bot.y+25,visible:true,ownerAlive:true,state:'follow',pose:null,speed:0,attack:false,terminal:false,flameReadyAt:0,botThink:0,botBite:null,summoned:true,attackUntil:0});
  Object.assign(enemy,choose(f,90),{hp:enemy.max,spawnEnd:0,revealUntil:time+100,shield:0});bot.aiPlan={type:'fight',target:enemy};
  for(const z of heroes)if(z.team!==team&&z!==enemy)z.hp=0;
  const bhp=enemy.hp;stepBotPet(bot,f);const hit=enemy.hp;const botAngle=Math.abs(f.angle-Math.atan2(enemy.y-f.y,enemy.x-f.x));stepBotPet(bot,f);
  return {owner:ownerResult,bot:{damage:bhp-hit,cooldown:enemy.hp===hit,attacking:f.attackUntil>time,angle:botAngle}};
 });
 console.log('PERSIK ABILITY',JSON.stringify(ability));
 assert.ok(ability.owner.below&&ability.owner.damage===24&&ability.owner.cooldown&&ability.owner.allyUnhurt&&ability.owner.angle<.01);
 assert.equal(ability.owner.scale.length,7);assert.ok(ability.owner.scale.every(x=>JSON.stringify(x)===JSON.stringify(ability.owner.scale[0])));
 assert.ok(ability.bot.damage===24&&ability.bot.cooldown&&ability.bot.attacking&&ability.bot.angle<.01,JSON.stringify(ability.bot));
 assert.deepEqual(errors,[]);
 }
 await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
