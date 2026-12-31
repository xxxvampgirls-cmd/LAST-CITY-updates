import {captureClassic} from './capture-classic.mjs';
const observe=p=>p.evaluate(()=>({time,over,settled,heroes:heroes.length,teams:[0,1].map(t=>heroes.filter(h=>h.team===t).length),baseHp:bases.map(b=>b.hp),score:score.slice(),minions:minions.length,fx:window.premiumEffectFactoryInspect?.()??null,rigs:modernRenderer?.info()?.riggedHeroes,phase:modernRenderer?.info()?.dayNight?.phase,drawCalls:modernRenderer?.info()?.drawCalls,triangles:modernRenderer?.info()?.triangles}));
export async function captureIntegrated(p,output,report,save){
 const r=report.integrated={scope:'One exact integrated native game, actual auto-enabled premium factory; stock fixed-tick natural match, AI controls local hero; sampled native render, NOT continuously rendered FPS test',captures:[],samples:[],errors:[],acceptedMax:{},naturalEvents:{},gates:{}};
 let previousPause;
 try{
  r.initial=await observe(p);
  if(!r.initial.fx?.ready||!r.initial.fx?.enabled||r.initial.fx.disposed)throw Error('opt-in shared premium factory did not auto-enable');
  if(r.initial.teams.join()!=='5,5')throw Error('actual 5v5 roster absent');
  await p.evaluate(()=>{window.__integratedProbe={hits:0,protectedHits:0,ticks:0,fxKinds:{},before:hit};hit=function(a,b,...args){const hp=b.hp, protectedBefore=(b.kind==='tower'||b.kind==='base')&&towerProtected(b);const result=window.__integratedProbe.before(a,b,...args);if(b.hp<hp){window.__integratedProbe.hits++;if(protectedBefore)window.__integratedProbe.protectedHits++}return result;};if(!pet.summoned)act('pet')});
  let eventCapture=new Set(),lastCapture=-90;
  for(let batch=0;batch<240&&!r.final?.over;batch++){
   const chunk=await p.evaluate(seen=>{
    const z=window.__integratedProbe,dt=tickDuration;let candidate=null;
    for(let i=0;i<900&&!over&&time<2400;i++){
     if(kickoffActive()){update(dt);continue}
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);
     if(pet.summoned)rememberPose(pet);
     if(alive(player)){bot(player,dt);if(z.ticks%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');if(z.ticks%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');}
     update(dt);z.ticks++;
     for(const f of fx){if(!(f.life>0))continue;const kind=f.projectile?'projectile':f.slash?'slash':f.mode||null;if(kind)z.fxKinds[kind]=(z.fxKinds[kind]||0)+1;if(kind&&['projectile','slash','ultimate','guard','crush','dash','recall','respawn'].includes(kind)&&!seen.includes(kind)&&!candidate)candidate=kind}
     if(candidate)break;
    }
    return {candidate,time,over,settled,ticks:z.ticks,protectedHits:z.protectedHits,hits:z.hits,naturalEvents:{...z.fxKinds}};
   },[...eventCapture]);
   r.naturalEvents=chunk.naturalEvents;r.final=await observe(p);r.final.ticks=chunk.ticks;r.final.hits=chunk.hits;r.final.protectedHits=chunk.protectedHits;
   const stats=r.final.fx??{};for(const k of ['projectiles','respawns','impacts','dashes','recalls','guards','heavies','blooms','duelArrivals','oniWaves','expectedInstances'])r.acceptedMax[k]=Math.max(r.acceptedMax[k]||0,stats[k]||0);
   r.samples.push({time:r.final.time,score:r.final.score,baseHp:r.final.baseHp,phase:r.final.phase,fx:stats,drawCalls:r.final.drawCalls,triangles:r.final.triangles});
   if(chunk.candidate)eventCapture.add(chunk.candidate);
   if(!chunk.over&&r.captures.length<14&&(chunk.candidate||chunk.time-lastCapture>=90)){
    previousPause=await p.evaluate(()=>{const old=paused;paused=true;return old});
    try{const frame=await captureClassic(p,output,'integrated-'+String(r.captures.length+1).padStart(2,'0'),{time:chunk.time,naturalEvent:chunk.candidate??'periodic'},report.base);frame.factory=await p.evaluate(()=>window.premiumEffectFactoryInspect?.()??null);r.captures.push(frame);for(const [k,v] of Object.entries(frame.factory||{}))if(k in r.acceptedMax&&typeof v==='number')r.acceptedMax[k]=Math.max(r.acceptedMax[k],v);lastCapture=chunk.time;}
    catch(e){r.errors.push('capture:'+String(e.message||e))}
    finally{await p.evaluate(old=>{paused=old},previousPause);previousPause=undefined;}
   }
   save();if(chunk.over||chunk.time>=2400)break;
  }
  r.gates={autoEnabled:r.initial.fx?.ready===true&&r.initial.fx?.enabled===true,roster:r.initial.teams.join()==='5,5'&&r.final?.teams.join()==='5,5'&&r.final.rigs===10,naturalVictory:r.final?.over===true&&r.final.settled===true&&r.final.baseHp.filter(x=>x<=0).length===1,protectedStructures:r.final?.protectedHits===0,actualCombat:r.final?.hits>0,nativeSamples:r.captures.length>=3&&r.captures.every(f=>f.native&&f.backend==='WebGL'),factorySurvived:r.samples.every(s=>s.fx?.ready===true&&s.fx?.enabled===true&&!s.fx?.disposed),realAcceptedEffect:Object.entries(r.acceptedMax).some(([k,v])=>k!=='expectedInstances'&&v>0),noError:r.errors.length===0};
 }catch(e){r.errors.push(String(e.stack||e))}
 finally{await p.evaluate(old=>{if(old!==null)paused=old;if(window.__integratedProbe){hit=window.__integratedProbe.before;delete window.__integratedProbe}},previousPause??null).catch(e=>r.errors.push(String(e.message||e)))}
 r.status=Object.values(r.gates).length===9&&Object.values(r.gates).every(Boolean)&&r.errors.length===0?'INTEGRATED_NATURAL_MATCH_PASS_ART_DEVICE_PENDING':'HOLD';save();return r;
}
