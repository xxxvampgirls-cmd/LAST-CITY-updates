const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu']});
try{const p=await browser.newPage({viewport:{width:844,height:390}}),issues=[];p.on('pageerror',e=>issues.push(e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
await p.route('**/*',r=>{const u=new URL(r.request().url()),n=u.pathname==='/'?'index.html':u.pathname.slice(1),f=path.join(root,n);if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:n.endsWith('.html')?'text/html; charset=utf-8':n.endsWith('.js')||n.endsWith('.mjs')?'text/javascript':'application/octet-stream'});return r.fulfill({status:404,body:''})});
await p.goto('https://last-city-classic.pages.dev/?bridges=1&gpu=0',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>!!window.LAST_CITY_TEST);
{
const rows=await p.evaluate(()=>{
 const priorSide=$('side').value,rows=[];
 for(const team of [0,1]){
 mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;$('side').value=String(team);reset(0);while(kickoffActive())update(1/60);
 if(!river.bridgeState)return {enabled:false};
 const state=river.bridgeState,[a,b,c]=state.bridges,loc=(z,l)=>({x:z.x+z.c*l,y:z.y+z.s*l});
 const before={gold:player.gold,xp:player.xp,score:score.slice()};time=179;hit(player,a,99999);const early=a.hp===a.max;
 time=181;Object.assign(player,loc(a,0));hit(player,a,99999);const closing=a.phase;
 player.navPath=[loc(a,120)];target=loc(a,120);route=[target];advanceBridges(1/60);const safe=free(player.x,player.y,heroRadius(player));
 // finish evacuation away from deck by the actual movement path, with bots away.
 for(let i=0;i<240;i++){time+=1/60;advanceBridges(1/60);}
 const closed=a.phase,walkable=free(a.x,a.y),playerSafe=free(player.x,player.y,heroRadius(player));
 const p0=loc(a,-105),p1=loc(a,105);const alt=findRoute(p0,p1);let prev=p0;const legal=alt.every(q=>{let ok=direct(prev,q);prev=q;return ok;});
 const owner=a.destroyedByTeam;
 // Isolate bridge assignment and waiting from nearby hero combat after testing actual evacuation.
 for(const h of heroes)Object.assign(h,nearestFree(along(paths[0],h.team?.95:.05),heroRadius(h)));
 const own=obj(bridgeNearBank(a,team,130),'minion',team,72,{lane:a.id,f:.4,speed:86});
 const enemy=obj(bridgeNearBank(a,1-team,130),'minion',1-team,72,{lane:a.id,f:.4,speed:86});
 minions=[own];let waitFrames=0,ownAssigned=false,ownProgress=0,ownLegal=true,ownDetour=false;
 for(let i=0;i<60;i++){time+=1/60;advanceBridges(1/60);ownAssigned||=!!own.bridgeJob;ownProgress=Math.max(ownProgress,a.repair||0);if(bridgeWaitStep(own,1/60))waitFrames++;ownDetour||=!!bridgeDetour(own,paths[a.id]);ownLegal&&=free(own.x,own.y,10)&&!state.onDeck(a,own);}
 const waited=waitFrames===60&&ownLegal&&!ownDetour&&own.bridgeAlternate==null&&D(own,bridgeNearBank(a,team,140))<=13&&river.bank(own.x,own.y)*river.bank(bases[team].x,bases[team].y)>0;
 minions=[own,enemy];let progress=0,opponentAssigned=false;
 for(let i=0;i<1800;i++){time+=1/60;advanceBridges(1/60);ownAssigned||=!!own.bridgeJob;opponentAssigned||=enemy.bridgeJob?.id===a.id;if(own.bridgeJob)bridgeBuilderStep(own,1/60);if(enemy.bridgeJob)bridgeBuilderStep(enemy,1/60);progress=Math.max(progress,a.repair||0);}
 const repaired=a.phase==='immune'||a.phase==='open',released=!state.shouldWait(a,own)&&a.destroyedByTeam===null;
 rows.push({team,playerTeam:player.team,owner,enabled:true,early,closing,closed,walkable,safe,playerSafe,legal,alt:alt.length,ownAssigned,ownProgress,waited,assigned:opponentAssigned,progress,repaired,released,gold:player.gold===before.gold,xp:player.xp===before.xp,score:JSON.stringify(score)===JSON.stringify(before.score)});
 }
 $('side').value=priorSide;return rows;
});
console.log(JSON.stringify({rows,issues}));assert.equal(rows.length,2,'both teams exercise actual bridge ownership');for(const row of rows){assert.equal(row.enabled,true,'flag creates battle bridge state');assert.equal(row.early,true);assert.equal(row.closing,'closing');assert.equal(row.closed,'closed');assert.equal(row.walkable,false);assert.equal(row.safe,true);assert.equal(row.playerSafe,true);assert.ok(row.alt>0&&row.legal,'alternate path is nonempty and every direct segment legal');assert.equal(row.playerTeam,row.team);assert.equal(row.owner,row.team,'final hit owns closed bridge');assert.equal(row.ownAssigned,false,'destroyer minion never receives repair assignment');assert.equal(row.ownProgress,0,'destroyer alone cannot repair');assert.equal(row.waited,true,'destroyer lane minion waits legally on own bank without detour');assert.ok(row.assigned&&row.progress>=.99&&row.repaired&&row.released,'actual opposing builder approaches then restores span and releases waiting ownership');assert.ok(row.gold&&row.xp&&row.score,'bridge damage must not award hero or economy stats');}assert.deepEqual(issues,[]);

}

{
const row=await p.evaluate(()=>{
 mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;reset(0);while(kickoffActive())update(1/60);
 const state=river.bridgeState,b=state.bridges[1];time=181;nextWave=99999;
 for(const h of heroes)Object.assign(h,nearestFree(along(paths[1],h.team?.95:.05),heroRadius(h)));
 stepPartyFox(.08);const fox=classicFoxParty.foxes[1],enemy=heroes[5];
 Object.assign(player,bridgePoint(b,-57,-8));Object.assign(enemy,bridgePoint(b,52,7));
 Object.assign(pet,bridgePoint(b,-25,20),{summoned:true,isPet:true});Object.assign(fox,bridgePoint(b,8,-20),{visible:true,ownerAlive:true});
 const ordinary=obj(bridgePoint(b,-8,5),'minion',0,72,{lane:1,f:.5,speed:86}),siege=obj(bridgePoint(b,24,7),'siege',1,800,{lane:1,f:.5,speed:95,siegeLord:true});
 const entrant=obj(bridgePoint(b,-120,0),'minion',0,72,{lane:1,f:.47,speed:86});minions=[ordinary,siege,entrant];
 const units=[player,enemy,pet,fox,ordinary,siege];const start=units.map(q=>({x:q.x,y:q.y}));const initial=units.every(q=>state.onDeck(b,q));
 // Player's queued tap route is from the occupied span toward the far bank.
 target=bridgeNearBank(b,1,160);route=[target];
 const before=player.gold;hit(player,b,99999);
 let illegal=0,entry=0,maxJump=0;const dt=1/60;
 for(let n=0;n<660;n++){time+=dt;const old=units.map(q=>({x:q.x,y:q.y}));
   advanceBridges(dt);move(entrant,bridgePoint(b,0),86*dt);
   if(state.onDeck(b,entrant))entry++;
   for(let i=0;i<units.length;i++){if(river.blocked(units[i].x,units[i].y))illegal++;maxJump=Math.max(maxJump,D(old[i],units[i]));}
   if(b.phase==='closed')break;
 }
 return {initial,phase:b.phase,illegal,entry,maxJump,evacuated:units.map(q=>!state.onDeck(b,q)),playerGold:player.gold===before,routeCount:route.length,positions:units.map(q=>[Math.round(q.x),Math.round(q.y)])};
});
console.log(JSON.stringify({row,issues}));assert.ok(row.initial&&row.phase==='closed'&&row.evacuated.every(Boolean)&&row.illegal===0&&row.entry===0&&row.maxJump<5,'simultaneous occupied span safely clears all actors and rejects new entrants without relocation');assert.equal(row.playerGold,true);assert.deepEqual(issues,[]);

}

{
const row=await p.evaluate(()=>{
 mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;reset(0);while(kickoffActive())update(1/60);
 const state=river.bridgeState,b=state.bridges[1],a=bridgeNearBank(b,0,112),z=bridgeNearBank(b,1,112);
 time=181;state.damage(b,99999,time);state.step(184,[],[]);time=184;
 // Individually measure actual travel without combat confounding the river test.
 for(const h of heroes)Object.assign(h,nearestFree(along(paths[1],h.team?.95:.05),heroRadius(h)));
 towers.forEach(t=>t.hp=0);minions=[];const result=[];
 const otherSide=q=>river.bank(q.x,q.y)*river.bank(a.x,a.y)<0;
 for(const siege of [false,true]){
  const u=obj(a,siege?'siege':'minion',0,800,{lane:1,f:.48,speed:95,siegeLord:siege});
  let n=0,maxStep=0,illegal=0,detours=0;
  for(;n<1300&&!otherSide(u);n++){time+=.05;let old={x:u.x,y:u.y};const q=bridgeDetour(u,paths[1]);if(q)detours++;navigate(u,q||z,u.speed*.05);maxStep=Math.max(maxStep,D(old,u));if(!free(u.x,u.y,siege?22:10))illegal++;}
  // Resume original lane progression once alternate crossing is traversed.
  bridgeDetour(u,paths[1]);result.push({kind:siege?'lord':'minion',crossed:otherSide(u),n,detours,maxStep,illegal,f:u.f,alternate:u.bridgeAlternate??null});
 }
 const h=player;Object.assign(h,z);const pet0={...a,summoned:true,isPet:true,angle:0,state:'return',stuck:0,think:0,biteAt:0,contact:0};
 Object.assign(pet,pet0);let n=0,max=0,illegal=0;const teleports=pet.teleports||0;
 for(;n<1400&&!otherSide(pet);n++){time+=.05;const old={x:pet.x,y:pet.y};freePetAI(h,pet,.05);max=Math.max(max,D(old,pet));if(!free(pet.x,pet.y,10))illegal++;}
 result.push({kind:'summonedPet',crossed:otherSide(pet),n,max,illegal,teleports:(pet.teleports||0)-teleports});
 // Real party companion controller, same closed crossing, owner fixed on far bank.
 stepPartyFox(.05);const f=classicFoxParty.foxes.find(q=>q.ownerId===side*5+selected%5);
 Object.assign(f,a,{visible:true,path:[],pathCursor:0,waypoint:null,goal:null,trail:[],nextRoute:0,nextProbe:0,nextDecision:0,nextMove:0,stuck:0});
 pet.summoned=false;n=0;max=0;illegal=0;
 for(;n<1600&&!otherSide(f);n++){time+=.05;const old={x:f.x,y:f.y};stepPartyFox(.05);max=Math.max(max,D(old,f));if(!free(f.x,f.y,6))illegal++;}
 result.push({kind:'partyPet',crossed:otherSide(f),n,max,illegal});
 return {result,phase:b.phase};
});
console.log(JSON.stringify({row,issues}));assert.ok(row.result.every(x=>x.crossed&&x.illegal===0),'all actual agents traverse a legal alternative crossing');assert.ok(row.result.filter(x=>x.kind==='lord'||x.kind==='minion').every(x=>x.detours>0&&x.f>.5&&x.alternate===null),'lane progress resumes');assert.equal(row.result.find(x=>x.kind==='summonedPet').teleports,0,'summoned pet must not use catchup teleport as bridge reroute');assert.ok(row.result.filter(x=>x.kind.endsWith('Pet')).every(x=>x.max<20),'companion movement continuous');assert.deepEqual(issues,[]);

}

{
const row=await p.evaluate(()=>{
 mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;reset(0);while(kickoffActive())update(1/60);
 const state=river.bridgeState,b=state.bridges[1];time=181;state.damage(b,99999,time);state.step(184,[],[]);time=184;
 const routes=[];
 for(const team of [0,1])for(const k of [-200,-80,0,90,205,340]){
  const own=bridgeNearBank(b,team,110),other=bridgeNearBank(b,1-team,110);
  const a=nearestFree({x:own.x+b.s*k,y:own.y-b.c*k},16),z=nearestFree({x:other.x+b.s*(k*.7),y:other.y-b.c*(k*.7)},16);
  const before=navExpanded,t=performance.now(),route=findRoute(a,z,16),ms=performance.now()-t;
  let q=a;const legal=route.length>0&&route.every(r=>{const ok=direct(q,r,16);q=r;return ok});
  routes.push({team,k,legal,waypoints:route.length,expanded:navExpanded-before,ms});
 }
 return {routes,expanded:routes.reduce((n,x)=>n+x.expanded,0),ms:routes.reduce((n,x)=>n+x.ms,0)};
});
console.log(JSON.stringify({row,issues}));assert.ok(row.routes.every(x=>x.legal),'all 12 actual grid routes use a legal remaining crossing');assert.ok(row.expanded<=20000,'avoid costly whole-map search by routing via known open crossings');assert.deepEqual(issues,[]);

}

{
const row=await p.evaluate(()=>{
 mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;reset(0);while(kickoffActive())update(1/60);
 const state=river.bridgeState,results=[];
 for(const team of [0,1]){
  const b=state.bridges[team],other=state.bridges[1-team],h=heroes.find(q=>q.team===team&&q!==player&&q.spec.range>=50);
  if(team){state.bridges[0].phase='open';state.bridges[0].hp=state.bridges[0].max;}
  for(const q of heroes)Object.assign(q,nearestFree(along(paths[1],q.team?.95:.05),heroRadius(q)));
  Object.assign(h,bridgeNearBank(b,team,100));h.hp=h.max;h.aiHeal=false;h.aiPlan=null;h.bridgeThinkAt=0;h.bridgePlan=null;h.cd=0;
  time=210+team*20;
  const far=bridgeNearBank(b,1-team,105);
  minions=[-30,0,30].map(i=>obj({x:far.x+i*b.s,y:far.y-i*b.c},'minion',1-team,72,{lane:team,f:.5,speed:86}));
  const before=b.hp;let attacked=0,planned=0;
  for(let i=0;i<500&&b.hp===before;i++){time+=.05;const chose=bridgeBotAction(h,.05);if(chose)planned++;resolveHits();if(h.strikeEnd>time)attacked++;}
  results.push({team,before,after:b.hp,planned,attacked,protected:towerProtected(bases[1-team])});
 }
 return results;
});
console.log(JSON.stringify({row,issues}));assert.ok(row.every(x=>x.planned>0&&x.attacked>0&&x.after<x.before&&x.protected),'both teams choose defensively useful attack on actual bridge and hit');assert.deepEqual(issues,[]);

}

{
const row=await p.evaluate(()=>{
 mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;reset(0);while(kickoffActive())update(1/60);
 const state=river.bridgeState,b=state.bridges[1];time=181;state.damage(b,99999,time);state.step(183.1,[],[]);time=184;
 for(const h of heroes)Object.assign(h,nearestFree(along(paths[1],h.team?.95:.05),heroRadius(h)));
 const u=obj(nearestFree(along(paths[1],.30),10),'minion',0,72,{lane:1,f:.30,speed:86});minions=[u];
 const prior=D(u,bridgeNearBank(b,0,104));advanceBridges(1/60);const assigned=u.bridgeJob?.id===1;
 let n=0;for(;n<1500&&b.repair<.99;n++){time+=.05;advanceBridges(.05);bridgeBuilderStep(u,.05)}
 return {prior,assigned,repair:b.repair,phase:b.phase,n};
});
console.log(JSON.stringify({row,issues}));assert.ok(row.prior>300&&row.assigned&&row.repair>=.99,'a distant lane minion takes the builder job and restores passage');assert.deepEqual(issues,[]);

}

// The opt-in bridge action explains who attacks and names the actual bridge.
{
 const result=await p.evaluate(()=>{
  mode='classic';mapPick=0;selected=0;inMatch=true;want3D=false;paused=false;over=false;menuOpen=false;exitOpen=false;rotateBlocked=false;reset(0);while(kickoffActive())update(1/60);
  const b=river.bridgeState.bridges[1];Object.assign(player,bridgeNearBank(b,side,68));player.cd=0;time=179;syncDuelUI();
  const early=bridgeAttackButton.disabled&&bridgeAttackButton.textContent.includes('3:00');
  time=181;syncDuelUI();const ready=!bridgeAttackButton.disabled&&bridgeAttackButton.textContent.includes('мост 2')&&bridgeAttackButton.textContent.includes('520/520')&&tacticButton.classList.contains('bridge-ready');
  bridgeAttackButton.click();
  const locked=lockedTarget===b;
  for(let i=0;i<240&&b.hp===b.max;i++){time+=1/60;combatStep(1/60,false);resolveHits();}
  syncDuelUI();const named=b.lastHitName===player.spec.name&&b.lastHitAt<=time&&b.hp<b.max&&bridgeAttackButton.textContent.includes(Math.ceil(b.hp)+'/520');
  return {early,ready,locked,named,hp:b.hp};
 });
 console.log(JSON.stringify({bridgeAction:result}));assert.ok(result.early&&result.ready&&result.locked&&result.named,'bridge control announces real named target and real hitter, never enables before 3:00');
}
const disabled=await p.evaluate(()=>{bridgeExperimental=false;mode='classic';reset(0);const sameMap=!river?.bridgeState;bridgeExperimental=true;reset(1);return [sameMap,!river?.bridgeState];});
assert.deepEqual(disabled,[true,true],'feature disabled and other maps stay unchanged');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
