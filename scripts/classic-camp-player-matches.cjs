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
 const r=await page.evaluate(({map,team,seed,species,speed,maxSeconds,scenario,noOrders})=>{
  let x=seed>>>0; Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
  soundOn=false; want3D=false; selected=team*5;(profile.companions??={})[selected]=species;mapPick=map;const beforePets=JSON.stringify(profile.pets);begin('classic',1,false,true);const dt=tickDuration;
  if(scenario==='pet-scout')player.petBattleXP=54;
  const initial={teams:[heroes.filter(h=>h.team===0).length,heroes.filter(h=>h.team===1).length],towers:towers.length,base:bases.map(x=>x.hp),pos:heroes.map(x=>[x.x,x.y]),profileMatches:profile.matches};
  const integrated={orders:{},activated:{},counter:{},recallSamples:0,maxPetTier:1};
  const realDamage=botDamage;botDamage=h=>h===player?damageForPlayer():realDamage(h);const playerPurchases=[];
  const boonGrants={};const metrics={},hits={},kills={},damage={},commands={},damageByCamp={},distanceByHero=heroes.map(()=>0),stuck={},positions=[],deathsByHero={},warns={},nearRivalTeamCombat={};
  const records={spawn:{},clear:{},towerDown:[],baseOpen:[null,null],baseHit:[null,null],cap:[],maxOverlap:{depth:0},maxBlockedStreak:{s:0},maxPairOverlapStreak:{s:0},badGround:[],runout:[]};
  const add=(o,k,n=1)=>o[k]=(o[k]||0)+n;
  const before=hit,botBefore=bot;
  hit=function(a,b,...p){const hp=b.hp, protectedBefore=b.kind==='tower'||b.kind==='base'?towerProtected(b):false;
   const isPet=a===player&&p[1]===pet;const result=before(a,b,...p);
   if(isPet&&hp>b.hp){add(damageKinds,b.kind,hp-b.hp);if(p[0]===ClassicPetBattleProgress.profile(species)?.damage)procs.flameHits++;}
   if(b.hp<hp){const k=a.kind+'→'+b.kind;add(hits,k);add(damage,k,hp-b.hp);
    if(protectedBefore)add(metrics,'damagedProtectedStructure');
    if(b.kind==='camp')add(damageByCamp,b.species||b.name,hp-b.hp);
    if(a.kind==='hero'&&b.kind==='hero'&&a.team!==b.team){
      let nearby=[0,0];for(const h of heroes)if(alive(h)&&D(h,b)<245)nearby[h.team]++;if(nearby.every(n=>n>=2))add(nearRivalTeamCombat,'2v2+');
    }
    if(b.kind==='base')records.baseHit[b.team]??=+time.toFixed(2);
    if(b.hp<=0){if(b.kind==='camp'&&a.kind==='hero'){const q=ClassicCampBoons.profile(b);if(q)add(boonGrants,q.id);}
      add(kills,k);
      if(b.kind==='hero')add(deathsByHero,b.team*5+b.i);
      if(b.kind==='tower')records.towerDown.push([+time.toFixed(2),b.team,b.lane,b.rank]);
      if(b.kind==='camp'||b.kind==='guardian'||b.kind==='lord')add(records.clear,b.species||b.name);
      if(b.kind==='lord')records.cap.push([+time.toFixed(2),a.kind,a.team,a.i]);
    }
   }
   return result;
  };
  const pressure=[{},{}]; const keepTrace={replans:0,withHardThreat:0,decisions:{},samples:[],hitsByWindow:{}};
  bot=function(h,dt){
    const k=bases[1-h.team], canFire=time>=300&&alive(h)&&h!==player&&!h.aiHeal&&h.hp>=h.max*.55&&h.cd<=time&&
      !(h.petStunUntil>time)&&recallEngine.progress(h,time)===null&&(!h.aiPlan||time>=h.aiNext)&&
      D(h,k)<=basicAttackRange(h,k)&&alive(k)&&!towerProtected(k)&&lineClear(h,k);
    const hardThreat=canFire&&heroes.some(z=>z.team!==h.team&&alive(z)&&(!hidden(z)||D(h,z)<=70)&&
      D(h,z)<=basicAttackRange(z,h)+12&&lineClear(h,z));
    const nearThreat=canFire&&heroes.some(z=>z.team!==h.team&&alive(z)&&(!hidden(z)||D(h,z)<=70)&&
      D(h,z)<155&&lineClear(h,z));
    const prev=h.aiPlan?.target===k?'keep':h.aiPlan?.type||'none';
    const v=botBefore(h,dt);const pick=h.aiHeal?'heal':h.aiPlan?.duty||(h.aiPlan?.target?.kind||h.aiPlan?.type||'none');add(commands,pick);
    if(canFire){
      keepTrace.replans++;
      if(hardThreat)keepTrace.withHardThreat++;
      const key=(hardThreat?'threat':'clear')+'/'+(nearThreat?'near':'far')+'/'+pick;
      add(keepTrace.decisions,key);
      if(!hardThreat&&pick!=='base'&&keepTrace.samples.length<16) keepTrace.samples.push({t:+time.toFixed(2),i:h.team*5+h.i,prev,pick,hp:Math.round(100*h.hp/h.max),keepHp:Math.round(k.hp),distance:Math.round(D(h,k)),targetDist:h.aiPlan?.target?.x!=null?Math.round(D(h,h.aiPlan.target)):null});
    }
    return v;
  };
  if(player.companionSpecies!==species)throw Error('Expected fox: '+player.companionSpecies);const milestones={}, retained=[], procs={guard:0,slow:0,flame:0,flameHits:0}, damageKinds={};for(let i=0;i<900&&kickoffActive();i++)update(dt);if(kickoffActive())throw Error('kickoff did not end');act('pet');if(!pet.summoned)throw Error('Summon failed');
  const t0=Date.now(); let nextSample=0, steps=0;const pairStreak=new Map(),blockedStreak=new Map(),lastBossAlive=new Set(),lastBossWarn=new Map();
  try{
   while(!over&&time<maxSeconds){
    for(let n=0;n<speed&&!over&&time<maxSeconds;n++){
     const living=alive(player), old=player.petBattleXP;
     const prior=[pet.guardReadyAt,pet.slowReadyAt,pet.flameReadyAt];
     if(living){
       if(steps%30===0&&inventory.length<6&&!heroes.some(z=>z.team!==side&&alive(z)&&D(z,player)<220&&visibleTarget(z)&&lineClear(z,player))){
         const order=[2,0,1,2,0,1],i=order[inventory.length],item=ITEMS[i];
         if(player.gold>=item.price){
          const before=player.gold;openShop($('quickShop'));const b=$('shop').querySelector('[data-buy="'+i+'"]');b.click();closeShop(false);
          if(player.gold!==before-item.price)throw Error('real shop purchase failed');
          playerPurchases.push({t:+time.toFixed(2),price:item.price,slots:inventory.length});
         }
       }
       bot(player,dt);
       if(steps%15===0&&player.petCd<=time&&heroes.some(z=>z.team!==side&&alive(z)&&D(player,z)<200&&lineClear(player,z)))act('pet');
       if(steps%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');
     }
     if(!noOrders&&living&&steps%900===0&&time>90){
       const rival=near(player,heroes,290,z=>z.team!==side&&visibleTarget(z)&&lineClear(player,z));
       const defended=towers.some(t=>t.team===side&&alive(t)&&heroes.some(z=>z.team!==side&&alive(z)&&D(t,z)<190&&visibleTarget(z)));
       const kind=defended?'defend':rival?'attack':player.hp<player.max*.55?'retreat':steps%1800===0?'rally':'lord';
       if(teamOrders.issue(kind,time,side,tacticLevel)){tacticsFocus=rival;add(integrated.orders,kind);}
     }
     update(dt);steps++;
     if(steps%15===0){
       if(tacticOrder)add(integrated.activated,tacticOrder.type);
       for(let j=0;j<2;j++)if(tacticPressure[j])add(integrated.counter,j);
       integrated.maxPetTier=Math.max(integrated.maxPetTier,...heroes.filter(h=>h!==player).map(h=>h.petBattleLevel||1));
     }
     if(pet.guardReadyAt!==prior[0])procs.guard++;if(pet.slowReadyAt!==prior[1])procs.slow++;if(pet.flameReadyAt!==prior[2])procs.flame++;
     if(!living&&alive(player))retained.push([old||0,player.petBattleXP||0]);
     if(player.petBattleLevel>1)milestones[player.petBattleLevel]??=+time.toFixed(2);
   
    if(time+1e-6<nextSample)continue; nextSample+=.25;
    if(Math.abs(time/2-Math.round(time/2))<.001)for(const base of bases){
      const i=base.team, x=pressure[i][Math.floor(time/60)]??={open:0,h:0,w:[0,0,0],m:0,aligned:0,legal:0,target:{}};
      if(towerProtected(base))continue;
      x.open++;
      const attackTeam=1-i;
      const wave=minions.filter(u=>u.team===attackTeam&&alive(u)&&D(u,base)<450);
      x.m+=wave.length;
      for(const u of wave)x.w[u.lane]++;
      for(const h of heroes)if(h.team===attackTeam&&alive(h)&&D(h,base)<450){
        x.h++;if(wave.length)x.aligned++;
        if(D(h,base)<=basicAttackRange(h,base)&&lineClear(h,base))x.legal++;
        const k=h.aiHeal?'healing':h.aiPlan?.target?.kind??h.aiPlan?.type??'none';
        add(x.target,k);
      }
    }
    if(steps%5000===1)console.log('simTick',map,team,time);
    for(let i=0;i<2;i++)if(!towerProtected(bases[i]))records.baseOpen[i]??=+time.toFixed(2);
    for(const z of camps.concat(bosses)){if(alive(z)&&!lastBossAlive.has(z)){add(records.spawn,z.species||z.name);lastBossAlive.add(z)}else if(!alive(z))lastBossAlive.delete(z);const w=z.warning??z.attackTelegraph;if(w&&lastBossWarn.get(z)!==w){add(warns,z.species||z.name);lastBossWarn.set(z,w)}}
    const nextPairs=new Map();
    for(let i=0;i<heroes.length;i++){
     const h=heroes[i];if(!alive(h)){positions[i]=null;blockedStreak.delete(i);continue}
     let d=positions[i]?D(h,positions[i]):null;positions[i]={x:h.x,y:h.y};
     if(d!==null&&d<100) distanceByHero[i]+=d;
     if(!free(h.x,h.y,heroRadius(h))){add(metrics,'blockedTerrainSamples');if(records.badGround.length<8)records.badGround.push([+time.toFixed(2),i,Math.round(h.x),Math.round(h.y)]);}
     for(let k=i+1;k<heroes.length;k++){const q=heroes[k];if(!alive(q))continue;const depth=heroRadius(h)+heroRadius(q)-D(h,q);if(depth>2){add(metrics,'heroOverlapSamples');if(depth>records.maxOverlap.depth)records.maxOverlap={depth:+depth.toFixed(2),pair:[i,k],time:+time.toFixed(2),positions:[[h.x,h.y],[q.x,q.y]]};const key=i+':'+k,st=(pairStreak.get(key)||0)+.25;nextPairs.set(key,st);if(st>records.maxPairOverlapStreak.s)records.maxPairOverlapStreak={s:st,pair:[i,k],time:+time.toFixed(2)};}}
     let q=h.aiPlan?.target;const channeling=recallEngine.progress(h,time)!==null;
     if(channeling)integrated.recallSamples++;const moving=!channeling&&h!==player&&(h.aiHeal?D(h,bases[h.team])>117:h.aiPlan?.type==='lane'||h.aiPlan?.type==='retreat'||h.aiPlan?.type==='escort'?q&&D(h,q)>15:h.aiPlan?.type==='fight'?alive(q)&&(D(h,q)>basicAttackRange(h,q)+2||!lineClear(h,q)):h.aiPlan?.type==='gold'&&q&&D(h,q)>20);
     const last=blockedStreak.get(i),key=h.aiHeal?'heal':(h.aiPlan?.type||'')+' '+(q?.kind||'');
     const s=moving&&d!==null&&d<.30?(last?.key===key?last.s:0)+.25:0;blockedStreak.set(i,{s,key});
     if(s>records.maxBlockedStreak.s)records.maxBlockedStreak={s,hero:i,key,time:+time.toFixed(2),pos:[Math.round(h.x),Math.round(h.y)],target:q?[Math.round(q.x),Math.round(q.y)]:null};
    }
    pairStreak.clear();for(const [k,v] of nextPairs)pairStreak.set(k,v);
    }
   }
  }finally{hit=before;bot=botBefore;}
  const final={xp:player.petBattleXP||0,level:player.petBattleLevel||1,coins:player.gold};
  const out={map,name:M.name,team,seed,dt,speed,scenario,initial,time:+time.toFixed(2),wallMs:Date.now()-t0,over,settled,winner:bases[1].hp<=0?0:bases[0].hp<=0?1:null,baseHp:bases.map(b=>b.hp),score,towersDown:towers.filter(t=>!alive(t)).length,navSearches,navExpanded,profileMatches:profile.matches,result:$('result').querySelector('h2')?.textContent||null,metrics,hits,kills,commands,damageByCamp,distanceByHero:distanceByHero.map(Math.round),nearRivalTeamCombat,warns,lordCaptures,records,final,milestones,retained,procs,damageKinds};
  out.boonGrants=boonGrants;out.playerPurchases=playerPurchases;out.shop=heroes.map(h=>({team:h.team,id:h.i,player:h===player,gold:h.gold,slots:h.devItems?.inventory.length||0,cost:h.devItems?.inventory.reduce((n,z)=>n+z.price,0)||0,hp:h.max,lv:h.lv}));out.integrated=integrated;out.keepTrace=keepTrace;out.pressure=pressure;out.finalProfileChanged=beforePets!==JSON.stringify(profile.pets);
  $('result').querySelector('[data-action="retry"],#again')?.click();
  out.reset={time,xp:player.petBattleXP||0,level:player.petBattleLevel||1,summoned:pet.summoned};
  return out;
 },{map,team,seed,species,speed,maxSeconds,scenario,noOrders:process.env.NO_ORDERS==='1'});runs.push(r);console.log(JSON.stringify(r)); assert.deepEqual(r.initial.teams,[5,5]);assert.equal(r.initial.towers,18);if(r.over){assert.ok(r.settled&&r.winner!==null);assert.equal(r.profileMatches,r.initial.profileMatches+1);assert.equal(r.result,r.winner===team?'ПОБЕДА':'ПОРАЖЕНИЕ');assert.deepEqual(r.reset,{time:0,xp:0,level:1,summoned:false});}else assert.ok(maxSeconds<2400&&r.time+.01>=maxSeconds&&!r.settled,'match did not reach a natural victory before the limit');assert.equal(r.finalProfileChanged,false);assert.ok(!r.metrics.damagedProtectedStructure);assert.deepEqual(errors,[]);await page.close();}
 const signature=({initial,profileMatches,wallMs,speed,...r})=>r;
 for(const run of runs.slice(1))assert.deepEqual(signature(run),signature(runs[0]),'fixed-tick state differs at x'+run.speed);
 console.log(JSON.stringify({match:[map,team,seed],speedResults:runs.map(r=>({speed:r.speed,simulatedSeconds:r.time,wallMs:r.wallMs,fasterThanRealtime:r.time/(r.wallMs/1000)}))}));
 }
 console.log('PASS fixed-step Classic 5v5 QA');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

