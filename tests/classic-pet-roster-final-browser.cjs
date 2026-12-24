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

 const variants=['volchok','hohotala','persik','rychka','saharok'];const results=[];
 for(let j=0;j<variants.length;j++){
 const species=variants[j],t=140+j*30;
 await page.evaluate(({species,t})=>{const h=player,f=classicFoxParty.foxes[heroStyle(h)];h.companionSpecies=species;Object.assign(f,{species,x:h.x,y:h.y+27,visible:true,state:'sit',speed:0,moving:false,shelter:null,shelterAlpha:1,shelterLift:0,shelterJump:false,pose:null,poseAge:0,attack:false,summon:false,terminal:false,coinGoal:null,social:null});ownerMomentState=ClassicBushLife.createOwnerMoment();bushLifeState=ClassicBushLife.create();time=t;renderClock=time;h.walk=t+100;draw()},{species,t});
 await page.waitForFunction(species=>modernRenderer.info().partyFoxStats?.companions?.some(c=>c.id==='fox-1'&&c.species===species)&&modernRenderer.info().partyFoxStats?.animated>0,species,{timeout:45000});
 const result=await page.evaluate(({species,t})=>{
 const B=BABYLON,scene=B.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1')),h=player,f=classicFoxParty.foxes[heroStyle(h)];
 const root=scene.transformNodes.find(n=>n.name==='companion-'+species&&n.isEnabled()&&Math.hypot(n.position.x-f.x,n.position.z-f.y)<3);if(!root)throw Error('missing '+species);
 const inspect=()=>{let min=Infinity,max=-Infinity;const meshes=[];for(const m of root.getChildMeshes()){if(!m.skeleton||!m.isEnabled()||!m.getTotalVertices())continue;const p=m.getPositionData(true,true),mat=m.computeWorldMatrix(true),v=new B.Vector3;for(let i=0;i<p.length;i+=3){B.Vector3.TransformCoordinatesFromFloatsToRef(p[i],p[i+1],p[i+2],mat,v);const y=v.y-modernRenderer.height(v.x,v.z);min=Math.min(min,y);max=Math.max(max,y)}meshes.push(m.name)}return{min,max,meshes,clip:modernRenderer.info().partyFoxStats.companions.find(c=>c.id==='fox-1')?.clip}};
 const rows=[];let tt=t;
 for(const [state,speed,frames] of [['walk',42,24],['run',112,24],['attack',0,24]]){
 Object.assign(f,{state,speed,moving:speed>0,walk:speed>0,attack:false});pet.summoned=false;
 if(state==='attack'){devFoxClip='attack'}else devFoxClip=null;
 const samples=[];
 for(let k=0;k<frames;k++){tt+=1/30;time=tt;renderClock=tt;f.x=h.x+Math.min(65,k*speed/30);f.y=h.y+27;draw();scene.render();samples.push(inspect())}
 rows.push({state,samples});
 }
 devFoxClip=null;return {species,rows}
 },{species,t});results.push(result);console.log('PET',species,JSON.stringify(result.rows.map(r=>({state:r.state,min:Math.min(...r.samples.map(v=>v.min)),max:Math.max(...r.samples.map(v=>v.max)),clips:[...new Set(r.samples.map(v=>v.clip))]}))));if(process.env.PET_CONTACT_SHOTS){fs.mkdirSync(process.env.PET_CONTACT_SHOTS,{recursive:true});fs.writeFileSync(path.join(process.env.PET_CONTACT_SHOTS,'pet-runtime.json'),JSON.stringify(results));await page.screenshot({path:path.join(process.env.PET_CONTACT_SHOTS,species+'-attack.png')})}
 }
 assert.deepEqual(errors,[]);assert.ok(results.every(r=>r.rows.every(row=>row.samples.every(v=>Number.isFinite(v.min)&&v.min>=-.75&&v.clip===row.state&&v.meshes.length>0))), 'Paw geometry penetrates ground');console.log('PET CONTACT AUDIT DONE');

 const cast=await page.evaluate(async ()=>{
 const h=player, f=classicFoxParty.foxes[heroStyle(h)],ally=heroes.find(z=>z!==h&&z.team===h.team),enemy=heroes.find(z=>z.team===1-h.team),other=heroes.find(z=>z!==enemy&&z.team===enemy.team);
 const camp=camps.find(z=>z.kind==='camp'), rows=[];
 const center={x:h.x,y:h.y};const position=(u,dx,dy)=>Object.assign(u,nearestFree({x:center.x+dx,y:center.y+dy},u.kind==='camp'?12:heroRadius(u)),{hp:u.max,shield:0,petBattleXP:72,petBattleLevel:7,petHuntUntil:0,petHasteUntil:0,petWeakenUntil:0,petStunUntil:0,petSlowUntil:0,petFrostUntil:0,revealUntil:1e6,spawnEnd:0,walk:0,aiHeal:false,castUntil:0,strikeEnd:0});
 const setup=(species,owner,t)=>{
 time=t;renderClock=time;duelSession=null;pendingHits=[];devGod=false;for(const u of heroes)Object.assign(u,{x:100,y:100,revealUntil:1e6});
 position(h,0,0);position(ally,25,35);position(enemy,56,0);position(other,72,16);position(camp,50,-32);
 if(owner!==h){position(enemy,owner.x-center.x+27,owner.y-center.y+17);position(other,owner.x-center.x+52,owner.y-center.y+10);position(camp,owner.x-center.x+40,owner.y-center.y-15);}
 for(const u of heroes)ClassicTeamCombo.clear(u);
 owner.companionSpecies=species;owner.petBattleLevel=7;owner.petBattleXP=72;
 const p=owner===h?pet:classicFoxParty.foxes[heroStyle(owner)],pos=nearestFree({x:owner.x+12,y:owner.y+18},10);
 Object.assign(p,pos,{species,visible:true,ownerAlive:true,summoned:true,flameReadyAt:0,angle:0,attackUntil:0,botThink:0,botBite:null,speed:0,state:'follow',shelterJump:false,summonTime:t-3});
 if(owner===h)Object.assign(f,{species,x:p.x,y:p.y,visible:true,state:'follow',speed:0});
 owner.aiPlan={type:'fight',target:species==='volchok'?camp:enemy};return p;
 };
 const snapshot=(species,owner,p)=>({cd:p.flameReadyAt,ownerHunt:owner.petHuntUntil,haste:owner.petHasteUntil,
    allyHaste:(owner===h?ally:h).petHasteUntil,enemyWeak:enemy.petWeakenUntil,otherWeak:other.petWeakenUntil,
    enemyHP:enemy.hp,otherHP:other.hp,enemyStun:enemy.petStunUntil,allyHP:(owner===h?ally:h).hp,interrupt:!pendingHits.some(x=>x.a===enemy)});
 for(const [i,species] of ['volchok','hohotala','persik','rychka','saharok'].entries()){
 const t=500+i*100,p=setup(species,h,t),hp=enemy.hp,hp2=other.hp,ahp=ally.hp;
 if(species==='rychka'){enemy.castUntil=time+.5;enemy.strikeEnd=time+.5;pendingHits.push({a:enemy,b:h,at:time+.4,amount:99,range:150});}
 h.petBattleLevel=6;act('petUlt');const below=p.flameReadyAt===0&&enemy.hp===hp;
 h.petBattleLevel=7;act('petUlt');const after=snapshot(species,h,p);act('petUlt');const same=JSON.stringify(snapshot(species,h,p))===JSON.stringify(after);
 let actualMultiplier=null;
 if(species==='volchok'){const before=camp.hp;hit(h,camp,20,h);actualMultiplier=before-camp.hp;camp.hp=before;h.petHuntUntil=0;hit(h,camp,20,h);actualMultiplier/=before-camp.hp;}
 if(species==='hohotala'){let before=h.hp;hit(enemy,h,20,enemy);const weak=before-h.hp;h.hp=before;enemy.petWeakenUntil=0;hit(enemy,h,20,enemy);actualMultiplier=weak/(before-h.hp);}
 const pose=()=>modernRenderer.info().partyFoxStats.companions.find(c=>c.id==='fox-'+heroStyle(h));
 const scene=BABYLON.EngineStore.Instances.flatMap(e=>e.scenes).find(s=>s.getTransformNodeByName('custom-hero-1'));
 const root=()=>scene.transformNodes.find(n=>n.name==='companion-'+species&&n.isEnabled()&&Math.hypot(n.position.x-p.x,n.position.z-p.y)<3);
 for(let k=0;k<90&&!root();k++){draw();await new Promise(r=>setTimeout(r,30))}
 const scale=[];for(let lv=1;lv<=7;lv++){h.petBattleLevel=lv;draw();if(root())scale.push(root().scaling.asArray())}
 const q=setup(species,ally,t+20);if(species==='rychka'){enemy.castUntil=time+.5;enemy.strikeEnd=time+.5;pendingHits.push({a:enemy,b:ally,at:time+.4,amount:99,range:150});}
 const bHP=enemy.hp,bHP2=other.hp,bAllyHP=h.hp;stepBotPet(ally,q);const bot=snapshot(species,ally,q);
 rows.push({species,t,below,same,after,damage:hp-after.enemyHP,otherDamage:hp2-after.otherHP,allySafe:ahp===after.allyHP,actualMultiplier,scale,bot,botDamage:bHP-bot.enemyHP,botOtherDamage:bHP2-bot.otherHP,botAllySafe:bAllyHP===bot.allyHP});
 }
 return rows;
 });
 for(const r of cast){console.log('SKILL',JSON.stringify(r));assert.ok(r.below&&r.same&&r.allySafe&&r.botAllySafe,r.species);assert.equal(r.scale.length,7);assert.ok(r.scale.every(v=>JSON.stringify(v)===JSON.stringify(r.scale[0])));assert.ok(r.after.cd>r.t&&r.bot.cd>r.t+20,r.species+' no cast');
 if(r.species==='volchok'){assert.ok(r.after.ownerHunt>r.t&&r.bot.ownerHunt>r.t+20);assert.ok(Math.abs(r.actualMultiplier-1.12)<.005,r.actualMultiplier);}
 if(r.species==='hohotala'){assert.ok(r.after.enemyWeak>r.t&&r.after.otherWeak>r.t&&r.bot.enemyWeak>r.t+20);assert.equal(r.damage,0);assert.ok(Math.abs(r.actualMultiplier-.88)<.005,r.actualMultiplier);}
 if(r.species==='persik'){assert.equal(r.damage,24);assert.equal(r.otherDamage,24);assert.equal(r.botDamage,24);assert.equal(r.botOtherDamage,24);}
 if(r.species==='rychka'){assert.ok(r.after.enemyStun>r.t&&r.after.interrupt&&r.bot.enemyStun>r.t+20&&r.bot.interrupt);assert.equal(r.damage,0);}
 if(r.species==='saharok'){assert.ok(r.after.haste>r.t&&r.after.allyHaste>r.t&&r.bot.haste>r.t+20&&r.bot.allyHaste>r.t+20);}
 }
 assert.deepEqual(errors,[]);console.log('PASS five actual owner and bot skills, real skinned contact, scale and cooldowns');await page.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
