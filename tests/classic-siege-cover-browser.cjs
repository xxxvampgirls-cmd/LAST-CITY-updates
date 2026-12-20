const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const variant=process.argv[2]||'candidate';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.CLASSIC_PROXY?{server:process.env.CLASSIC_PROXY}:undefined});
 const origin=process.env.TEST_CLASSIC_URL||'http://127.0.0.1:8080';
 try{
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1280,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
 if(process.env.CLASSIC_INDEX_OVERRIDE)await page.route(origin+'/?v=siege-cover1&gpu=0',r=>r.fulfill({path:path.resolve(process.env.CLASSIC_INDEX_OVERRIDE),contentType:'text/html;charset=utf-8'}));
 if(process.env.CLASSIC_VENDOR_DIR)await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:babylonjs|babylonjs-loaders)@9\.39\.0\//,r=>{const f=path.resolve(process.env.CLASSIC_VENDOR_DIR,new URL(r.request().url()).pathname.split('/').pop());return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.continue()});
 await page.goto(origin+'/?v=siege-cover1&gpu=0',{waitUntil:'domcontentloaded',timeout:50000});
 await page.waitForFunction(()=>typeof bot==='function'&&typeof window.ClassicHeroDrive?.reset==='function'&&!!document.querySelector('#lobby button'),null,{timeout:35000});
 const r=await page.evaluate(()=>{
 const out=[];
 for(const team of [0,1])for(const test of ['cover','near','far','heal']){
  let x=137;Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
  mode='classic';selected=(1-team)*5;$('side').value=String(1-team);inMatch=true;reset(1);
  player=heroes[selected];const keep=bases[1-team], hero=heroes[4+team*5];
  for(const h of heroes)if(h!==hero&&h!==player){h.hp=0;h.resp=999;}
  for(const t of towers)if(t.team!==team&&t.lane===1)t.hp=0;
  for(const q of camps.concat(bosses)){q.hp=0;q.resp=999;}
  const [hx,hy,ex,ey]=team===0?[1667,333,1518,317]:[388,1800,406,1648];
  Object.assign(hero,{x:hx,y:hy,hp:hero.max*(test==='heal'?.2:1),aiNext:-1,aiPlan:{type:'fight',target:keep}});
  const point=(test==='near'||test==='far')?Array.from({length:16},(_,i)=>({x:hx+(test==='far'?185:50)*Math.cos(i*Math.PI/8),y:hy+(test==='far'?185:50)*Math.sin(i*Math.PI/8)})).find(pt=>free(pt.x,pt.y,12)&&lineClear(hero,pt)):{x:ex,y:ey};
  Object.assign(player,point,{hp:player.max*.55,resp:0,reveal:100,revealUntil:100});
  time=20;
  const b=[hero.x,hero.y]; const check={team,test,bot:hero.i,range:hero.spec.range,baseRange:basicAttackRange(hero,keep),defenderDistance:D(hero,player),keepDistance:D(hero,keep),lineToDefender:lineClear(hero,player),lineToKeep:lineClear(hero,keep),protected:towerProtected(keep),hidden:hidden(player)};
  bot(hero,1/60);
  out.push({...check,result:hero.aiHeal?'heal':hero.aiPlan?.target?.kind||hero.aiPlan?.type||null,hit:pendingHits.some(p=>p.a===hero&&p.b===keep),moved:Math.hypot(b[0]-hero.x,b[1]-hero.y)});
 }
 return out;
 });
 console.log(JSON.stringify(r));
 for(const x of r){
   assert.equal(x.protected,false);assert.equal(x.lineToKeep,true);
   if(x.test==='cover'){assert.equal(x.lineToDefender,false);if(variant==='baseline'){assert.equal(x.result,'hero');assert.ok(x.moved>0);}else{assert.equal(x.result,'base');assert.equal(x.hit,true);assert.equal(x.moved,0);}}
   if(x.test==='near'||x.test==='far'){assert.equal(x.lineToDefender,true);assert.equal(x.result,'hero');}
   if(x.test==='heal')assert.equal(x.result,'heal');
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
