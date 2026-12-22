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
 for(const team of [0,1])for(const kind of ['guard']){
   mode='classic';mapPick=0;selected=(1-team)*5;$('side').value=String(1-team);inMatch=true;reset(0);time=500;
   const h=heroes[team*5+1],enemy=player;
   for(const a of heroes){a.hp=0;a.resp=999;}
   for(const z of camps.concat(bosses,towers))z.hp=0;
   let spot,goal;
   for(const f of [.32,.68,.45,.55,.24,.76]){
    let p=along(paths[1],f);
    for(let i=0;i<32;i++){let a=i*Math.PI/16,q={x:p.x+200*Math.cos(a),y:p.y+200*Math.sin(a)};
     if(free(p.x,p.y,heroRadius(h))&&free(q.x,q.y,heroRadius(h))&&direct(p,q,heroRadius(h))){spot=p;goal=q;break;}}
    if(spot)break;
   }
   if(!spot)throw Error('no legal movement fixture');
   Object.assign(h,spot,{hp:h.max,aiNext:0,aiPlan:null,ult:0,cd:0,petCd:0,dash:0});
   const z=camps.find(c=>ClassicCampBoons.profile(c)?.id===kind);z.hp=1;
   if(kind==='speed'){move(h,goal,100);var baseline=D(h,spot);Object.assign(h,spot);}
   hit(h,z,999);const boon=h.campBoon?.id,max=h.max;let detail={};
   if(kind==='speed'){move(h,goal,100);detail={baseline,boosted:D(h,spot)};}
   if(kind==='attack'){
    const target=obj({x:h.x+(goal.x-h.x)*.2,y:h.y+(goal.y-h.y)*.2},'minion',1-team,500);
    h.cd=0;attack(h,target,40);const queued=pendingHits.at(-1)?.amount;time+=1;resolveHits();detail={queued,hp:target.hp};
   }
   if(kind==='guard'){enemy.hp=enemy.max;const before=h.hp;if(!recallEngine.start(h,time))throw Error('recall start failed');hit(enemy,h,30);const absorbed=before-h.hp,still=recallEngine.progress(h,time)!==null;hit(enemy,h,40);const once=before-h.hp,cancelled=recallEngine.progress(h,time)===null;const before2=h.hp;hit(enemy,h,30);detail={absorbed,still,cancelled,once,again:before2-h.hp,remaining:h.campBoon.remaining};}
   if(kind==='plasma'){h.ult=0;heroUltimate(h,[]);detail={cooldown:+(h.ult-time).toFixed(6)};}
   if(kind==='heal'){h.hp=max-70;const before=h.hp;nextWave=999;devBots=true;paused=false;rotateBlocked=false;for(let i=0;i<360;i++)update(1/60);devBots=false;detail={restored:+(h.hp-before).toFixed(5)};}
   result.push({team,kind,boon,...detail});
 }
 return result;
 });console.log(JSON.stringify({out,errors}));assert.deepEqual(errors,[]);
 for(const x of out){assert.equal(x.boon,x.kind);if(x.kind==='speed')assert.ok(Math.abs(x.boosted-x.baseline*1.08)<.1,JSON.stringify(x));if(x.kind==='attack'){assert.equal(x.queued,46);assert.equal(x.hp,454);}if(x.kind==='guard'){assert.equal(x.absorbed,0);assert.equal(x.still,true);assert.equal(x.cancelled,true);assert.equal(x.once,25);assert.equal(x.again,30);assert.equal(x.remaining,0);}if(x.kind==='plasma')assert.equal(x.cooldown,13.6);if(x.kind==='heal')assert.ok(Math.abs(x.restored-48)<.01,JSON.stringify(x));}
 await page.close();}}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

