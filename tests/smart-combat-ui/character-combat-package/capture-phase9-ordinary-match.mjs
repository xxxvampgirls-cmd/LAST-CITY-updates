// Complement to the unchanged Phase9 diagnostic 25/26 HOLD: ordinary "/" only.
// This verifies the actual production startup + exact cache and natural authority.
// The richer diagnostic witnesses remain separate and are not re-run or regraded.
import {captureClassic} from './capture-next6-classic.mjs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export async function captureOrdinaryNatural(p,out,commit,save=()=>{}){
 const r={scope:'Ordinary-root actual native 5v5; original stock fixed ticks and stock bot for local hero, no gameplay/asset override; sparse native/HUD checkpoints, not continuous FPS',commit,status:'HOLD',samples:[],frames:[],errors:[]};
 let started=false;
 async function state(){return p.evaluate(()=>{const q=window.__ordinaryNatural,info=modernRenderer.info();return {time,over,paused,settled,heroCount:heroes.length,teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),score:score.slice(),bases:bases.map(b=>({team:b.team,hp:b.hp,max:b.max})),alive:heroes.map(h=>({id:h.team*5+h.i,x:h.x,y:h.y,hp:h.hp})),rigs:info.riggedHeroes,backend:info.api,phase:info.dayNight?.phase,renderedFrames:modernRenderer.renderedFrames,hits:q.hits,protectedHits:q.protectedHits,ticks:q.ticks,illegalProtected:q.illegalProtected};});}
 async function capture(label,checkpoint){
  const old=await p.evaluate(()=>{const old=paused;paused=true;return old});
  try{const f=await captureClassic(p,out,label,{...checkpoint,ordinaryRoot:true},commit);const name=label+'-hud.png',raw=await p.screenshot({path:join(out,name),animations:'allow'});f.hud={name,sha256:sha(raw),resolution:[raw.readUInt32BE(16),raw.readUInt32BE(20)]};r.frames.push(f);}finally{await p.evaluate(v=>{paused=v;accumulator=0;},old);}
  save(r);
 }
 try{
  r.initial=await p.evaluate(()=>{
   if(!inMatch||!active3D||assetLoading||kickoffActive()||paused||over||idx!==0||modernRenderer.info().riggedHeroes!==10)throw Error('ordinary native stock match unavailable');
   const q=window.__ordinaryNatural={hit,freeze:freezeUntil,accumulator,paused,hits:0,protectedHits:0,ticks:0,illegalProtected:[],step(){
    for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const c of camps.concat(bosses))if(c.species){rememberPose(c);c.lastTravel=c.travel;}if(pet.summoned)rememberPose(pet);rememberPose(cam);
    if(alive(player))bot(player,tickDuration);update(tickDuration);freezeUntil=Number.MAX_SAFE_INTEGER;this.ticks++;accumulator=0;
   },restore(){hit=this.hit;freezeUntil=this.freeze;paused=this.paused;accumulator=this.accumulator;delete window.__ordinaryNatural;}};
   // Pure observer: original hit executes once with original receiver and args.
   hit=function(a,b,...args){const before=b.hp,protectedBefore=(b.kind==='tower'||b.kind==='base')&&towerProtected(b),result=q.hit(a,b,...args);
    if(b.hp<before){q.hits++;if(protectedBefore){q.protectedHits++;if(q.illegalProtected.length<20)q.illegalProtected.push({time,target:b.kind,team:b.team,before,after:b.hp,x:b.x,y:b.y});}}
    return result;
   };
   freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0;clearAttack();route=[];target=null;joy.x=joy.y=0;
   return {time,profile:{hero:player.team*5+player.i,speed:Number($('speed').value),map:idx},teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),bases:bases.map(b=>({team:b.team,hp:b.hp,max:b.max})),flags:Object.fromEntries(new URLSearchParams(location.search)),version:CLASSIC_RELEASE,lab:CLASSIC_LAB_BUILD};
  });started=true;save(r);
  await capture('ordinary-match-start',await state());
  const thresholds=[120,300,480,660];let thresholdIndex=0;
  for(let batch=0;batch<120;batch++){
   const row=await p.evaluate(()=>{
    const q=window.__ordinaryNatural,before=time;
    for(let i=0;i<900&&!over&&time<1800;i++){
     q.step();
     if(heroes.some(h=>!Number.isFinite(h.x+h.y+h.hp))||bases.some(b=>!Number.isFinite(b.hp)))throw Error('nonfinite authoritative actor state');
    }
    return {before,time,over,ticks:q.ticks,hits:q.hits,protectedHits:q.protectedHits};
   });
   const sample=await state();r.samples.push(sample);r.final=sample;save(r);
   if(!row.over&&row.time<=row.before)throw Error('natural stock fixed-tick simulation stalled');
   if(!row.over&&thresholdIndex<thresholds.length&&row.time>=thresholds[thresholdIndex]){
    await capture('ordinary-match-'+thresholds[thresholdIndex]+'s',sample);thresholdIndex++;
   }
   if(row.over||row.time>=1800)break;
  }
  // Victory evidence remains genuine game state even if terminal renderer
  // transitions to settlement UI; do not manufacture a final battle frame.
  r.final=await state();
  const terminal=await p.screenshot({path:join(out,'ordinary-match-terminal.png'),animations:'allow'});r.terminal={name:'ordinary-match-terminal.png',sha256:sha(terminal),resolution:[terminal.readUInt32BE(16),terminal.readUInt32BE(20)]};
  const ff=r.final,bases=ff.bases,defeated=bases.filter(x=>x.hp<=0),winning=bases.filter(x=>x.hp>0);
  r.winner=ff.over&&defeated.length===1&&winning.length===1?winning[0].team:null;
  r.gates={stockNaturalVictory:ff.over===true&&ff.settled===true&&defeated.length===1&&winning.length===1&&r.winner!==null,realDamage:ff.hits>0,zeroProtectedDamage:ff.protectedHits===0&&ff.illegalProtected.length===0,monotonicRealTicks:ff.ticks>0&&ff.time>r.initial.time&&r.samples.every((s,i)=>i===0||s.ticks>r.samples[i-1].ticks&&s.time>r.samples[i-1].time),tenHeroRoster:r.initial.teams.join()==='5,5'&&ff.rigs===10&&r.samples.every(s=>s.heroCount===10&&s.teams.join()==='5,5'&&s.alive.every(a=>Number.isFinite(a.x+a.y+a.hp))),nativeStockFrames:r.frames.length>=3&&r.frames.every(f=>f.native&&f.commit===commit&&f.backend==='WebGL'&&f.checkpoint.rigs===10&&Math.abs(f.time-f.checkpoint.time)<1e-6),noError:r.errors.length===0,startingAuthority:r.initial.profile.speed===1&&r.initial.profile.map===0&&r.initial.version==='190.0'&&r.initial.bases.every(b=>b.hp===b.max)};
  r.status=Object.values(r.gates).every(Boolean)?'ORDINARY_NATURAL_AUTHORITY_PASS':'HOLD';
 }catch(e){r.errors.push(e.stack||e.message);}
 finally{if(started)await p.evaluate(()=>window.__ordinaryNatural?.restore()).catch(()=>{});save(r);}
 return r;
}
