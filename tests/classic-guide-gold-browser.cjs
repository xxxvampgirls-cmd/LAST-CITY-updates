const {chromium}=require('playwright-core'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 if(process.env.CLASSIC_VENDOR_DIR)await p.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 if(process.env.GUIDE_INDEX_OVERRIDE)await p.route('https://last-city-arena.onrender.com/?v=guide-gold1*',r=>r.fulfill({path:path.resolve(process.env.GUIDE_INDEX_OVERRIDE),contentType:'text/html; charset=utf-8'}));
 await p.goto('https://last-city-arena.onrender.com/?v=guide-gold1&quality=low&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
 await p.waitForFunction(()=>typeof begin==='function'&&!!document.querySelector('.lc-roster-strip'));
 await p.locator('#lobby [data-action="guide"]:visible').first().tap();
 await p.waitForFunction(()=>inMatch&&!assetLoading&&active3D&&modernRenderer?.info().riggedHeroes===10&&time>.2&&!$('lcGuide').hidden,null,{timeout:120000});
 const out=await p.evaluate(()=>{
   guide.emit('move',{distance:20});guide.emit('move',{distance:20});guide.emit('move',{distance:20});guide.emit('attack');guide.emit('ability');
   bot=()=>{};minions.length=0;pendingHits.length=0;for(const camp of camps){camp.hp=0;camp.resp=time+100;}
   const rows=[];
   for(const hero of [0,5]){
    if(!devSwitchHero(hero,true))throw new Error('could not switch test hero '+hero);
    const lane=paths[player.lane??1]||paths[1],backward=!!side;
    Object.assign(player,along(lane,backward?.46:.54));cam.x=player.x;cam.y=player.y;
    loot.length=0;guideAimAt=-1;placeGuideTarget(true);
    const base={hero,stage:guide.state.stage,label:guideAim.label,gap:(closestF(guideAim.at,lane)-closestF(player,lane))*(backward?-1:1)*pathlen(lane)};
    loot.push({x:player.x+20,y:player.y,born:time-1,claimed:false});guideAimAt=-1;placeGuideTarget(true);
    rows.push({...base,coin:guideAim.label});
   }
   return rows;
 });
 console.log(JSON.stringify({out,errors}));
 assert.deepEqual(errors,[]);
 assert.equal(out.length,2);
 for(const row of out){assert.equal(row.stage,'gold');assert.equal(row.coin,'Золото');assert.ok(row.gap>28,'gold fallback points backwards: '+JSON.stringify(row));assert.equal(row.label,'К башне по линии');}
 console.log('PASS gold guide fallback and coin priority');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
