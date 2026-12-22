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
 for(const team of [0,1])for(const kind of ['buy','poor','far','player','other-map','six']){
   const n=kind==='other-map'?1:0;
   mapPick=n;selected=kind==='player'?team*5+1:(1-team)*5;$('side').value=String(kind==='player'?team:1-team);inMatch=true;reset(n);time=500;
   const h=heroes[team*5+1],home=bases[team],camp=camps[0];
   for(const a of heroes)if(a!==h){a.hp=0;a.resp=999;}
   Object.assign(h,{...botHealPoint(h,home),gold:kind==='poor'?0:1500,lv:7,xp:480,hp:h.spec.hp+132,max:h.spec.hp+132,aiPlan:null,aiNext:0,ult:999});
   if(kind==='far')Object.assign(h,along(paths[h.lane],.5));
   if(kind==='six')h.devItems={inventory:[...ITEMS,...ITEMS],extraHp:290,extraAtk:74,spellCd:0,pet:null};
   const before={gold:h.gold,max:h.max,hp:h.hp};
   const start=typeof botDamage==='function'?botDamage(h):h.spec.atk*.7+h.lv*2;
   if(typeof tryBotShop==='function')tryBotShop(h);
   const bought=h.devItems?.inventory||[],after={gold:h.gold,max:h.max,hp:h.hp,atk:typeof botDamage==='function'?botDamage(h):start};
   const cost=bought.reduce((n,x)=>n+x.price,0),hp=bought.reduce((n,x)=>n+x.hp,0),atk=bought.reduce((n,x)=>n+x.atk,0);
   if(kind==='buy'){
    for(let i=0;i<10;i++){time+=1;if(typeof tryBotShop==='function')tryBotShop(h)}
    const beforeKill=h.max;camp.hp=1;hit(h,camp,999);
    const rankMax=h.max, expected=h.spec.hp+(h.lv-1)*22+hp;
    result.push({team,kind,before,after,spent:before.gold-h.gold,slots:bought.length,cost,hp,atk,baseAttack:start,rankMax,expected,beforeKill,level:h.lv,damageDelta:after.atk-start});
   }else result.push({team,kind,before,after,slots:bought.length,cost,hp,atk,baseAttack:start});
 }
 return result;
 });console.log(JSON.stringify({out,errors}));assert.deepEqual(errors,[]);
 for(const x of out){
  if(x.kind==='buy'){assert.ok(x.slots>0&&x.slots<=6,JSON.stringify(x));assert.equal(x.spent,x.cost);assert.equal(x.after.max-x.before.max,x.hp);assert.equal(x.damageDelta,x.atk);assert.equal(x.rankMax,x.expected);}
  else assert.equal(x.before.gold,x.after.gold,JSON.stringify(x));
 }
 await page.close();}}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

