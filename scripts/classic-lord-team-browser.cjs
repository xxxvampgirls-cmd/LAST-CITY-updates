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
 for(const team of [0,1])for(const kind of ['pair','solo','injured','enemy','home','command','other-map','abort']){
   const n=kind==='other-map'?1:0;
   mapPick=n;selected=(1-team)*5;$('side').value=String(1-team);inMatch=true;reset(n);time=450;
   const lord=bosses.find(z=>z.kind==='lord'), a=heroes[team*5+1], b=heroes[team*5+2], enemy=heroes[(1-team)*5],other=heroes[team*5+3];
   for(const h of heroes){h.hp=0;h.resp=999;}
   for(const z of camps.concat(bosses,towers))z.hp=0;
   lord.hp=lord.max;
   function pos(h,r,start,center=lord){
     for(let i=0;i<64;i++){const t=start+i*Math.PI/32,p={x:center.x+r*Math.cos(t),y:center.y+r*Math.sin(t)};
       if(free(p.x,p.y,heroRadius(h))&&(center!==lord||direct(p,center,heroRadius(h)))&&lineClear(p,center)&&!heroes.some(z=>alive(z)&&D(p,z)<60))return p;}
     throw Error('no position '+kind+' '+r);
   }
   for(const [h,r,phase] of [[a,300,0],[b,350,Math.PI],[other,510,Math.PI/2]])Object.assign(h,pos(h,r,phase),{hp:h.max,aiPlan:null,aiNext:0,cd:0,ult:999});
   other.hp=0;
   if(kind==='solo')b.hp=0;
   if(kind==='injured')b.hp=b.max*.48;
   if(kind==='enemy')Object.assign(enemy,pos(enemy,160,0),{hp:enemy.max,revealUntil:999});
   if(kind==='home'){
     const home=bases[team],p=pos(enemy,135,0,home);
     Object.assign(enemy,p,{hp:enemy.max,revealUntil:999});
     const guard=pos(other,62,0,enemy);
     Object.assign(other,guard,{hp:other.max});
     if(!lineClear(other,enemy))throw Error('no sight at base');
     if(!tacticSight(team,enemy))throw Error('not a visible home threat');
   }
   if(kind==='command')tacticPressure[team]={target:bases[team],heroes:[a]};
   combatIndex=null;
   const hp0=lord.hp;
   if(typeof sampleLordTeam==='function')sampleLordTeam(team);
   bot(a,1/60);bot(b,1/60);
   const first=[a.aiPlan?.target===lord,b.aiPlan?.target===lord];
   const planned=typeof tacticLord==='undefined'?0:tacticLord[team]?.heroes.length||0;
   let moved=0,hits=0,abort=null;
   if(kind==='pair'||kind==='abort'){
     const start=D(a,lord)+D(b,lord);const old=hit;
     hit=function(att,tar,...rest){if(tar===lord&&[a,b].includes(att))hits++;return old(att,tar,...rest)};
     try{for(let i=0;i<60*7;i++){time+=1/60;if(typeof sampleLordTeam==='function')sampleLordTeam(team);bot(a,1/60);bot(b,1/60);resolveHits();if(kind==='abort'&&i===45)b.hp=b.max*.47;if(kind==='abort'&&i===90){abort=typeof tacticLord==='undefined'?true:!tacticLord[team];break;}}}
     finally{hit=old}
     moved=start-D(a,lord)-D(b,lord);
   }
   result.push({team,kind,first,planned,moved,hits,damage:hp0-lord.hp,abort});
 }
 return result;
 });console.log(JSON.stringify({out,errors}));assert.deepEqual(errors,[]);
 for(const x of out){
   if(x.kind==='pair'){assert.equal(x.planned,2,JSON.stringify(x));assert.deepEqual(x.first,[true,true]);assert.ok(x.moved>100&&x.hits>1&&x.damage>0,JSON.stringify(x))}
   else if(x.kind==='abort'){assert.equal(x.planned,2);assert.equal(x.abort,true)}
   else assert.equal(x.planned,0,JSON.stringify(x));
 }
 await page.close();}}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

