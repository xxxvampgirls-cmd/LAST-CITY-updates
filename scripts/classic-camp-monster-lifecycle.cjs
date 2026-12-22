/* Classic gameplay QA only. No public runtime changes.
 * Uses the existing Classic fixed-step browser audit and Playwright.
 * Live/default: node scripts/classic-fast-auto-qa.cjs 4:0:137
 * Candidate: QA_ORIGIN=http://127.0.0.1:8000 EXPECT_INDEX=<git-blob> node scripts/classic-fast-auto-qa.cjs 4:0:137
 * Pace equivalence: QA_SPEEDS=1,3,8,15,30 QA_SECONDS=45 QA_SCENARIO=pet-scout
 * Case = map:team:seed. Caps below 2400 allow a bounded probe; default requires natural victory.
 * Multipliers batch fixed ticks, they do not promise wall-clock pacing. Reports actual speed.
 * Optional CHROMIUM path, PET species and CLASSIC_VENDOR_DIR. Fresh page per comparison.
 */
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const origin=process.env.QA_ORIGIN||'https://last-city-arena.onrender.com', cases=(process.argv[2]||'0:0:137').split(',').map(x=>x.split(':').map(Number));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
 try{
 const speeds=(process.env.QA_SPEEDS||'30').split(',').map(Number);
 assert.ok(speeds.every(n=>[1,3,8,15,30].includes(n)));
 const maxSeconds=+(process.env.QA_SECONDS||2400),scenario=process.env.QA_SCENARIO||'start';
 assert.ok(maxSeconds>0&&maxSeconds<=2400);
 assert.ok(['start','pet-scout'].includes(scenario));
 const species=process.env.PET||'polosatik';
 for(const [map,team,seed] of cases){const runs=[];for(const speed of speeds){
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1280,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Object.defineProperty(performance,'now',{value:()=>0});let seed=137;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
 if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>r.fulfill({path:path.resolve(process.env.CLASSIC_VENDOR_DIR||path.resolve(__dirname,'../../p95/vendor'),new URL(r.request().url()).pathname.split('/').pop()),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),n=path.basename(u.pathname);
  if(u.origin===origin&&n==='classic-camp-boons.js')return r.fulfill({path:process.env.CAMP_MODULE||path.resolve(__dirname,"../arena/classic-camp-boons.js"),contentType:'text/javascript'});
  if(u.origin===origin&&n==='classic-bot-siege-defense.js')return r.fulfill({path:process.env.TACTICAL_MODULE||path.resolve(__dirname,"../arena/classic-bot-siege-defense.js"),contentType:'text/javascript'});
  if(u.origin===origin&&u.pathname==='/')return r.fulfill({path:process.env.TACTICAL_INDEX||path.resolve(__dirname,"../arena/index.html"),contentType:'text/html; charset=utf-8'});
  if(u.origin===origin&&/\.m?js$/.test(n)&&fs.existsSync(path.join(process.env.CLASSIC_SOURCE_DIR||path.resolve(__dirname,'../arena'),n)))return r.fulfill({path:path.join(process.env.CLASSIC_SOURCE_DIR||path.resolve(__dirname,'../arena'),n),contentType:'text/javascript'});
  if(u.origin==='https://cdn.jsdelivr.net'&&process.env.CLASSIC_VENDOR_DIR&&fs.existsSync(path.join(process.env.CLASSIC_VENDOR_DIR,n)))return r.fulfill({path:path.join(process.env.CLASSIC_VENDOR_DIR,n),contentType:'text/javascript'});
  return r.fulfill({status:404,body:''});
 });
 const res=await page.goto(origin+'/?v=fast-auto-qa&gpu=0',{waitUntil:'domcontentloaded',timeout:55000});
 const response=await res.body(), hash=crypto.createHash('sha1').update('blob '+response.length+'\0').update(response).digest('hex');
 console.log('HTML',hash);if(process.env.EXPECT_INDEX)assert.equal(hash,process.env.EXPECT_INDEX,'deployment changed');
 await page.waitForFunction(()=> typeof update==='function'&&typeof bot==='function'&&typeof window.ClassicHeroDrive?.reset==='function'&&!!document.querySelector('#lobby button'),null,{timeout:35000});
 const out=await page.evaluate(()=>{
 const result=[];
 for(const name of ['Энергоголем','Рудный жук'])for(const team of [0,1]){
   mode='classic';mapPick=0;selected=team*5;$('side').value=String(team);inMatch=true;reset(0);time=500;nextWave=999;devBots=true;paused=false;rotateBlocked=false;
   const z=camps.find(c=>c.name===name),target=player,blocker=heroes[(1-team)*5];
   for(const h of heroes){h.hp=0;h.resp=999;}
   for(const c of camps.concat(bosses,towers)){c.hp=0;c.resp=999;c.respawnAt=999;}
   let home,p,q;
   for(const f of [.32,.68,.45,.55,.24,.76]){
    const pos=along(paths[1],f);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b={x:pos.x+48*Math.cos(a),y:pos.y+48*Math.sin(a)},t={x:pos.x+100*Math.cos(a),y:pos.y+100*Math.sin(a)};
      if(free(pos.x,pos.y,12)&&free(b.x,b.y,heroRadius(blocker))&&free(t.x,t.y,heroRadius(target))&&direct(pos,t,12)&&lineClear(pos,t)){home=pos;p=b;q=t;break;}
    }if(home)break;
   }
   if(!home)throw Error('no legal neutral route');
   Object.assign(z,home,{home:{...home},hp:z.max,attacker:target,agg:time+5,returning:true,cd:0,patrol:null});
   Object.assign(blocker,p,{hp:blocker.max});Object.assign(target,q,{hp:target.max});
   let min=D(z,blocker),maxTravel=0,attacked=false;
   for(let i=0;i<180;i++){update(1/60);min=Math.min(min,D(z,blocker));maxTravel=Math.max(maxTravel,D(z,home));attacked||=z.monsterAction==='Attack';}
   const beforeHP=target.hp, beforeBlocker=blocker.hp;blocker.hp=0;target.hp=0;target.resp=999;
   let returnMin=Infinity;for(let i=0;i<180;i++){update(1/60);returnMin=Math.min(returnMin,D(z,home));}
   target.hp=target.max;Object.assign(target,q);
   hit(target,z,999);const delay=z.resp-time, countdown=ClassicLivingRespawn.state(z,time)?.seconds;
   // Isolate due tick while retaining the real death/respawn path.
   time=z.resp-1/60;target.hp=0;target.resp=999;update(1/60);
   const revived=alive(z),revivedAtHome=D(z,home);
   result.push({name,team,min,maxTravel,attacked,returnMin,delay,countdown,revived,revivedAtHome,hp:beforeHP,blockerHP:beforeBlocker});
   devBots=false;
 }
 return result;
 });console.log(JSON.stringify({out,errors}));assert.deepEqual(errors,[]);
 for(const x of out){assert.ok(x.min>=(x.name==="Энергоголем"?44.5:36.5),JSON.stringify(x));assert.ok(x.attacked,JSON.stringify(x));assert.ok(x.maxTravel<=105.1);assert.ok(x.returnMin<4,JSON.stringify(x));assert.equal(x.delay,24);assert.equal(x.countdown,24);assert.equal(x.revived,true);assert.ok(x.revivedAtHome<2);}
 await page.close();}}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

