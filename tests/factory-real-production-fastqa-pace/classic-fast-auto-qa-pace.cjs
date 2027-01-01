/* Classic gameplay QA only. No public runtime changes.
 * Uses the existing Classic fixed-step browser audit and Playwright.
 * Live/default: node scripts/classic-fast-auto-qa.cjs 0:0:137
 * Candidate: QA_ORIGIN=http://127.0.0.1:8000 EXPECT_INDEX=<git-blob> node scripts/classic-fast-auto-qa.cjs 0:0:137
 * Pace equivalence: QA_SPEEDS=1,3,8,15,30 QA_SECONDS=45 QA_SCENARIO=pet-scout
 * Case = map:team:seed. Caps below 2400 allow a bounded probe; default requires natural victory.
 * Multipliers batch fixed ticks, they do not promise wall-clock pacing. Reports actual speed.
 * Optional CHROMIUM path, PET species, QA_NIGHT_HUNT=0|1|auto and CLASSIC_VENDOR_DIR. Fresh page per comparison.
 * QA_EVOLUTION=normal|frequent|burst|signature; QA_HERO_SLOT=0..4 chooses once at player level 5, reports actual casts. unset = unchanged runner.
 * QA_TEAM_COMBO=0|1 compares the existing combat pipeline with team synergy off/on.
 */

// These callbacks are serialized into the test-only Playwright page, never the public game.
function sampleNightHunt(wolves,free,dry,metrics,stats){
 const add=k=>metrics[k]=(metrics[k]||0)+1;
 const active=wolves.filter(w=>w.exposed&&w.hp>0),packs=[0,0];
 stats.samples=(stats.samples||0)+1;stats.maxActive=Math.max(stats.maxActive||0,active.length);
 stats.maxPacks??=[0,0];
 for(let i=0;i<active.length;i++){
  const w=active[i];if(w.packId===0||w.packId===1)packs[w.packId]++;
  if(!free(w)||!dry(w))add('wolfBlockedTerrain');
  for(let j=i+1;j<active.length;j++){
   const q=active[j];if(Math.hypot(w.x-q.x,w.y-q.y)<w.bodyRadius+q.bodyRadius-3)add('wolfOverlap');
  }
 }
 for(let i=0;i<2;i++)stats.maxPacks[i]=Math.max(stats.maxPacks[i],packs[i]);
}
function recordNightDamage(a,b,before,protectedBefore,metrics,stats){
 if(a.kind!=='nightWolf'||b.kind!=='hero'||![0,1].includes(b.team)||!(b.hp<before))return;
 stats.damageByTeam??=[0,0];stats.damageByTeam[b.team]+=before-b.hp;
 stats.heroContacts=(stats.heroContacts||0)+1;
 if(protectedBefore)metrics.wolfProtectedHeroDamage=(metrics.wolfProtectedHeroDamage||0)+1;
}
if(require.main!==module){module.exports={sampleNightHunt,recordNightDamage};return;}

/* Compare the logs already produced by this runner, never launch another match.
 * QA_BASELINE_INDEX=<blob> EXPECT_INDEX=<blob> node scripts/classic-fast-auto-qa.cjs --compare stable.log candidate.log
 * Exit 1 = new regression; exit 2 = incomparable/incomplete evidence.
 * Winner/time differences are findings, not automatically bugs. Browser heap is a software proxy, not physical-device FPS.
 */
function compareLogs(beforePath,afterPath){
 const fs=require('node:fs'),assert=require('node:assert/strict');
 const validHash=h=>/^[a-f0-9]{40}$/.test(h||'');
 const baselineIndex=process.env.QA_BASELINE_INDEX,candidateIndex=process.env.EXPECT_INDEX;
 assert.ok(validHash(baselineIndex)&&validHash(candidateIndex),'both exact expected HTML blob hashes required');
 const key=r=>[r.map,r.team,r.seed,r.scenario,r.speed].join(':');
 function read(file,expected){
  assert.ok(file,'log path required');let hash=null,passed=false;const rows=new Map();
  for(const l of fs.readFileSync(file,'utf8').split(/\r?\n/)){
   if(l.startsWith('HTML ')){hash=l.trim().slice(5);assert.equal(hash,expected,'unexpected HTML blob');continue}
   if(l.trim()==='PASS fixed-step Classic 5v5 QA'){passed=true;continue}
   if(!l.startsWith('{'))continue;let r;try{r=JSON.parse(l)}catch{continue}
   if(!Object.hasOwn(r,'winner'))continue;
   assert.equal(hash,expected,'run has no verified HTML blob');const k=key(r);assert.ok(!rows.has(k),'duplicate match '+k);
   assert.ok([r.map,r.team,r.seed,r.speed,r.dt,r.time,r.wallMs].every(Number.isFinite)&&r.initial&&r.metrics&&r.records&&r.final,'incomplete/nonfinite run '+k);rows.set(k,r);
  }
  assert.ok(passed&&rows.size>0,'no successful complete runner log');return rows;
 }
 const before=read(beforePath,baselineIndex),after=read(afterPath,candidateIndex);
 assert.deepEqual([...after.keys()].sort(),[...before.keys()].sort(),'match cases differ');
 const pairs=[],regressions=[];
 const finite=n=>Number.isFinite(n)?n:null;
 const delta=(a,b)=>finite(a)===null||finite(b)===null?null:+(b-a).toFixed(3);
 for(const [k,a] of before){
  const b=after.get(k),{profileMatches:am,...ai}=a.initial,{profileMatches:bm,...bi}=b.initial;
  assert.deepEqual(bi,ai,'initial state differs '+k);
  assert.equal(b.dt,a.dt,'fixed step differs '+k);assert.equal(b.species,a.species,'pet choice differs '+k);assert.equal(b.maxSeconds,a.maxSeconds,'match cap differs '+k);
  function flag(field,detail){regressions.push(k+' '+field+': '+detail)}
  if(a.over&&!b.over||b.over&&(!b.settled||![0,1].includes(b.winner)))flag('completion','candidate did not finish/settle normally');
  if(b.finalProfileChanged!==false||b.over&&JSON.stringify(b.reset)!==JSON.stringify({time:0,xp:0,level:1,summoned:false}))flag('profile/reset','profile or re-match guard failed');
  const metricDelta={};for(const m of new Set([...Object.keys(a.metrics),...Object.keys(b.metrics)])){
   const av=a.metrics[m]||0,bv=b.metrics[m]||0;assert.ok(Number.isFinite(av)&&Number.isFinite(bv),'nonfinite metric '+m);
   metricDelta[m]=bv-av;
   if(['damagedProtectedStructure','wolfProtectedHeroDamage'].includes(m)&&bv>0||['blockedTerrainSamples','heroOverlapSamples','wolfBlockedTerrain','wolfOverlap'].includes(m)&&bv>av)flag(m,av+' → '+bv);
  }
  for(const [m,min,increase] of [['maxBlockedStreak',12,5],['maxPairOverlapStreak',2,1]]){
   const av=a.records[m]?.s,bv=b.records[m]?.s;if(Number.isFinite(av)&&Number.isFinite(bv)&&bv>min&&bv-av>increase)flag(m,av+' → '+bv+' seconds (inspect recorded position)');
  }
  for(const m of ['time','wallMs','navSearches','navExpanded','towersDown'])if(b[m]!==null&&b[m]!==undefined&&!Number.isFinite(b[m]))flag(m,'nonfinite');
  if(![b.final.xp,b.final.level,b.final.coins].every(Number.isFinite)||b.final.coins<0||b.final.xp<0||b.final.level<1||b.final.level>7)flag('pet/economy','invalid final XP, level or coins');
  if(b.nightAudit?.maxActive>10)flag('nightPackLimit',String(b.nightAudit.maxActive));
  if(b.nightAudit?.maxPacks?.some(n=>n>5))flag('nightPackLimit',JSON.stringify(b.nightAudit.maxPacks));
  const changes={};for(const m of ['time','wallMs','navSearches','navExpanded','towersDown'])changes[m]=delta(a[m],b[m]);
  changes.playerCoins=delta(a.final.coins,b.final.coins);changes.petXP=delta(a.final.xp,b.final.xp);
  changes.heapBytes=delta(a.qaHeap?.end,b.qaHeap?.end);
  pairs.push({key:k,baseline:{time:a.time,winner:a.winner,score:a.score,baseHp:a.baseHp,wallMs:a.wallMs,qaHeap:a.qaHeap||null,nightAudit:a.nightAudit||null},candidate:{time:b.time,winner:b.winner,score:b.score,baseHp:b.baseHp,wallMs:b.wallMs,qaHeap:b.qaHeap||null,nightAudit:b.nightAudit||null},delta:changes,metricDelta,winnerChanged:a.winner!==b.winner,durationPercent:a.time?+(100*(b.time-a.time)/a.time).toFixed(2):null});
 }
 return {baselineIndex,candidateIndex,pairs,regressions,notes:['Winner and duration are diagnostic, not automatically regressions.','Headless wall-time and optional JS heap are not physical-device FPS.','Old logs may omit explicit pet choice and heap; absent measurements stay null.']};
}
if(process.argv[2]==='--compare'){
 try{const r=compareLogs(process.argv[3],process.argv[4]);console.log(JSON.stringify(r,null,2));process.exitCode=r.regressions.length?1:0}
 catch(e){console.error('QA compare: '+e.message);process.exitCode=2}return;
}

const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const origin=process.env.QA_ORIGIN||'https://last-city-classic.pages.dev', cases=(process.argv[2]||'0:0:137').split(',').map(x=>x.split(':').map(Number));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
 try{
 console.log('PACE_ENV '+JSON.stringify({browser:browser.version(),node:process.version,platform:process.platform,arch:process.arch,cpu:require('node:os').cpus()[0]?.model??null,logicalCPUs:require('node:os').cpus().length}));
 const speeds=(process.env.QA_SPEEDS||'30').split(',').map(Number);
 assert.ok(speeds.every(n=>[1,3,8,15,30].includes(n)));
 const maxSeconds=+(process.env.QA_SECONDS||2400),scenario=process.env.QA_SCENARIO||'start',qaMemory=process.env.QA_MEMORY==='1';
 assert.ok(maxSeconds>0&&maxSeconds<=2400);
 assert.ok(['start','pet-scout'].includes(scenario));
 const teamCombo=process.env.QA_TEAM_COMBO||"auto";assert.ok(["auto","0","1"].includes(teamCombo));
 const evolutionChoice=process.env.QA_EVOLUTION||null;assert.ok(evolutionChoice===null||['normal','frequent','burst','signature'].includes(evolutionChoice));
 const heroSlot=Number(process.env.QA_HERO_SLOT||0);assert.ok(Number.isInteger(heroSlot)&&heroSlot>=0&&heroSlot<5);
 const roster=process.env.QA_PET_ROSTER?.split(',')||null;assert.ok(!roster||roster.length===10&&roster.every(x=>/^[a-z]+$/.test(x)),'QA_PET_ROSTER must have ten species');
 const species=process.env.PET||'fox',nightOption=process.env.QA_NIGHT_HUNT||'auto',final04Option=process.env.QA_FINAL04||'auto';
 assert.ok(['0','1','auto'].includes(final04Option),'invalid QA_FINAL04');
 assert.ok(['0','1','auto'].includes(nightOption),'invalid QA_NIGHT_HUNT');
 for(const [map,team,seed] of cases){const runs=[];for(const speed of speeds){
 const paceCaseStart=Date.now();const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1280,height:760}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Object.defineProperty(performance,'now',{value:()=>0});let seed=137;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);});
 const externalPins=require('./pins.json').external,routeEvidence={external:{},blockedMedia:0,blockedExternal:[]};
 await page.route('**/*',async r=>{const u=r.request().url();if(/\.(?:mp3|ogg|wav|m4a|aac|flac|opus|mp4|webm)(?:\?|$)/i.test(u)){routeEvidence.blockedMedia++;return r.abort('blockedbyclient')}if(u.startsWith(origin+'/'))return r.continue();const pin=externalPins[u];if(!pin){routeEvidence.blockedExternal.push(u);return r.abort('blockedbyclient')}try{const response=await r.fetch({timeout:90000}),body=await response.body();assert.equal(response.status(),200);assert.equal(body.length,pin.bytes);assert.equal(crypto.createHash('sha256').update(body).digest('hex'),pin.sha256);routeEvidence.external[u]={bytes:body.length,sha256:pin.sha256};return r.fulfill({response,body})}catch(e){errors.push('external pin: '+e.message);return r.abort('blockedbyclient')}});

 await page.addInitScript({content: 'window.__classicQaNightSample='+sampleNightHunt.toString()+';window.__classicQaNightDamage='+recordNightDamage.toString()+';'});
 const res=await page.goto(origin+'/?v=fast-auto-qa&gpu=0'+(nightOption==='auto'?'':'&nightHunt='+nightOption)+(final04Option==='auto'?'':'&final04='+final04Option)+(teamCombo==='auto'?'':'&teamCombo='+teamCombo)+'&bridges=1',{waitUntil:'domcontentloaded',timeout:55000});
 const response=await res.body(), hash=crypto.createHash('sha1').update('blob '+response.length+'\0').update(response).digest('hex');
 console.log('HTML',hash);if(process.env.EXPECT_INDEX)assert.equal(hash,process.env.EXPECT_INDEX,'deployment changed');
 await page.waitForFunction(()=> typeof update==='function'&&typeof bot==='function'&&typeof window.ClassicHeroDrive?.reset==='function'&&!!document.querySelector('#lobby button'),null,{timeout:35000});
 const r=await page.evaluate(async ({map,team,seed,species,speed,maxSeconds,scenario,qaMemory,nightOption,evolutionChoice,teamCombo,heroSlot,roster})=>{
  let x=seed>>>0; Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
  soundOn=false; want3D=false; selected=team*5+heroSlot;(profile.companions??={})[selected]=species;if(roster){for(let i=0;i<10;i++)profile.companions[i]=roster[i];profile.companions[selected]=species;}mapPick=map;const beforePets=JSON.stringify(profile.pets);begin('classic',1,false,true);const dt=tickDuration;
  // Advance the actual match preparation, not a fabricated bypass.
  for(let i=0;typeof kickoffActive==='function'&&kickoffActive()&&i<Math.ceil(20/dt);i++)update(dt);
  if(typeof kickoffActive==='function'&&kickoffActive())throw Error('Kickoff did not finish');
  if(scenario==='pet-scout')player.petBattleXP=54;
  const initial={teams:[heroes.filter(h=>h.team===0).length,heroes.filter(h=>h.team===1).length],towers:towers.length,base:bases.map(x=>x.hp),pos:heroes.map(x=>[x.x,x.y]),profileMatches:profile.matches};if(heroSlot)initial.heroSlot=heroSlot;if(roster){initial.companions=heroes.map(h=>h.companionSpecies);if(initial.companions.some((s,i)=>s!==(i===selected?species:roster[i])))throw Error('QA roster not applied: '+JSON.stringify(initial.companions));}
  const metrics={},hits={},kills={},damage={},commands={},damageByCamp={},distanceByHero=heroes.map(()=>0),stuck={},positions=[],deathsByHero={},warns={},nearRivalTeamCombat={};
  // QA-only observation of the actual fixed-step game. No authoritative object is modified.
  // Graph references are serialized deterministically, preserving exact numeric values and cycles.
  const encodeGraph=root=>{const seen=new Map();function walk(v){
   if(v===null)return null;
   if(typeof v==='number')return Number.isFinite(v)&&!Object.is(v,-0)?v:['number',Object.is(v,-0)?'-0':String(v)];
   if(typeof v==='undefined')return ['undefined'];
   if(typeof v==='string'||typeof v==='boolean')return v;if(typeof v==='bigint')return ['bigint',String(v)];if(typeof v==='function')return ['function'];
   if(typeof v!=='object')return ['other',String(v)];
   if(seen.has(v))return ['ref',seen.get(v)];const id=seen.size;seen.set(v,id);
   if(Array.isArray(v))return ['array',id,v.map(walk)];
   if(v instanceof Map)return ['map',id,[...v].map(([k,x])=>[walk(k),walk(x)])];
   if(v instanceof Set)return ['set',id,[...v].map(walk)];
   if(ArrayBuffer.isView(v))return ['typed',id,v.constructor.name,Array.from(v,walk)];
   const proto=Object.getPrototypeOf(v);if(proto!==Object.prototype&&proto!==null)return ['opaque',id,Object.prototype.toString.call(v)];
   return ['object',id,Object.keys(v).sort().map(k=>[k,walk(v[k])])];
  }return JSON.stringify(walk(root))};
  const ids=new WeakMap();let nextId=1;const objectId=o=>{if(!o||typeof o!=='object')return 0;if(!ids.has(o))ids.set(o,nextId++);return ids.get(o)};
  const targetTrace={count:0,a:2166136261,b:2654435761},hitTrace={count:0,a:2166136261,b:2654435761};
  const mix=(h,row)=>{const s=JSON.stringify(row);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h.a=Math.imul(h.a^c,16777619)>>>0;h.b=(Math.imul(h.b^c,2246822519)+3266489917)>>>0}h.count++};
  let qaBotOwner=null;const defenseRows=[],defense={calls:0,farCalls:0,eligibleCalls:0,contacts:0,listLengths:0,nonHeroListCalls:0};
  const nearBefore=near;near=function(a,list,r,filter){const q=nearBefore(a,list,r,filter);if((a?.kind==='minion'||a?.kind==='siege')&&(r===115||r===175))mix(targetTrace,[time,objectId(a),a.team,a.kind,a.x,a.y,a.hp,r,objectId(q),q?.kind,q?.team,q?.x,q?.y,q?.hp]);
   if(qaBotOwner&&r===180&&a?.kind==='tower'&&a.team===qaBotOwner.team&&alive(a)&&towers.includes(a)){
    defense.calls++;defense.listLengths+=list.length;
    if(list.some(z=>z.kind!=='hero'))defense.nonHeroListCalls++;
    const d=D(qaBotOwner,a);
    if(d<550){
     defense.eligibleCalls++;if(q){if(q.kind!=='hero'||q.team===qaBotOwner.team||!alive(q)||!heroes.includes(q))throw Error('Invalid actual defense hero');defense.contacts++}
     defenseRows.push(JSON.stringify([time,qaBotOwner.team,qaBotOwner.i,towers.indexOf(a),d,q?heroes.indexOf(q):-1,q?62-d*.05:null]));
    }else defense.farCalls++;
   }
   return q};
  const authorityRows=[],traceRows=[];let nextAuthority=0;
  function captureAuthority(label){
   authorityRows.push(encodeGraph({label,time,score,over,settled,random:x,heroes,minions,towers,bases,camps,bosses,player,pet,foxes:classicFoxParty.foxes,night:nightHunt?.wolves??[],bridges:river?.bridgeState?.bridges,duel:duelSession,route,target,lockedTarget,pendingHits,fx,loot,flights,inventory,extraAtk,extraHp,spellCd,deaths,lordCaptures,lordSiege,navSearches,navExpanded,nextWave,nextChase,chaseUntil,goldTime,shownGold,autoUntil,economy:{coins:profile.coins,matches:profile.matches,wins:profile.wins,eggs:profile.eggs,challenge:profile.challenge}}));
   traceRows.push([label,time,targetTrace.count,targetTrace.a,targetTrace.b,hitTrace.count,hitTrace.a,hitTrace.b]);
  }
  const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(a.join('\n')))),x=>x.toString(16).padStart(2,'0')).join('');

  const nightSupported=typeof nightHuntEnabled==='function'&&typeof nightTargets==='function',nightEnabled=nightSupported&&nightHuntEnabled();
  if(nightOption==='1'&&!nightEnabled||nightOption==='0'&&nightEnabled)throw Error('Requested Night Hunt mode unavailable');
  const nightAudit={supported:nightSupported,enabled:nightEnabled,samples:0,maxActive:0,maxPacks:[0,0],heroContacts:0,damageByTeam:[0,0]};
  const records={spawn:{},clear:{},towerDown:[],baseOpen:[null,null],baseHit:[null,null],cap:[],maxOverlap:{depth:0},maxBlockedStreak:{s:0},maxPairOverlapStreak:{s:0},badGround:[],runout:[]};
  const add=(o,k,n=1)=>o[k]=(o[k]||0)+n;
  const comboAudit={enabled:typeof teamComboEnabled==='function'&&teamComboEnabled(),count:0,bonus:0,byTeam:[0,0],hero:0,pet:0,reactions:{},control:0};const beforeCombo=typeof comboFeedback==='function'?comboFeedback:null;
  if(teamCombo!=='auto'&&beforeCombo)comboFeedback=function(a,b,p){comboAudit.count++;comboAudit.bonus+=p.bonus;comboAudit.byTeam[a.team]++;comboAudit[p.source.kind]++;const reaction=p.reaction||"synergy";comboAudit.reactions[reaction]=(comboAudit.reactions[reaction]||0)+1;if(p.slow>0&&b.hp>0)comboAudit.control++;return beforeCombo(a,b,p)};
  if(teamCombo!=='auto'&&comboAudit.enabled!==(teamCombo==='1'))throw Error('Requested combo mode unavailable');
  const before=hit,botBefore=bot,ultBefore=heroUltimate,evolutionAudit={choice:evolutionChoice,chosenAt:null,casts:0,afterChoice:0};
  if(evolutionChoice)heroUltimate=function(h,es){const ok=ultBefore(h,es);if(ok&&h===player){evolutionAudit.casts++;if(h.heroEvolution)evolutionAudit.afterChoice++}return ok};
  hit=function(a,b,...p){const hp=b.hp, protectedBefore=b.kind==='tower'||b.kind==='base'?towerProtected(b):false;
   const nightProtectedBefore=nightEnabled&&a.kind==='nightWolf'&&b.kind==='hero'&&nightProtected(b);
   const isPet=a===player&&p[1]===pet;const result=before(a,b,...p);mix(hitTrace,[time,objectId(a),objectId(b),a.kind,b.kind,a.team,b.team,hp,b.hp,p[0]]);
   if(nightEnabled)window.__classicQaNightDamage(a,b,hp,nightProtectedBefore,metrics,nightAudit);
   if(isPet&&hp>b.hp){add(damageKinds,b.kind,hp-b.hp);if(p[0]===ClassicPetBattleProgress.profile(species)?.damage)procs.flameHits++;}
   if(b.hp<hp){const k=a.kind+'→'+b.kind;add(hits,k);add(damage,k,hp-b.hp);
    if(protectedBefore)add(metrics,'damagedProtectedStructure');
    if(b.kind==='camp')add(damageByCamp,b.species||b.name,hp-b.hp);
    if(a.kind==='hero'&&b.kind==='hero'&&a.team!==b.team){
      let nearby=[0,0];for(const h of heroes)if(alive(h)&&D(h,b)<245)nearby[h.team]++;if(nearby.every(n=>n>=2))add(nearRivalTeamCombat,'2v2+');
    }
    if(b.kind==='base')records.baseHit[b.team]??=+time.toFixed(2);
    if(b.hp<=0){
      add(kills,k);
      if(b.kind==='hero')add(deathsByHero,b.team*5+b.i);
      if(b.kind==='tower')records.towerDown.push([+time.toFixed(2),b.team,b.lane,b.rank]);
      if(b.kind==='camp'||b.kind==='guardian'||b.kind==='lord')add(records.clear,b.species||b.name);
      if(b.kind==='lord')records.cap.push([+time.toFixed(2),a.kind,a.team,a.i]);
    }
   }
   return result;
  };
  bot=function(h,dt){const prior=qaBotOwner;let v;qaBotOwner=h;try{v=botBefore(h,dt)}finally{qaBotOwner=prior}const k=h.aiHeal?'heal':h.aiPlan?.duty||(h.aiPlan?.target?.kind||h.aiPlan?.type||'none');add(commands,k);return v};
  if(player.companionSpecies!==species)throw Error('Expected fox: '+player.companionSpecies);const milestones={}, retained=[], procs={guard:0,slow:0,flame:0,flameHits:0}, damageKinds={};act('pet');if(!pet.summoned)throw Error('Summon failed');captureAuthority('initial');
  const heap=()=>Number.isFinite(performance.memory?.usedJSHeapSize)?performance.memory.usedJSHeapSize:null;const startHeap=qaMemory?heap():null;const t0=Date.now(); let nextSample=0, steps=0;const pairStreak=new Map(),blockedStreak=new Map(),lastBossAlive=new Set(),lastBossWarn=new Map();
  try{
   while(!over&&time<maxSeconds){
    for(let n=0;n<speed&&!over&&time<maxSeconds;n++){
     const living=alive(player), old=player.petBattleXP;
     const prior=[pet.guardReadyAt,pet.slowReadyAt,pet.flameReadyAt];
     if(living){
       if(evolutionChoice&&player.lv>=5&&evolutionAudit.chosenAt===null&&chooseHeroEvolution(player,evolutionChoice))evolutionAudit.chosenAt=+time.toFixed(2);
       bot(player,dt);
       if(steps%15===0&&player.petCd<=time&&heroes.some(z=>z.team!==side&&alive(z)&&D(player,z)<200&&lineClear(player,z)))act('pet');
       if(steps%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');
     }
     update(dt);steps++;
     if(pet.guardReadyAt!==prior[0])procs.guard++;if(pet.slowReadyAt!==prior[1])procs.slow++;if(pet.flameReadyAt!==prior[2])procs.flame++;
     if(!living&&alive(player))retained.push([old||0,player.petBattleXP||0]);
     if(player.petBattleLevel>1)milestones[player.petBattleLevel]??=+time.toFixed(2);
   
    if(time+1e-6<nextSample)continue; nextSample+=.25;if(time+1e-6>=nextAuthority){captureAuthority('sample');nextAuthority+=1;}
    if(steps%5000===1)console.log('simTick',map,team,time);
    if(nightEnabled)window.__classicQaNightSample(nightTargets(),w=>free(w.x,w.y,w.bodyRadius),w=>ClassicNightHunt.dryFootprint(river,w.x,w.y,w.bodyRadius),metrics,nightAudit);
    for(let i=0;i<2;i++)if(!towerProtected(bases[i]))records.baseOpen[i]??=+time.toFixed(2);
    for(const z of camps.concat(bosses)){if(alive(z)&&!lastBossAlive.has(z)){add(records.spawn,z.species||z.name);lastBossAlive.add(z)}else if(!alive(z))lastBossAlive.delete(z);const w=z.warning??z.attackTelegraph;if(w&&lastBossWarn.get(z)!==w){add(warns,z.species||z.name);lastBossWarn.set(z,w)}}
    const nextPairs=new Map();
    for(let i=0;i<heroes.length;i++){
     const h=heroes[i];if(!alive(h)){positions[i]=null;blockedStreak.delete(i);continue}
     let d=positions[i]?D(h,positions[i]):null;positions[i]={x:h.x,y:h.y};
     if(d!==null&&d<100) distanceByHero[i]+=d;
     if(!free(h.x,h.y,heroRadius(h))){add(metrics,'blockedTerrainSamples');if(records.badGround.length<8)records.badGround.push([+time.toFixed(2),i,Math.round(h.x),Math.round(h.y)]);}
     for(let k=i+1;k<heroes.length;k++){const q=heroes[k];if(!alive(q))continue;const depth=heroRadius(h)+heroRadius(q)-D(h,q);if(depth>2){add(metrics,'heroOverlapSamples');if(depth>records.maxOverlap.depth)records.maxOverlap={depth:+depth.toFixed(2),pair:[i,k],time:+time.toFixed(2),positions:[[h.x,h.y],[q.x,q.y]]};const key=i+':'+k,st=(pairStreak.get(key)||0)+.25;nextPairs.set(key,st);if(st>records.maxPairOverlapStreak.s)records.maxPairOverlapStreak={s:st,pair:[i,k],time:+time.toFixed(2)};}}
     let q=h.aiPlan?.target;const moving=h!==player&&(h.aiHeal?D(h,bases[h.team])>117:h.aiPlan?.type==='lane'||h.aiPlan?.type==='retreat'||h.aiPlan?.type==='escort'?q&&D(h,q)>15:h.aiPlan?.type==='fight'?alive(q)&&(D(h,q)>basicAttackRange(h,q)+2||!lineClear(h,q)):h.aiPlan?.type==='gold'&&q&&D(h,q)>20);
     const last=blockedStreak.get(i),key=h.aiHeal?'heal':(h.aiPlan?.type||'')+' '+(q?.kind||'');
     const s=moving&&d!==null&&d<.30?(last?.key===key?last.s:0)+.25:0;blockedStreak.set(i,{s,key});
     if(s>records.maxBlockedStreak.s)records.maxBlockedStreak={s,hero:i,key,time:+time.toFixed(2),pos:[Math.round(h.x),Math.round(h.y)],target:q?[Math.round(q.x),Math.round(q.y)]:null};
    }
    pairStreak.clear();for(const [k,v] of nextPairs)pairStreak.set(k,v);
    }
   }
  }finally{hit=before;bot=botBefore;heroUltimate=ultBefore;near=nearBefore;if(beforeCombo)comboFeedback=beforeCombo;}
  const final={xp:player.petBattleXP||0,level:player.petBattleLevel||1,coins:player.gold};
  const out={map,name:M.name,team,seed,dt,speed,scenario,species,maxSeconds,nightAudit,qaHeap:qaMemory?{start:startHeap,end:heap()}:null,initial,time:+time.toFixed(2),wallMs:Date.now()-t0,over,settled,winner:bases[1].hp<=0?0:bases[0].hp<=0?1:null,baseHp:bases.map(b=>b.hp),score,towersDown:towers.filter(t=>!alive(t)).length,navSearches,navExpanded,profileMatches:profile.matches,result:$('result').querySelector('h2')?.textContent||null,metrics,hits,kills,commands,damageByCamp,distanceByHero:distanceByHero.map(Math.round),nearRivalTeamCombat,warns,lordCaptures,records,final,milestones,retained,procs,damageKinds};
  captureAuthority('terminal');out.authority={schema:'minion-los-115-v1',sampleCount:authorityRows.length,sha256:await digest(authorityRows),traceSampleCount:traceRows.length,traceSha256:await digest(traceRows.map(r=>JSON.stringify(r))),targetTrace:{...targetTrace},hitTrace:{...hitTrace}};
  out.defenseWitness={...defense,orderedEligibleSha256:await digest(defenseRows),rows:defenseRows.length};
  if(teamCombo!=='auto')out.combo=comboAudit;
  if(evolutionChoice){out.evolution={...evolutionAudit,final:player.heroEvolution??null};if(over&&player.lv>=5&&evolutionAudit.chosenAt===null)throw Error("Evolution was not selected")};
  out.finalProfileChanged=beforePets!==JSON.stringify(profile.pets);
  $('result').querySelector('[data-action="retry"],#again')?.click();
  out.reset={time,xp:player.petBattleXP||0,level:player.petBattleLevel||1,summoned:pet.summoned};
  return out;
 },{map,team,seed,species,speed,maxSeconds,scenario,qaMemory,nightOption,evolutionChoice,teamCombo,heroSlot,roster});runs.push(r);console.log('ROUTE_EVIDENCE '+JSON.stringify(routeEvidence));console.log(JSON.stringify(r)); assert.deepEqual(r.initial.teams,[5,5]);assert.equal(r.initial.towers,18);if(r.over){assert.ok(r.settled&&r.winner!==null);assert.equal(r.profileMatches,r.initial.profileMatches+1);assert.equal(r.result,r.winner===team?'ПОБЕДА':'ПОРАЖЕНИЕ');assert.deepEqual(r.reset,{time:0,xp:0,level:1,summoned:false});}else assert.ok(maxSeconds<2400&&r.time+.01>=maxSeconds&&!r.settled,'match did not reach a natural victory before the limit');assert.equal(r.finalProfileChanged,false);assert.ok(!r.metrics.damagedProtectedStructure);assert.ok(!r.metrics.wolfProtectedHeroDamage);assert.ok(r.nightAudit.maxActive<=10&&r.nightAudit.maxPacks.every(n=>n<=5));assert.deepEqual(errors,[]);await page.close();console.log('PACE_CASE '+JSON.stringify({speed,wallMs:Date.now()-paceCaseStart,matchWallMs:r.wallMs,simulatedSeconds:r.time}));}
 const signature=({initial,profileMatches,wallMs,speed,qaHeap,...r})=>r;
 for(const run of runs.slice(1))assert.deepEqual(signature(run),signature(runs[0]),'fixed-tick state differs at x'+run.speed);
 console.log(JSON.stringify({match:[map,team,seed],speedResults:runs.map(r=>({speed:r.speed,simulatedSeconds:r.time,wallMs:r.wallMs,fasterThanRealtime:r.time/(r.wallMs/1000)}))}));
 }
 console.log('PASS fixed-step Classic 5v5 QA');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
