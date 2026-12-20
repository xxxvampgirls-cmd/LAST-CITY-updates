const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(process.env.CLASSIC_VENDOR_DIR)await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 if(process.env.GUIDE_INDEX_OVERRIDE)await p.route('https://last-city-arena.onrender.com/?v=guide-tower1*',r=>r.fulfill({path:path.resolve(process.env.GUIDE_INDEX_OVERRIDE),contentType:'text/html; charset=utf-8'}));
 await p.goto('https://last-city-arena.onrender.com/?v=guide-tower1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
 await p.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
 await p.locator('#lobby [data-action="guide"]:visible').first().tap();
 await p.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>.2&&!$('lcGuide').hidden,null,{timeout:120000});

 const info=await p.evaluate(()=>{
   guide.emit('move',{distance:20});guide.emit('move',{distance:20});guide.emit('move',{distance:20});guide.emit('attack');guide.emit('ability');guide.emit('gold');
   bot=()=>{};pendingHits.length=0;nextWave=time+80;minions.length=0;wave();
   const tower=towers.find(t=>t.team!==side&&t.lane===1&&!towerProtected(t));
   const a=minions.find(m=>m.team===side), e=minions.find(m=>m.team!==side);
   if(!tower||!a||!e)throw Error('fixture waves unavailable');
   minions.splice(0,minions.length,a,e);
   const candidates=Array.from({length:24},(_,i)=>{const k=i*Math.PI/12;return{x:tower.x+88*Math.cos(k),y:tower.y+88*Math.sin(k)}});
   const start=candidates.find(p=>free(p.x,p.y,heroRadius(player))&&lineClear(p,tower)&&Math.hypot(p.x-tower.x,p.y-tower.y)>0);
   if(!start)throw Error('could not stand near exposed tower');
   for(const h of heroes)if(h!==player){h.hp=0;h.resp=time+100}
   const ux=(tower.x-start.x)/88,uy=(tower.y-start.y)/88;
   Object.assign(player,start,{cd:0,motionUntil:0,recoilUntil:0,hp:player.max,dashMotion:null,strikeEnd:0,castUntil:0});
   Object.assign(a,{x:start.x+40*ux,y:start.y+40*uy,hp:2000,max:2000,cd:time+100});
   Object.assign(e,{x:start.x+27*ux,y:start.y+27*uy,hp:2000,max:2000,cd:time+100});
   for(const t of towers)t.cd=time+120;
   cam.x=player.x;cam.y=player.y;
   window.towerProbe={tower,a,e};
   guideAimAt=-1;placeGuideTarget(true);
   return {step:guide.state.stage,label:guideAim.label,towerHp:tower.hp,marked:guideAim.at===tower,mode:targetPref,copy:$('lcGuideText').textContent};
 });
 console.log('before',JSON.stringify(info));
 assert.equal(info.step,'tower');assert.equal(info.mode,'auto');
 const attack=p.locator('#stage [data-skill="hit"]:visible').first(), mode=p.locator('#targetMode');
 if(process.env.TOWER_SCREENSHOT)await p.screenshot({path:process.env.TOWER_SCREENSHOT});
 await attack.tap();
 const auto=await p.evaluate(()=>({picked:lockedTarget?.kind,team:lockedTarget?.team,towerHp:window.towerProbe.tower.hp,step:guide.state.stage}));
 console.log('auto',JSON.stringify(auto));assert.equal(auto.picked,'minion');assert.equal(auto.step,'tower');
 await p.evaluate(()=>{clearAttack();pendingHits.length=0;player.cd=0;player.motionUntil=0;player.recoilUntil=0;});
 await mode.tap();await mode.tap();
 const switched=await p.evaluate(()=>({pref:targetPref,copy:$('lcGuideText').textContent}));
 console.log('mode',JSON.stringify(switched));assert.equal(switched.pref,'tower');
 await attack.tap();await p.waitForFunction(()=>guide.state.status==='completed',null,{timeout:25000});
 const finish=await p.evaluate(()=>({towerHp:window.towerProbe.tower.hp,status:guide.state.status,enemyMinion:window.towerProbe.e.hp}));
 console.log('finish',JSON.stringify(finish));assert.ok(finish.towerHp<info.towerHp);assert.deepEqual(errors,[]);
 assert.match(info.copy,/«Цель: башня»/,'new player was not told how to select the tower');
 console.log('PASS tower tutorial target selection');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
