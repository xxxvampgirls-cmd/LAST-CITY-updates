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
 for(const team of [0,1])for(const kind of ['scarab','plasmabeast','Энергоголем','cyberwolf','hunterdrone','Рудный жук','guardian','scope']){
   const n=kind==='scope'?1:0;mode='classic';mapPick=n;selected=team*5;$('side').value=String(team);inMatch=true;reset(n);time=500;
   const h=player,z=kind==='guardian'?bosses[1]:camps.find(c=>kind==='scope'?c.type==='red':c.species===kind||c.name===kind);
   if(!z)throw Error('missing neutral '+kind);
   for(const a of heroes)if(a!==h){a.hp=0;a.resp=999;}
   for(const a of camps.concat(bosses))if(a!==z)a.hp=0;
   z.hp=1;h.hp=h.max*.6;h.ult=time+16;h.dash=time+5;h.petCd=time+8;const gold=h.gold;
   hit(h,z,999);const boon=h.campBoon?.id||null;const lootTotal=loot.reduce((n,z)=>n+z.value,0),hud=$('campBoonHud');
   if(typeof syncCampBoonHud==='function')syncCampBoonHud();
   const initial={boon,lootTotal,hud:hud?{hidden:hud.hidden,text:hud.textContent}:null,shield:h.shield??0,buff:h.buff??0,ult:h.ult-time};
   time+=.56;updateLoot();for(const c of [...loot]){Object.assign(h,{x:c.tx,y:c.ty});updateLoot();}
   const collected=h.gold-gold;updateLoot();const again=h.gold-gold;
   result.push({team,kind,...initial,collected,again});
 }
 return result;
 });console.log(JSON.stringify({out,errors}));assert.deepEqual(errors,[]);
 const kinds={scarab:null,plasmabeast:'plasma','Энергоголем':'guard',cyberwolf:'speed',hunterdrone:'heal','Рудный жук':'attack',guardian:null,scope:null};
 for(const x of out){assert.equal(x.boon,kinds[x.kind],JSON.stringify(x));assert.equal(x.lootTotal,x.kind==='scarab'?50:x.kind==='guardian'?125:40);assert.equal(x.collected,x.lootTotal);assert.equal(x.again,x.collected);if(x.boon)assert.equal(x.hud.hidden,false);if(x.kind==='guardian')assert.equal(x.shield,518);if(x.kind==='scope')assert.equal(x.buff,528);if(x.kind==='plasmabeast')assert.equal(x.ult,14);}
 await page.close();}}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

