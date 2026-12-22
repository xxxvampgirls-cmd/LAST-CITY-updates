/* Real WebGL match with deterministic, authoritative neutral-drop pickup cases. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena'),vendor=process.env.CLASSIC_VENDOR;
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  const species=['shustrik','tigritsa','polosatik'].includes(process.env.CLASSIC_LOOT_SPECIES)?process.env.CLASSIC_LOOT_SPECIES:'panda',name={shustrik:'Шустрик',tigritsa:'Тигрица',polosatik:'Полосатик',panda:'Пончик'}[species];
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  if(vendor)await page.route('https://**/*',r=>{
   const f=path.join(vendor,new URL(r.request().url()).pathname.split('/').pop());
   return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low&gpu=0',{waitUntil:'domcontentloaded'});
  await page.locator('.lc-roster-strip [data-hero="0"]').tap();
  await page.locator('#lobby [data-page="pets"]:visible').last().tap();
  await page.locator('[data-companion="'+species+'"]').tap();
  await page.waitForFunction(()=>document.querySelector('[data-pet-preview]')?.dataset.state==='ready',null,{timeout:30000});
  await page.locator('.lc-companion-picker [data-page="home"]').tap();
  assert.match(await page.locator('.lc-v2-companion').innerText(),new RegExp(name));
  await page.locator('.lc-map-choices [data-map="0"]').tap();
  await page.locator('#lobby [data-action="play"]').tap();
  await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:120000});
  await page.waitForFunction(s=>modernRenderer?.info().partyFoxStats?.companions?.some(v=>v.id==='fox-0'&&v.species===s),species,{timeout:45000});
  if(process.env.PANDA_MATCH_SHOT)await page.screenshot({path:process.env.PANDA_MATCH_SHOT});
  const actual=await page.evaluate(()=>{
   const h=player,enemy=heroes.find(x=>x.team!==side),heroId=h.team*5+h.i;
   const at={x:h.x,y:h.y},type=()=>camps.find(z=>alive(z));
   const clear=(a,b)=>free(a.x,a.y,8)&&free(b.x,b.y,8)&&direct(a,b,6);
   let start,finish;
   for(let n=0;n<24;n++){
    const rad=n*Math.PI/12, from={x:at.x+53*Math.cos(rad),y:at.y+53*Math.sin(rad)},to={x:at.x+91*Math.cos(rad),y:at.y+91*Math.sin(rad)};
    if(clear(from,to)&&clear(at,from)){start=from;finish=to;break;}
   }
   if(!start)throw new Error('No unobstructed terrain fixture at the actual hero spawn');
   for(const z of heroes)if(z!==h)z.hp=0;
   Object.assign(h,{...at,walk:0,strikeEnd:0,swing:0,castUntil:0,recoilUntil:0,visualEnemy:null});
   pet.summoned=false;time=10;classicFoxParty.reset();stepPartyFox(1/30);
   const f=classicFoxParty.foxes[heroId],settle=(pos)=>{Object.assign(f,{...pos,state:'follow',ownerSpeed:0,ownerX:h.x,ownerY:h.y,
     nextDecision:0,nextProbe:0,nextMove:0,path:[],stuck:0,goal:null,coinGoal:null,waypoint:null});};
   const origin=()=>h.gold,clearLoot=()=>{loot=[];flights=[];};
   function makeDrop(a){
    const z=type();if(!z)throw new Error('Need real neutral');
    const expected=z.name==='Скарабей'?50:40;
    Object.assign(z,{...finish,hp:1});hit(a,z,20);
    const coins=loot.map(c=>Object.assign(c,{tx:finish.x,ty:finish.y}));
    if(coins.reduce((n,c)=>n+c.value,0)!==expected)throw new Error('Unexpected real camp reward '+z.name);
    coins.expected=expected;return coins;
   }
   clearLoot();settle(start);
   let paid=origin(),batch=makeDrop(h);const exactTotal=batch.expected;
   const credited=batch.every(c=>c.owner===h);
   const sum=batch.reduce((s,c)=>s+c.value,0),initialDist=D(f,finish);
   time+=.54;updateLoot();const early=origin()-paid;
   time+=.02;updateLoot();const contactOnly=origin()-paid;
   // Use original claim-before-pet ordering on real geometry. No pet position injection after the first frame.
   let firstPay=-1,blocked=0,bigStep=0;
   for(let n=0;n<120;n++){
    time+=1/30;const old={x:f.x,y:f.y};updateLoot();stepPartyFox(1/30);
    if(!free(f.x,f.y,6))blocked++;
    bigStep=Math.max(bigStep,D(old,f));
    if(firstPay<0&&origin()>paid)firstPay=n;
   }
   const routed=origin()-paid,flash=fx.some(e=>e.col==='#ffdc71'),remaining=loot.length;
   loot=batch.slice();updateLoot();const once=origin()-paid;

   clearLoot();settle(finish);paid=origin();batch=makeDrop(h);
   Object.assign(enemy,finish,{hp:enemy.max,lookAtThreatAt:0});h.visualEnemy=null;
   let rivalGold=enemy.gold;time+=.56;updateLoot();
   const rival=[origin()-paid,enemy.gold-rivalGold],rivalExpected=batch.expected;enemy.hp=0;

   clearLoot();settle(finish);paid=origin();
   batch=makeDrop({kind:'minion',team:h.team,i:h.i,x:h.x,y:h.y});
   time+=.56;updateLoot();
   const unowned=[batch.every(c=>c.owner===null),origin()-paid,loot.length];

   clearLoot();settle(finish);paid=origin();batch=makeDrop(h);
   pet.summoned=true;pet.state='look';Object.assign(pet,at,{commandUntil:0,attackUntil:0,bite:null});
   time+=.56;updateLoot();const hiddenTwin=origin()-paid;
   Object.assign(pet,finish);updateLoot();
   const actualSummon=origin()-paid,summonExpected=batch.expected;pet.summoned=false;
   // Ordinary distance can exceed the old 68-unit pickup range when the pet follows behind.
   clearLoot();settle(finish);paid=origin();
   let far;
   for(let n=0;n<24;n++){
    const rad=n*Math.PI/12,q={x:at.x+155*Math.cos(rad),y:at.y+155*Math.sin(rad)};
    if(D(finish,q)>83&&D(finish,q)<218&&clear(finish,q)&&free(q.x,q.y,11)&&direct(finish,q,10)){far=q;break;}
   }
   if(!far)throw Error('need an open longer-distance pickup target');
   const distantRaw=makeDrop(h),distantExpected=distantRaw.expected;const distantBatch=distantRaw.map(c=>Object.assign(c,{tx:far.x,ty:far.y}));
   let didFetch=false;
   for(let n=0;n<210;n++){time+=1/30;updateLoot();stepPartyFox(1/30);didFetch ||= distantBatch.includes(f.coinGoal);}
   const followerFetch=origin()-paid;
   clearLoot();settle(start);paid=origin();
   act('pet');combatIndex=null;minions=[];combatIndex=null;
   Object.assign(pet,{state:'look',goal:null,think:0,nextDecision:time+9,commandUntil:time+4,attackUntil:0,bite:null,stuck:0});
   const fetchExpected=makeDrop(h).expected;
   let seeking=false,nTeleports=pet.teleports||0;
   for(let n=0;n<120;n++){time+=1/30;updateLoot();freePetAI(h,pet,1/30);stepPartyFox(1/30);seeking ||= pet.state==='loot';}
   const summonFetch=origin()-paid, feedback=pet.coinText?.float;
   return {didFetch,followerFetch,seeking,summonFetch,feedback,rivalExpected,summonExpected,distantExpected,fetchExpected,noLootTeleport:(pet.teleports||0)===nTeleports,heroes:heroes.length,rigs:modernRenderer.info().riggedHeroes,credited,exactTotal,sum,initialDist,early,contactOnly,routed,remaining,once,firstPay,blocked,bigStep,flash,rival,unowned,hiddenTwin,actualSummon};
  });
  assert.equal(actual.heroes,10);assert.equal(actual.rigs,10);
  assert.equal(actual.credited,true);
  assert.equal(actual.exactTotal,50);assert.deepEqual([actual.sum,actual.early,actual.contactOnly,actual.routed,actual.remaining,actual.once],[actual.exactTotal,0,0,actual.exactTotal,0,actual.exactTotal]);
  assert.ok(actual.firstPay>0&&actual.firstPay<120&&actual.blocked===0&&actual.bigStep<=11,JSON.stringify(actual));
  assert.equal(actual.flash,true);assert.deepEqual(actual.rival,[0,actual.rivalExpected]);assert.deepEqual(actual.unowned,[true,0,5]);
  assert.equal(actual.hiddenTwin,0);assert.equal(actual.actualSummon,actual.summonExpected);
  assert.deepEqual([actual.didFetch,actual.followerFetch,actual.seeking,actual.summonFetch,actual.noLootTeleport],[true,actual.distantExpected,true,actual.fetchExpected,true],JSON.stringify(actual));
  assert.equal(actual.feedback,"+"+actual.fetchExpected+" · спутник");
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(actual));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
