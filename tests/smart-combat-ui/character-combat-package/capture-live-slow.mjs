import {captureClassic} from './capture-classic.mjs';
export async function captureLiveSlow(p,output,report,save){
 const r=report.slow={scope:'Natural fixed-tick stock pet/frost slow; no assigned HP, status, XP or time. Actual native frames with stock authority.',errors:[],frames:[],ticks:0};
 let id=null;
 const observe=()=>p.evaluate(()=>{
  const canvas=$('artScene'),s=BABYLON.Engine.Instances.flatMap(e=>e.scenes).find(s=>!s.isDisposed&&s.getEngine().getRenderingCanvas()===canvas);
  const factory=window.premiumEffectFactoryInspect?.(),mesh=s?.meshes.find(m=>m.name==='LAST CITY / VFX /streak'),n=mesh?.thinInstanceCount||0;
  const matrices=mesh?Array.from(mesh._thinInstanceDataStorage.matrixData.slice(0,n*16)):[],colors=mesh?Array.from(mesh._userThinInstanceBuffersStorage?.data?.instanceColor?.slice(0,n*4)||[]):[];
  const h=heroes.map(h=>({id:h.team*5+h.i,x:h.x,y:h.y,alive:alive(h),alpha:stealthVisual(h).alpha,visible:h.team===side||visibleTarget(h),speed:ClassicPetBattleProgress.speed(h,time,h.dashMotion?.end>time),end:h.petFrostUntil>time?h.petFrostUntil:h.petSlowUntil??0,distance:D(player,h)}));
  const streaks=Array.from({length:n},(_,i)=>({position:matrices.slice(i*16+12,i*16+15),color:colors.slice(i*4,i*4+4)}));
  return {time,h,factory,streaks,resources:s?[s.meshes.length,s.materials.length,s.textures.length,s.lights.length]:null,backend:modernRenderer.info().api,authority:{score:[...score],bases:bases.map(b=>[b.hp,b.x,b.y]),heroes:heroes.map(h=>[h.team,h.i,h.x,h.y,h.hp,h.petSlowUntil??0,h.petFrostUntil??0]),minions:minions.map(m=>[m.team,m.x,m.y,m.hp])}};
 });
 try{
  await p.evaluate(()=>{if(!pet.summoned)act('pet');});
  const step=target=>p.evaluate(target=>{
    paused=false;freezeUntil=0;let candidate=null,count=0;
    for(let i=0;i<900&&!over&&time<900;i++){
     for(const h of heroes)rememberPose(h);for(const u of minions)rememberPose(u);for(const b of camps.concat(bosses))if(b.species){rememberPose(b);b.lastTravel=b.travel;}rememberPose(cam);if(pet.summoned)rememberPose(pet);
     if(alive(player)){bot(player,tickDuration);if(i%15===0&&player.petCd<=time&&heroes.some(a=>a.team!==side&&alive(a)&&D(player,a)<200&&lineClear(player,a)))act('pet');if(i%15===0&&player.petBattleLevel===7&&!(pet.flameReadyAt>time))act('petUlt');}
     update(tickDuration);count++;
     if(target!==null){const h=heroes.find(h=>h.team*5+h.i===target);if(!h||ClassicPetBattleProgress.speed(h,time,false)===1){candidate=target;break;}}
     else{const h=heroes.find(h=>alive(h)&&D(player,h)<180&&(h.team===side||visibleTarget(h))&&stealthVisual(h).alpha===1&&ClassicPetBattleProgress.speed(h,time,h.dashMotion?.end>time)<1);if(h){candidate=h.team*5+h.i;break;}}
    }
    paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;
    return {candidate,time,count,over};
  },target);
  for(let i=0;i<60;i++){
   const chunk=await step(null);r.ticks+=chunk.count;r.last=chunk;save();
   if(chunk.candidate!==null){id=chunk.candidate;break;}if(chunk.over||chunk.time>=900)break;
  }
  if(id===null)throw Error('no natural visible slow observed within bounded stock match search');
  await p.waitForFunction(id=>window.premiumEffectFactoryInspect?.()?.slowOwners?.includes(id),id,{timeout:15000});
  r.active=await observe();const h=r.active.h.find(h=>h.id===id);
  const matches=r.active.streaks.filter(row=>row.color.length===4&&Math.abs(row.color[2]-1)<1e-6&&[.71,.625].some(v=>Math.abs(row.color[0]-v)<.0001)&&Math.hypot(row.position[0]-h.x,row.position[2]-h.y)<13);
  r.activeOwner=id;r.actualColdStreaks=matches;
  r.frames.push(await captureClassic(p,output,'live-slow-active',{id,time:r.active.time,scale:h.speed,end:h.end},report.integratedHead));save();
  let expired=false;for(let i=0;i<4;i++){const chunk=await step(id);r.ticks+=chunk.count;if(chunk.candidate===id){expired=true;break;}if(chunk.over)break;}
  if(!expired)throw Error('natural status expiry not observed');
  await p.waitForFunction(id=>!window.premiumEffectFactoryInspect?.()?.slowOwners?.includes(id),id,{timeout:15000});
  r.expired=await observe();r.frames.push(await captureClassic(p,output,'live-slow-expired',{id,time:r.expired.time},report.integratedHead));save();
  const ended=r.expired.h.find(h=>h.id===id);
  r.gates={natural:h.alive&&h.visible&&h.alpha===1&&[.7,.82].includes(h.speed)&&h.end>r.active.time,actualFactory:r.active.factory?.slowRequested&&r.active.factory.slowOwners.includes(id)&&r.active.factory.slows<=2&&r.active.factory.visuals.instances===r.active.factory.expectedInstances,actualStreaks:matches.length===2,expired:r.expired.time>=h.end&&ended?.speed===1&&!r.expired.factory.slowOwners.includes(id),rendered:r.frames.length===2&&r.frames.every(f=>f.native&&f.backend==='WebGL'),noNewPools:r.active.factory.visuals.geometryMeshes===6&&r.expired.factory.visuals.geometryMeshes===6&&r.active.factory.visuals.materials===1&&r.expired.factory.visuals.materials===1&&r.active.factory.visuals.particles===0,noErrors:r.errors.length===0};
 }catch(e){r.errors.push(String(e.stack||e));}
 finally{await p.evaluate(()=>{paused=false;freezeUntil=0;}).catch(()=>{});}
 r.status=r.gates&&Object.values(r.gates).every(Boolean)?'SLOW_NATIVE_PASS_ART_PENDING':'HOLD';save();return r;
}
