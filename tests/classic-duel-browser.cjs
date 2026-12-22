/* Duel consent, isolation, real hero state, ordinary reward and return; the actual Classic simulation with rendering disabled. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'),'arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || (process.env.PLAYWRIGHT_USE_LAMBDA ? await require('@sparticuz/chromium').default.executablePath() : undefined),proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
   if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
   return r.fulfill({status:404,body:''});
  });
  const res=await p.goto('https://last-city-classic.pages.dev/?duels=1',{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,null,{polling:10,timeout:15000});




 await p.waitForFunction(()=>!!window.ClassicDuelPolicy,null,{timeout:15000,polling:10});
 const out=await p.evaluate(()=>{
  const rows=[];
  for(const sideOfPlayer of [0,1]){
   mode='classic';mapPick=0;selected=sideOfPlayer*5;$('side').value=String(sideOfPlayer);inMatch=true;reset(0);devBots=true;paused=false;rotateBlocked=false;time=200;nextWave=time+.05;
   const a=player,b=heroes[(1-sideOfPlayer)*5],outsider=heroes[sideOfPlayer*5+1];
   for(const m of bosses){m.hp=0;m.resp=9999;} const home=along(paths[1],sideOfPlayer===0?.38:.62);
   const place=nearestFree(home,heroRadius(a)); Object.assign(a,place);const choice=[];
   for(let j=0;j<24;j++){const q=nearestFree({x:a.x+105*Math.cos(j*Math.PI/12),y:a.y+105*Math.sin(j*Math.PI/12)},heroRadius(b));if(D(q,a)>65&&D(q,a)<200&&lineClear(a,q)&&!hidden(q))choice.push(q)}
   if(!choice.length)throw Error('fixture no opponent');
   Object.assign(b,choice[0]);a.hp=a.max*.78;b.hp=b.max*.74;a.ult=230;b.ult=226;
   a.petBattleXP=33;a.gold=190;pet.summoned=true;const oldA={x:a.x,y:a.y,hp:a.hp,ult:a.ult,gold:a.gold,xp:a.petBattleXP},oldB={x:b.x,y:b.y,hp:b.hp,ult:b.ult};
   const asked=duelChallenge(a,b),accepted=duelAccept(b),active=duelSession!==null;
   const geometry=duelPocketContains(a,heroRadius(a))&&duelPocketContains(b,heroRadius(b));
   const hp=a.hp,hpb=b.hp;hit(outsider,b,50);hit(a,outsider,50);const blocked=a.hp===hp&&b.hp===hpb&&outsider.hp===outsider.max;
   const preserved=a.hp===oldA.hp&&b.hp===oldB.hp&&a.ult===oldA.ult&&b.ult===oldB.ult&&a.gold===oldA.gold&&a.petBattleXP===oldA.xp&&pet.summoned&&D(pet,a)<80;
   hit(a,b,19);const ownHit=b.hp<hpb;const pre=minions.length,clock=time;
   for(let j=0;j<8;j++)update(1/60);const mainContinues=time>clock&&minions.length>pre;
   const beforeKill=a.gold;hit(a,b,10000);advanceDuel();
   const result={asked,accepted,active,geometry,blocked,preserved,ownHit,mainContinues,ended:duelSession===null,winnerReturned:D(a,oldA)<3,loser:b.hp===0,resp:b.resp>time,ordinaryGold:a.gold-beforeKill};
   rows.push({sideOfPlayer,...result});
   // New match: timeout preserves both remaining health, no forced death, no teleport escape.
   reset(0);time=310;nextWave=9999;devBots=true;
   const x=player,y=heroes[(1-sideOfPlayer)*5];for(const m of bosses){m.hp=0;m.resp=9999;}
   Object.assign(x,nearestFree(along(paths[1],sideOfPlayer===0?.38:.62),heroRadius(x)));
   let pos=null;for(let j=0;j<24;j++){const q=nearestFree({x:x.x+105*Math.cos(j*Math.PI/12),y:x.y+105*Math.sin(j*Math.PI/12)},heroRadius(y));if(D(q,x)>65&&D(q,x)<200&&lineClear(x,q)&&!hidden(q)){pos=q;break}}
   Object.assign(y,pos);const x0={x:x.x,y:x.y},y0={x:y.x,y:y.y};
   if(!duelChallenge(x,y)||!duelAccept(y))throw Error('timeout fixture challenge rejected');
   const recallBlocked=!enterRecall(x);
   const q=duelPocket();move(x,{x:q.x+999,y:q.y},1000);
   const boundary=duelPocketContains(x,heroRadius(x));
   const routePocket=findRoute(x,{x:q.x+999,y:q.y}).every(p=>duelPocketContains(p,heroRadius(x)));
   duelBot(y,1/60);const botTargets=y.aiPlan?.target===x;
   const hpX=x.hp,hpY=y.hp,goldX=x.gold,goldY=y.gold;time=duelSession.until+.1;advanceDuel();
   result.timeout=duelSession===null&&D(x,x0)<3&&D(y,y0)<3&&x.hp===hpX&&y.hp===hpY&&x.gold===goldX&&y.gold===goldY;
   result.recallBlocked=recallBlocked;result.boundary=boundary;result.routePocket=routePocket;result.botTargets=botTargets;
   Object.assign(rows.at(-1),result);

  }
  reset(0);time=350;nextWave=9999;devBots=false;inMatch=true;paused=false;rotateBlocked=false;want3D=true;
  for(const m of bosses){m.hp=0;m.resp=9999}
  const a=player,b=heroes.find(h=>h.team!==a.team);
  Object.assign(a,nearestFree(along(paths[1],side===0?.38:.62),heroRadius(a)));
  let pos=null;for(let j=0;j<24;j++){const q=nearestFree({x:a.x+105*Math.cos(j*Math.PI/12),y:a.y+105*Math.sin(j*Math.PI/12)},heroRadius(b));if(D(q,a)>65&&D(q,a)<200&&lineClear(a,q)&&!hidden(q)){pos=q;break}}
  Object.assign(b,pos);a.hp=a.max*.78;b.hp=b.max*.74;
  // Simulated pointer selection is the real attack lock. Verify the actual button handler.
  active3D=true;lockedTarget=b;syncDuelUI();duelButton.click();
  const sent=duelRequestHeroes?.[0]===a&&duelRequestHeroes?.[1]===b;
  duelDecline(b);time+=22;duelsAccepted=3;const cap=!duelChallenge(a,b);
  duelsAccepted=0;botDuelsAccepted=1;nextBotDuelAt=0;sampleBotDuel(duelCore());const autoCap=duelRequestHeroes===null;
  window.extraChecks={sent,cap,autoCap};
  return rows;
 });
 const extra=await p.evaluate(()=>window.extraChecks);
 const layout=[];
 for(const [width,height] of [[320,568],[390,844],[844,390]]){
  await p.setViewportSize({width,height});
  const row=await p.evaluate(()=>{
   want3D=false;mapPick=0;selected=0;begin('classic',1,false,true);clearKickoff();want3D=true;inMatch=true;paused=false;devBots=true;assetLoading=false;rotateBlocked=false;time=235;
   for(const m of bosses){m.hp=0;m.resp=9999;}
   const a=player,b=heroes.find(h=>h.team!==a.team);
   Object.assign(a,nearestFree(along(paths[1],.38),heroRadius(a)));
   let pos=null;for(let j=0;j<24;j++){const q=nearestFree({x:a.x+105*Math.cos(j*Math.PI/12),y:a.y+105*Math.sin(j*Math.PI/12)},heroRadius(b));if(D(q,a)>65&&D(q,a)<200&&lineClear(a,q)&&!hidden(q)){pos=q;break}}
   Object.assign(b,pos);if(!duelChallenge(b,a))throw Error('layout challenge unavailable');
   syncDuelUI();
   const box=duelNotice.getBoundingClientRect(),stage=$('stage').getBoundingClientRect(),attack=document.querySelector('[data-skill="hit"]').getBoundingClientRect(),accept=duelAcceptButton.getBoundingClientRect();
   const intersects=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
   const fit=box.width>0&&box.height>0&&box.left>=stage.left-1&&box.right<=stage.right+1&&box.top>=stage.top-1&&box.bottom<=stage.bottom+1;
   const own={fit,noAttackOverlap:!intersects(box,attack),acceptUsable:accept.height>=26&&accept.width>=60,display:!duelNotice.hidden,box:[box.x,box.y,box.width,box.height],stage:[stage.x,stage.y,stage.width,stage.height]};
   duelDecline(a);syncDuelUI();return own;
  });
  layout.push({width,height,...row});
 }
 console.log(JSON.stringify({out,extra,layout,errors:issues}));
 assert.ok(layout.every(x=>x.fit&&x.noAttackOverlap&&x.acceptUsable&&x.display&&x.box[3]<=95));assert.deepEqual(issues,[]);assert.ok(Object.values(extra).every(Boolean));
 for(const row of out){for(const [k,v] of Object.entries(row))if(k!=='sideOfPlayer'&&k!=='ordinaryGold')assert.equal(v,true,JSON.stringify(row));assert.equal(row.ordinaryGold,75);}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
