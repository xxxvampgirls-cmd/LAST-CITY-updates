// Reuses original PR225 deterministic accelerated game loop and native PNG capture.
export async function captureNaturalMatch(page,dir,commit,capture,{onProgress=()=>{},maxChunks=480,maxCombatShots=4}={}){
 const rows=[],shots=[],effectAttempts={};
 await page.evaluate(()=>{paused=false;freezeUntil=0;accumulator=0});
 for(let i=0;i<maxChunks;i++){
  const wanted=['projectiles','impacts','respawns','dashes'].filter(k=>(effectAttempts[k]||0)<2);
  const row=await page.evaluate(wanted=>{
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
    const seen=window.__factoryFrames||{};
    for(const f of fx){if(!f.a||D(f.a,player)>420)continue;
     let k=f.projectile===true&&f.style===8&&[3,5].includes(f.w)&&[0,1].includes(f.team)&&!f.mode&&!f.radius&&!f.slash&&!f.destruction&&Number.isFinite(f.windup)&&Math.abs(f.max-f.windup-.09)<1e-6?'projectiles':f.mode==='rise'&&f.reach===38&&f.max===.86?'respawns':f.mode==='impact'&&f.reach===19&&f.max===.26&&[0,1,3,4,5,6,7,9].includes(f.style)?'impacts':f.mode==='dash'&&f.reach===42&&f.max===.26&&f.style===heroStyle(player)?'dashes':null;
     if(k&&wanted.includes(k)&&!seen[k]){effectWitness={kind:k,time,x:f.a.x,y:f.a.y,style:f.style};break}
    }
    if(effectWitness)break;
   }
   const s=LAST_CITY_TEST.state(),base=bases.find(t=>t.hp<=0);
   const nearby=alive(player)&&heroes.some(h=>h.team!==player.team&&alive(h)&&Math.hypot(h.x-player.x,h.y-player.y)<280);
   return {over,events,nearby,effectWitness,bases:bases.map(t=>t.hp),winner:base?1-base.team:null,time:s.time,score:s.score,minions:s.minions,heroes:s.heroes.map(h=>[h.x,h.y,h.hp,h.hp<=0]),phase:LAST_CITY_TEST.performance().stats?.dayNight?.phase};
  },wanted);
  rows.push(row);
  if(!row.over&&(row.effectWitness||row.nearby&&shots.filter(s=>!s.checkpoint?.effectWitness).length<maxCombatShots)){
   if(row.effectWitness)effectAttempts[row.effectWitness.kind]=(effectAttempts[row.effectWitness.kind]||0)+1;
   // Freeze only for real frame capture, then resume original simulation.
   const saved=await page.evaluate(()=>{const s={paused,freezeUntil,accumulator};paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;return s});
   try{
    const frame=await capture(page,dir,'natural-combat-'+i,{scenario:'NATURAL_5X5_COMBAT',time:row.time,nearEnemy:row.nearby,effectWitness:row.effectWitness},commit);frame.site='natural-combat';shots.push(frame);
   }finally{await page.evaluate(s=>{paused=s.paused;freezeUntil=s.freezeUntil;accumulator=s.accumulator},saved)}
  }
  if(i%20===0||row.over)await onProgress({rows,shots});
  if(row.over)break;
  if(i>2&&row.time<=rows[i-2].time)throw Error('simulation stalled');
 }
 const last=rows.at(-1);
 return {rows,shots,complete:!!last?.over&&[0,1].includes(last.winner),limitation:'accelerated natural match; sampled original PNGs, not physical FPS or video'};
}
