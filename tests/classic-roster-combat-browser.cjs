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
 if(process.env.CLASSIC_GAMEPLAY_PREVIEW)await page.route(u=>u.origin===origin&&u.pathname==='/',r=>r.fulfill({path:path.resolve(process.env.CLASSIC_GAMEPLAY_PREVIEW),contentType:'text/html; charset=utf-8'}));
 const res=await page.goto(origin+'/?v=gameplay-172-1&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
 const response=await res.body(), hash=crypto.createHash('sha1').update('blob '+response.length+'\0').update(response).digest('hex');console.log('LIVE_HTML',hash);
 if(process.env.EXPECT_INDEX)assert.equal(hash,process.env.EXPECT_INDEX,'tested bytes differ from expected commit');
 await page.waitForFunction(()=> typeof update==='function'&&typeof bot==='function'&&typeof window.ClassicHeroDrive?.reset==='function'&&!!document.querySelector('#lobby button'),null,{timeout:35000});

 const rows=await page.evaluate(()=>{
  const rows=[];const fix=(v)=>+v.toFixed(5);
  for(let id=0;id<10;id++){
   selected=id;mapPick=1;want3D=false;soundOn=false;begin('classic',1,false,true);
   const h=player,u=ULTIMATES[id],friends=heroes.filter(x=>x!==h&&x.team===h.team),[ally,unshielded]=friends;
   let loc;outer:for(let i=15;i<85;i+=5)for(const lane of paths){
    const q=along(lane,i/100);
    for(const sign of [+1,-1]){const fx=(dist)=>({x:q.x+dist*sign,y:q.y});if(free(q.x,q.y,heroRadius(h))&&[h.spec.range+1,u.r+1].every(d=>free(fx(d).x,fx(d).y)&&lineClear(q,fx(d)))){loc={q,sign,fx};break outer}}
   }
   if(!loc)throw Error('no clear corridor for '+id);
   const {q,sign,fx}=loc;
   Object.assign(h,q,{cd:0,combo:0,comboAt:-999,buff:0,ult:0,shield:0,angle:sign>0?0:Math.PI});
   Object.assign(ally,fx(-40),{shield:0});Object.assign(unshielded,fx(-62),{shield:0});
   const near=obj(fx(h.spec.range-1),'camp',2,1500),out=obj(fx(h.spec.range+1),'camp',2,1500);
   time=1;lockedTarget=out;act('hit');const outside=pendingHits.filter(x=>x.a===h&&x.b===out).length;
   clearAttack();lockedTarget=near;act('hit');const b=pendingHits.find(x=>x.a===h&&x.b===near);const expected=damageForPlayer();
   if(!b)throw Error('no basic damage scheduled '+id);
   time=b.at;resolveHits();const actual=near.max-near.hp;
   const low=obj(fx(u.r-1),'camp',2,1500),high=obj(fx(u.r+1),'camp',2,1500),behind=obj(fx(1-u.r),'camp',2,1500);
   time=2;h.ult=0;h.shield=0;ally.shield=time+6;h.angle=sign>0?0:Math.PI;pendingHits.length=0;
   const before=time;
   const cast=heroUltimate(h,[low,high,behind]);const when=pendingHits.find(x=>x.a===h&&x.b===low);
   if(!when)throw Error('no ultimate damage scheduled '+id);
   const cv={range:u.r,level:h.lv,configured:u.damage,expected:u.damage+(h.lv-1)*3,delay:fix(when.at-time),cooldown:fix(h.ult-time),ownShield:fix(Math.max(0,h.shield-time)),configuredShield:u.shield??0,allyShield:fix(ally.shield-time),normalAlly:fix(Math.max(0,unshielded.shield-time)),team:u.team??false,highQueued:pendingHits.some(x=>x.b===high),behindQueued:pendingHits.some(x=>x.b===behind),cone:u.cone??false,blockedRepeat:!heroUltimate(h,[low,high,behind])};
   time=when.at;resolveHits();
   rows.push({id,hero:h.spec.name,basic:{range:h.spec.range,outside,expected,actual},ult:{name:u.name,cast,...cv,actual:low.max-low.hp}});
  }
  return rows;
 });
 for(const r of rows)console.log(JSON.stringify(r));
 assert.deepEqual(errors,[]);
 assert.equal(rows.length,10);
 for(const r of rows){
  assert.equal(r.basic.outside,0,JSON.stringify(r));
  assert.equal(r.basic.actual,r.basic.expected,JSON.stringify(r));
  assert.equal(r.ult.highQueued,false,JSON.stringify(r));assert.equal(r.ult.cast,true);assert.equal(r.ult.cooldown,16);
  assert.equal(r.ult.blockedRepeat,true);assert.equal(r.ult.actual,r.ult.expected,JSON.stringify(r));
  if(r.ult.cone)assert.equal(r.ult.behindQueued,false,JSON.stringify(r));
 }
 console.log('PASS ten roster basic/ultimate range, damage, cone and cooldown checks');
 const shields=rows.filter(r=>r.ult.team);
 assert.deepEqual(shields.map(x=>x.id),[2,7]);
 for(const r of shields){
  assert.equal(r.ult.ownShield,4,JSON.stringify(r));assert.equal(r.ult.allyShield,6,JSON.stringify(r));assert.equal(r.ult.normalAlly,2.5,JSON.stringify(r));
 }
 console.log('PASS four-second caster shield, 2.5-second ally shield, existing 6-second shield retained');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
