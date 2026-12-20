const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const origin=process.env.TEST_CLASSIC_URL||'https://last-city-arena.onrender.com', cases=(process.argv[2]||'0:0:137').split(',').map(x=>x.split(':').map(Number));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
 try{
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1280,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Object.defineProperty(performance,'now',{value:()=>0});let seed=137;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
 if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 if(process.env.PRODUCTION_TICK)await page.addInitScript(()=>{globalThis.CLASSIC_AUDIT_PRODUCTION_TICK=true});
 if(process.env.BOSS_RANGE_PREVIEW)await page.route(u=>u.origin===origin&&u.pathname==='/',r=>r.fulfill({path:path.resolve(process.env.BOSS_RANGE_PREVIEW),contentType:'text/html; charset=utf-8'}));
 const res=await page.goto(origin+'/?v=boss-melee1&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
 const response=await res.body(), hash=crypto.createHash('sha1').update('blob '+response.length+'\0').update(response).digest('hex');console.log('LIVE_HTML',hash);
 if(process.env.EXPECT_INDEX)assert.equal(hash,process.env.EXPECT_INDEX,'tested bytes differ from expected commit');
 await page.waitForFunction(()=> typeof update==='function'&&typeof bot==='function'&&typeof window.ClassicHeroDrive?.reset==='function'&&!!document.querySelector('#lobby button'),null,{timeout:35000});

 const rows=await page.evaluate(()=>{
  const rows=[];
  for(const map of [0,1,2,3,4])for(const kind of ['lord','guardian'])for(const [family,sample] of [['bot',0],['bot',1],['bot',2],['bot',3],['human',0],['ranged-control',0]]){
   selected=family==='human'?1:0;mapPick=map;want3D=false;soundOn=false;begin('classic',1,false,true);devBots=true;
   const z=bosses.find(o=>o.kind===kind),h=heroes[family==='ranged-control'?3:1],ally=heroes[2];
   const spots=(r)=>Array.from({length:32},(_,i)=>i*Math.PI/16).map(a=>({x:z.x+Math.cos(a)*r,y:z.y+Math.sin(a)*r})).filter(p=>free(p.x,p.y,heroRadius(h))&&lineClear(z,p)&&!crossesWater(z,p));
   // Only this boss and two allies participate. Spawn/health finish exactly as in the game.
   for(const q of heroes)if(q!==h&&q!==ally){q.hp=0;q.resp=999}
   for(const b of camps.concat(bosses))if(b!==z){b.hp=0;ClassicLivingRespawn.arm(b,0,999)}
   const open=spots(family==='human'?74:95);
   {
    const at=open[Math.floor(sample*open.length/4)];
    if(!at)throw Error('No clear fixture approach at '+map+'/'+kind+'/'+sample);
    Object.assign(h,at);
    const q=spots(145).find(p=>D(h,p)>50);
    if(!q)throw Error('No supporting ally position');
    Object.assign(ally,q);
   }
   time=z.resp-.01;nextWave=999;update(1/60);
   const hp=z.hp, first={distance:D(h,z),hp,kind:z.kind};let min=D(h,z),targetCalls=0,queued=0, contacts=0,playerLegal=null;
   const originalAttack=attack;
   attack=function(a,b,...params){const pending=pendingHits.length, r=originalAttack(a,b,...params);if(a===h&&b===z){contacts++;queued+=pendingHits.length-pending}return r;};
   try{
    const end=time+2.25;
    if(family==='human'){playerLegal=D(player,z)<=basicAttackRange(player,z)&&targetLegal(z);act('hit');}
    while(time<end){
     if(family!=='human')bot(h,1/60);
     if(h.aiPlan?.target===z)targetCalls++;
     min=Math.min(min,D(h,z));update(1/60);
    }
   }finally{attack=originalAttack;}
   rows.push({map,sample,kind,family,name:h.spec.name,range:h.spec.range,aiGate:+(h.spec.range*.82).toFixed(2),first,min:+min.toFixed(4),end:+D(h,z).toFixed(4),hpDrop:hp-z.hp,targetCalls,queued,contacts,playerLegal,finalHp:h.hp,finalPlan:h.aiPlan?.type});
  }
  return rows;
 });
 console.log(JSON.stringify(rows,null,1));
 assert.deepEqual(errors,[]);
 assert.equal(rows.length,60);
 for(const r of rows){
  if(r.family==='bot')assert.ok(r.targetCalls>30&&r.min>=71.9&&r.queued>0&&r.hpDrop>0,JSON.stringify(r));
  if(r.family==='human')assert.ok(r.playerLegal&&r.queued>0&&r.hpDrop>0,JSON.stringify(r));
  if(r.family==='ranged-control')assert.ok(r.queued>0&&r.hpDrop>0,JSON.stringify(r));
 }
 console.log('PASS short-range Ninja bot hits Lord and Guardian from outside solid collision');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
