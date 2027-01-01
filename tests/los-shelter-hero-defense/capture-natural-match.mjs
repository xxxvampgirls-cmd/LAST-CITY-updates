// Reuses original PR225 deterministic accelerated game loop and native PNG capture.
// Contact candidate capture only on actual naturally emitted records.
import {captureContactAtCurrentFrame} from './capture-contact.mjs';
export async function captureNaturalMatch(page,dir,commit,capture,{onProgress=()=>{},maxChunks=480,maxCombatShots=4,observeContacts=true,observePriorFx=true}={}){
 const rows=[],shots=[],effectAttempts={},contactAttempts={},contactResults=[];
 await page.evaluate(()=>{paused=false;freezeUntil=0;accumulator=0});
 for(let i=0;i<maxChunks;i++){
  const wanted=(observePriorFx?['projectiles','impacts','respawns','dashes']:[]).filter(k=>(effectAttempts[k]||0)<2);
  const contactWanted=(observeContacts?['guard','heavy']:[]).filter(k=>(contactAttempts[k]||0)<2&&!contactResults.some(r=>r.kind===k&&r.status==='TECHNICAL_PASS_ART_PENDING'));
  const row=await page.evaluate(({wanted,contactWanted})=>{
   const events=[];let effectWitness=null;
   for(let j=0;j<100&&!over;j++){
    const hp=heroes.map(h=>alive(h));
    if(alive(player)){
     bot(player,.05);
     // Virtual player uses the existing gameplay input, not a synthesized FX.
     if(wanted.includes('dashes')&&player.dash<=time&&heroes.some(h=>h.team!==player.team&&alive(h)&&D(h,player)<180))act('dash');
    }
    update(.05);
    heroes.forEach((h,k)=>{
     if(!Number.isFinite(h.x+h.y+h.hp))throw Error('invalid actor state');
     if(alive(h)!==hp[k])events.push({time,hero:k,type:alive(h)?'respawn':'death'});
    });
    const contactMatch=(f,k)=>f&&f.a&&[0,1,3,4,5,6,7,9].includes(f.style)&&!f.radius&&!f.projectile&&!f.slash&&!f.destruction&&!f.readability&&f.emberBorn===undefined&&[f.a.x,f.a.y,f.angle,f.life].every(Number.isFinite)&&f.life>0&&f.life<=f.max&&(k==='guard'?f.mode==='guard'&&f.reach===19&&f.max===.26:f.mode==='crush'&&f.reach===38&&f.max===.48);
    for(const kind of contactWanted){const legal=fx.filter(f=>contactMatch(f,kind));if(legal.length===1&&D(legal[0].a,player)<200){effectWitness={kind,contact:true,time,x:legal[0].a.x,y:legal[0].a.y,style:legal[0].style};break}}
    if(effectWitness)break;
    const seen=window.__factoryFrames||{};
    for(const f of fx){if(!f.a||D(f.a,player)>420)continue;
     let k=f.projectile===true&&f.style===8&&[3,5].includes(f.w)&&[0,1].includes(f.team)&&!f.mode&&!f.radius&&!f.slash&&!f.destruction&&Number.isFinite(f.windup)&&Math.abs(f.max-f.windup-.09)<1e-6?'projectiles':f.mode==='rise'&&f.reach===38&&f.max===.86?'respawns':f.mode==='impact'&&f.reach===19&&f.max===.26&&[0,1,3,4,5,6,7,9].includes(f.style)?'impacts':f.mode==='dash'&&f.reach===42&&f.max===.26&&f.style===heroStyle(player)?'dashes':null;
     if(k&&wanted.includes(k)&&!seen[k]){effectWitness={kind:k,time,x:f.a.x,y:f.a.y,style:f.style};break}
    }
    if(effectWitness)break;
   }
   const s=LAST_CITY_TEST.state(),base=bases.find(t=>t.hp<=0);
   // Minion LOS candidate changes targeting only. Read actual live movement,
   // crossings and economy at the original chunk boundary; never force events.
   const bridges=river?.bridgeState,bridgeRows=(bridges?.bridges||[]).map(b=>({id:b.id,phase:b.phase,hp:b.hp,max:b.max,serial:b.serial,available:bridges.available(b),passable:bridges.isPassable(b)}));
   const invalidActors=heroes.concat(minions).filter(z=>![z.x,z.y,z.hp].every(Number.isFinite)).length;
   const invalidNav=heroes.concat(minions).reduce((n,z)=>n+(Array.isArray(z.navPath)?z.navPath.filter(v=>!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)).length:0),0);
   const blockedHero=heroes.filter(z=>alive(z)&&!free(z.x,z.y,heroRadius(z))).map(z=>({team:z.team,i:z.i,x:z.x,y:z.y,bridgeEvac:z.bridgeEvacAt===time}));
   const blockedMinion=minions.filter(z=>alive(z)&&!free(z.x,z.y,z.siegeLord?22:10)).map(z=>({team:z.team,lane:z.lane,x:z.x,y:z.y,bridgeEvac:z.bridgeEvacAt===time,bridgeWorking:!!z.bridgeWorking}));
   const stats=LAST_CITY_TEST.performance().stats;
   const c=$('artScene'),sInfo=modernRenderer.info(),u=new URLSearchParams(location.search),opts=$('classicQuality');
   const quality={requested:u.get('quality'),hud:classicHUD.quality,dom:opts?.value,stored:localStorage.getItem('last-city.classic.quality'),enginePreset:sInfo.quality,engineReportedResolution:sInfo.resolution,engineScale:sInfo.scale,mobile:sInfo.mobile,shadows:sInfo.shadows,longShadows:classicHUD.longShadows,frameCap:classicHUD.limit,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,canvasClient:[c.clientWidth,c.clientHeight],raw:[c.width,c.height],expectedNative:[Math.max(1,Math.round(c.clientWidth*devicePixelRatio/2)*2),Math.max(1,Math.round(c.clientHeight*devicePixelRatio/2)*2)],nativeFlag:u.get('native')};
   const audit={quality,invalidActors,invalidNav,navSearches,navExpanded,bridgeRows,available:bridgeRows.filter(b=>b.available).length,passable:bridgeRows.filter(b=>b.passable).length,blockedHero,blockedMinion,profile:{coins:profile.coins,matches:profile.matches,wins:profile.wins},playerGold:player.gold,rigs:stats?.riggedHeroes,renderedFrames:modernRenderer?.renderedFrames,backend:stats?.api,valid,settled};
   const nearby=alive(player)&&heroes.some(h=>h.team!==player.team&&alive(h)&&Math.hypot(h.x-player.x,h.y-player.y)<280);
   return {over,events,nearby,effectWitness,audit,bases:bases.map(t=>t.hp),winner:base?1-base.team:null,time:s.time,score:s.score,minions:s.minions,heroes:s.heroes.map(h=>[h.x,h.y,h.hp,h.hp<=0]),phase:LAST_CITY_TEST.performance().stats?.dayNight?.phase};
  },{wanted,contactWanted});
  rows.push(row);
  if(!row.over&&row.effectWitness?.contact){
   const k=row.effectWitness.kind;contactAttempts[k]=(contactAttempts[k]||0)+1;
   const result=await captureContactAtCurrentFrame(page,dir,commit,capture,{kind:k,label:'actual-contact-'+i});
   contactResults.push({kind:k,attempt:contactAttempts[k],...result});
  }else if(!row.over&&(row.effectWitness||row.nearby&&shots.filter(s=>!s.checkpoint?.effectWitness).length<maxCombatShots)){
   if(row.effectWitness)effectAttempts[row.effectWitness.kind]=(effectAttempts[row.effectWitness.kind]||0)+1;
   // Freeze only for real frame capture, then resume original simulation.
   const saved=await page.evaluate(()=>{const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s});
   try{
    const frame=await capture(page,dir,'natural-combat-'+i,{scenario:'NATURAL_5X5_COMBAT',time:row.time,nearEnemy:row.nearby,effectWitness:row.effectWitness},commit);frame.site='natural-combat';shots.push(frame);
   }finally{await page.evaluate(s=>{paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},saved)}
  }
  if(i%20===0||row.over)await onProgress({rows,shots,contactResults});
  if(row.over)break;
  if(i>2&&row.time<=rows[i-2].time)throw Error('simulation stalled');
 }
 const last=rows.at(-1);
 for(const k of (observeContacts?['guard','heavy']:[]))if(!contactResults.some(r=>r.kind===k))contactResults.push({kind:k,status:'HOLD',reason:'UNOBSERVED no unique actual eligible event in natural match'});
 return {rows,shots,contactResults,complete:!!last?.over&&[0,1].includes(last.winner),limitation:'accelerated natural match; sampled original PNGs, not physical FPS or video'};
}
