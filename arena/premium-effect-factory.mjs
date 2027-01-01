import {premiumCombatFlag} from './premium-combat-profile.mjs?v=1';
// Unified PR229 runtime adapter. One render snapshot, no second scheduler.
// Existing classic combat/particle pools remain authoritative fallback.
import {createEffectVisuals} from './effect-visuals-catalog.mjs';
import {planClassicProjectiles} from './projectile-adapter.mjs';
import {planSolarGroundTrace} from './solar-ground-trace.mjs';
const finite=Number.isFinite;
// Each entry distinguishes implementation from native approval. Critical
// timing/geometry remains authoritative; stock renderer is always fallback.
const entry=(status,priority,source)=>Object.freeze({status,priority,source});
const old=(priority,source)=>entry('LEGACY_FALLBACK_PENDING',priority,source);
const candidate=(priority,source)=>entry('SOURCE_INTEGRATED_NATIVE_PENDING',priority,source);
export const PREMIUM_CATALOG=Object.freeze({
 projectile:candidate('normal','exact ordinary team0/1 style8 width3/5, existing 5 samples'),
 respawn:candidate('critical','exact hero rise reach38/max.86 existing FX event'),
 bladeSakura:candidate('normal','existing authored GlaiveTip/GlaiveHeel ribbon material'),
 bladeRoninMayk:old('normal','actual dual-hand axe/native legacy Ronin; PR229 private sockets unverified'),
 bladeOni:old('normal','existing silver ninja moon blade trace'),
 bladeZhnec:old('normal','existing jade sickle trace'),
 bladeNexia:old('normal','existing prism hammer trace'),
 weaponMayak:old('normal','existing lantern sentinel'),
 weaponVoron:old('normal','existing feather resonator'),
 weaponIskra:old('normal','existing firefly wand'),
 weaponSindikat:old('normal','existing lava seal/ember origin'),
 weaponKrayt:old('normal','existing purple star staff'),
 heavyContact:candidate('normal','unique hero contactCue crush38/.48, existing three directional ink ribbons, no crit inference'),
 normalHeroContact:candidate('normal','contactCue mode impact reach19/.26, unique hero styles only; melee/ranged unspecified'),
 meleeNormal:old('normal','slash and weapon-specific marker unavailable in copied contact cue; generic normalHeroContact subset only'),
 meleeCritical:old('critical','contactCue crush reach38/.48 is hard (damage>=90 OR third combo OR tower kill), not exclusive critical marker'),
 blockedHit:candidate('critical','unique hero contactCue guard19/.26, single existing parry ribbon; not a persistent shield'),
 rangedHero:old('normal','attack/emberShotOrigin/overlay, specialized projectiles excluded'),
 ultimate:old('critical','other heroes keep legacy mode and independent readability warning'),
 oniCrowWave:candidate('critical','exact local Oni cone R style3 reach290/signature319; Codex wave phase, same original stock interior shards and ribbon, outer warning unchanged'),
 sakuraBladeBloom:candidate('critical','Sakura style0 exact R reach148/.18/.75; same stock ring, post-impact petals and ink ribbons only'),
 shield:candidate('critical','visible alive hero personality.blocked, opt-in shared shield geometry; legacy gameplay remains authoritative'),
 dash:candidate('critical','exact local player burstAt dash 42/.26; legacy visual samples only, actual dashMotion unchanged'),
 slow:candidate('critical','opt-in bounded visible pet/frost movement status; existing two streaks, no targeting zone'),
 heal:candidate('critical','actual positive local heal spell, opt-in shared upward restoration accent; pet/boon legacy unaffected'),
 death:old('critical','drawHeroDeathFX/deathVisual, preserve visibility/death pose'),
 zone:old('critical','legacy radius and readability cone/range/duration'),
 wave:old('critical','legacy mode/ultimate visual geometry'),
 recall:candidate('critical','exact recall completion rise reach36/max.72: reuses stock shard batch with inward/upward accent, no catalog geometry or new resources; preserve separate radius45'),
 teleport:candidate('critical','exact legal duel enter/return arrival rise38/.7; reuse stock recall accent, preserve origin and portal'),
 towerAttack:candidate('normal','strict style8 projectile record; tower-specific hit/beam fallback'),
 towerDestruction:old('critical','towerDust and destruction branch; existing ground/debris pool'),
 bridgeDestructionRepair:old('critical','authoritative bridge phase and existing assembly/debris'),
 jungleBoss:old('critical','existing neutral/camp/boss attack and defeat effects'),
 pet:old('critical','pet contact/skills/recall/heal/slow existing source'),
 environment:old('normal','PR226 west bridge lantern/haze/dust; no replacement'),
});
export function planPremiumFrame(v,w,height,{contactAccents=false,sakuraBloom=false,duelArrival=false,oniWave=false,liveShield=false,liveHeal=false,liveSlow=false,solarGround=false,solarCache=null}={}){
 const projectiles=new Set(),respawns=new Set(),impacts=new Set(),dashes=new Set(),recalls=new Set(),guards=new Set(),heavies=new Set(),blooms=new Set(),duelArrivals=new Set(),oniWaves=new Set(),shields=new Set(),heals=new Set(),slows=new Set(),effects=[];
 if(w?.index!==0||v?.quietLight===true||!Array.isArray(v?.combatFx)||![0,1].includes(v?.player?.team)||typeof height!=='function')return {projectiles,respawns,impacts,dashes,recalls,guards,heavies,blooms,duelArrivals,oniWaves,shields,heals,slows,effects,expected:0};
 const p=planClassicProjectiles(v,w,height,{maxEvents:8});for(const f of p.handled)projectiles.add(f);effects.push(...p.effects);
 for(const f of v.combatFx){
  if(respawns.size>=4)break;
  // Exact current hero respawn source: other rise signatures remain legacy.
  if(f?.mode!=='rise'||f.reach!==38||f.max!==.86||!Number.isInteger(f.style)||f.style<0||f.style>9||
      f.radius||f.projectile||f.slash||f.destruction||f.readability||!finite(f.life)||f.life<=0||f.life>1||!finite(f.a?.x)||!finite(f.a?.y)||!finite(f.angle))continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  const age=(1-f.life)*f.max,team=Math.floor(f.style/5)===v.player.team?0:1;
  effects.push({kind:'respawn',variant:'classic-respawn',position:[f.a.x,y,f.a.y],team,age,duration:f.max,progress:1-f.life,rotation:f.angle,reach:f.reach,seed:0,particleBudget:0});
  respawns.add(f);
 }
 // Sole current producer: player action dash -> burstAt(player,...42,.26).
 // The visual facing angle is not authoritative dashMotion direction.
 for(const f of v.combatFx){
  if(dashes.size>=1)break;
  if(f?.mode!=='dash'||f.reach!==42||f.max!==.26||!Number.isInteger(v.player.i)||v.player.i<0||v.player.i>4||f.style!==v.player.team*5+v.player.i||
      f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
      !finite(f.life)||f.life<=0||f.life>1||!finite(f.a?.x)||!finite(f.a?.y)||!finite(f.angle))continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  const p=1-f.life,r=f.reach,a=f.angle,samples=[];
  // Exact existing classic-combat legacy center formula and length.
  for(let j=-1;j<=1;j++)samples.push([f.a.x+p*r*Math.cos(a)-j*8*Math.sin(a),y+7+j*3,f.a.y+p*r*Math.sin(a)+j*8*Math.cos(a),r*f.life]);
  if(samples.some(q=>!q.every(finite)))continue;
  effects.push({kind:'dash',variant:'classic-dash-samples',position:[f.a.x,y,f.a.y],team:0,age:p*f.max,duration:f.max,progress:p,rotation:Math.PI/2-a,reach:r,seed:0,particleBudget:0,samples});
  dashes.add(f);
 }
 // Exact recall completion source in advanceRecall: a separate radius45
 // record remains stock; the existing combat batch only reposes the arrival shards. Not the
 // channel progress, actual transfer, duel, kickoff or natural respawn.
 for(const f of v.combatFx){
  if(recalls.size>=2)break;
  if(f?.mode!=='rise'||f.reach!==36||f.max!==.72||!Number.isInteger(f.style)||f.style<0||f.style>9||
      f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
      !finite(f.life)||f.life<=0||f.life>1||!finite(f.a?.x)||!finite(f.a?.y)||!finite(f.angle))continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  // Same exact source record, routed to the existing legacy rise pool only.
  // No visual factory instance or reserved geometry needed for this recipe.
  recalls.add(f);
 }
 // Exact duelAccept/duelFinish arrival source, never recall/respawn/kickoff.
 // Repose only the already existing stock rise shards; no new geometry,
 // queue, timing or portal/camera alteration.
 if(duelArrival)for(const f of v.combatFx){
  if(duelArrivals.size>=2)break;
  if(f?.mode!=='rise'||f.reach!==38||f.max!==.7||!Number.isInteger(f.style)||f.style<0||f.style>9||
      f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
      !finite(f.life)||f.life<=0||f.life>1||!finite(f.a?.x)||!finite(f.a?.y)||!finite(f.angle))continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  duelArrivals.add(f);
 }
 // Positive healing from the legal local cast only. Preserve the original
 // floating gain, and never reveal a hidden/dead owner or infer healing.
 if(liveHeal&&Array.isArray(v.heroes)&&effects.length<16&&Number.isInteger(v.player.i)){
  const id=v.player.team*5+v.player.i,h=v.heroes.find(h=>h.id===id&&h.stealthAlpha===1&&finite(h.personality?.hpRatio)&&h.personality.hpRatio>0&&h.personality.intent!=='death'&&finite(h.x)&&finite(h.y));
  if(h)for(const f of v.combatFx){
   const q=f?.healCue;
   if(!q||q.owner!==id||!finite(q.amount)||q.amount<=0||q.amount>90+1e-7||f.max!==1||typeof f.float!=='string'||f.radius||f.projectile||f.mode||f.readability||!finite(f.life)||f.life<=0||f.life>1||![f.a?.x,f.a?.y,h.angle].every(finite))continue;
   let y;try{y=height(h.x,h.y)}catch{continue}if(!finite(y))continue;
   effects.push({kind:'heal',variant:'classic-live-heal',position:[h.x,y,h.y],team:3,age:1-f.life,duration:1,progress:1-f.life,rotation:h.angle,seed:id,particleBudget:0});
   heals.add(f);break;
  }
 }
 // Shield status already comes from the visibility-filtered, actual rig snapshot.
 // Never infer damage, see through concealment, read hidden heroes, or add a timer.
 // Prioritize the player's existing shield, then at most two other visible owners.
 if(liveShield&&finite(v.time)&&Array.isArray(v.heroes)){
  const owner=v.player.team*5+v.player.i,near=h=>finite(v.cam?.x)&&finite(v.cam?.y)?(h.x-v.cam.x)**2+(h.y-v.cam.y)**2:0;
  const eligible=v.heroes.filter(h=>Number.isInteger(h?.id)&&h.id>=0&&h.id<10&&h.stealthAlpha===1&&h.personality?.blocked===true&&finite(h.personality.hpRatio)&&h.personality.hpRatio>0&&h.personality.intent!=='death'&&finite(h.x)&&finite(h.y)&&finite(h.angle));
  eligible.sort((a,b)=>Number(b.id===owner)-Number(a.id===owner)||near(a)-near(b)||a.id-b.id);
  const phase=((v.time%1.6)+1.6)%1.6/1.6;
  for(const h of eligible){
   if(shields.size>=3||effects.length>=16)break;
   if(shields.has(h.id))continue;
   let y;try{y=height(h.x,h.y)}catch{continue}if(!finite(y))continue;
   effects.push({kind:'shield',variant:'classic-live-shield',position:[h.x,y,h.y],team:Math.floor(h.id/5)===v.player.team?0:1,age:phase*1.6,duration:1.6,progress:phase,rotation:h.angle,seed:h.id,particleBudget:0});
   shields.add(h.id);
  }
 }
 // Shared effect capacity is 16. Critical exact dash retains a slot
 // before normal contacts; any remainder stays on the original renderer.
 // contactCue normal unblocked branch, exact unique hero style only.
 // Heavy/crush is not equivalent to a critical hit, never infer one.
 for(const f of v.combatFx){
  if(impacts.size>=4||effects.length>=16)break;
  if(f?.mode!=='impact'||f.reach!==19||f.max!==.26||![0,1,3,4,5,6,7,9].includes(f.style)||
      f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
      !finite(f.life)||f.life<=0||f.life>1||!finite(f.a?.x)||!finite(f.a?.y)||!finite(f.angle))continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  effects.push({kind:'impact',variant:'classic-normal-impact',position:[f.a.x,y,f.a.y],team:Math.floor(f.style/5)===v.player.team?0:1,age:(1-f.life)*f.max,duration:f.max,progress:1-f.life,rotation:Math.PI/2-f.angle,reach:f.reach,seed:0,particleBudget:0});
  impacts.add(f);
 }
 // No replacement geometry: the existing stock battle pass reposes only the original
 // guard/heavy ribbon instances. Stock particles/debris, clock and authority remain unchanged.
 if(contactAccents)for(const f of v.combatFx){
  if(guards.size>=2&&heavies.size>=2)break;
  if(![0,1,3,4,5,6,7,9].includes(f?.style)||f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
   ![f.life,f.a?.x,f.a?.y,f.angle].every(finite)||f.life<=0||f.life>1)continue;
  const guard=f.mode==='guard'&&f.reach===19&&f.max===.26,heavy=f.mode==='crush'&&f.reach===38&&f.max===.48;
  if(!(guard&&guards.size<2||heavy&&heavies.size<2))continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  (guard?guards:heavies).add(f);
 }
 // One actual base-reach Sakura R. The original outer warning ring and
 // independent readability/authority stay stock. No extra factory geometry.
 if(sakuraBloom)for(const f of v.combatFx){
  if(blooms.size>=1)break;
  if(f?.mode!=='ultimate'||f.style!==0||f.cone!==undefined||f.reach!==148||f.windup!==.18||f.max!==.75||
   f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
   ![f.life,f.angle,f.a?.x,f.a?.y].every(finite)||f.life<=0||f.life>1||(1-f.life)*f.max<f.windup)continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  blooms.add(f);
 }
 // Current stock Oni R, local only. Preserve live cone and existing outer warning.
 // Exact Codex PR230 post-release wave phase; no new render instance or scheduler.
 if(oniWave&&finite(v.time)&&v.player.team===0&&v.player.i===3)for(const f of v.combatFx){
  if(oniWaves.size>=1)break;
  if(f?.mode!=='ultimate'||f.style!==3||f.cone!==true||![290,290*1.10].includes(f.reach)||f.windup!==.18||f.max!==.75||
    f.radius||f.projectile||f.slash||f.destruction||f.readability||f.emberBorn!==undefined||
    ![f.life,f.angle,f.a?.x,f.a?.y].every(finite)||f.life<=0||f.life>1||(1-f.life)*f.max<f.windup)continue;
  let y;try{y=height(f.a.x,f.a.y)}catch{continue}if(!finite(y))continue;
  oniWaves.add(f);
 }
 // Read-only movement status from the existing authoritative hero render snapshot.
 // Two visible living recipients at most; no AoE warning, no concealed enemy reveal.
 if(liveSlow&&Array.isArray(v.heroes)&&Number.isInteger(v.player.i)){
  const local=v.player.team*5+v.player.i;
  const visible=v.heroes.filter(h=>Number.isInteger(h?.id)&&h.id>=0&&h.id<10&&h.stealthAlpha===1&&h.personality?.hpRatio>0&&h.personality?.intent!=='death'&&!h.dash&&[h.x,h.y,h.angle].every(finite)&&finite(h.slowStatus?.remaining)&&h.slowStatus.remaining>0&&h.slowStatus.remaining<=10&&[.7,.82].includes(h.slowStatus.scale)).sort((a,b)=>(a.id!==local)-(b.id!==local)||a.id-b.id);
  for(const h of visible){
   if(slows.size>=2||effects.length>=16)break;
   if(slows.has(h.id))continue;
   let y;try{y=height(h.x,h.y)}catch{continue}if(!finite(y))continue;
   const remaining=h.slowStatus.remaining,duration=1+remaining;
   effects.push({kind:'slow',variant:'classic-live-slow',position:[h.x,y,h.y],team:4,age:1,duration,progress:1/duration,rotation:h.angle,seed:h.id,particleBudget:0});
   slows.add(h.id);
  }
 }
 const solar=effects.length<16?planSolarGroundTrace(v,w,height,{enabled:solarGround,cache:solarCache}):null;if(solar)effects.push(solar);
 return {projectiles,respawns,impacts,dashes,recalls,guards,heavies,blooms,duelArrivals,oniWaves,shields,heals,slows,effects,solarGroundInstances:solar?.samples.length||0,expected:projectiles.size*5+respawns.size*3+impacts.size*3+dashes.size*3+shields.size*3+heals.size*3+slows.size*2+(solar?.samples.length||0)};
}
export function createPremiumEffectFactory(B,scene){
 const art=createEffectVisuals(B,scene,{maxEffects:16,maxParticles:0});
 let recallAccentPreview=true;const solarCache=new WeakMap();
 const solarGroundRequested=typeof window!=='undefined'&&new URLSearchParams(window.location?.search).get('premiumSolarGround')==='1';
 const shieldRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumLiveShield');
 const healRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumLiveHeal');
 const slowRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumLiveSlow');
 const contactRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumContactAccent');
 let contactAccentPreview=contactRequested;
 const duelArrivalRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumDuelArrival');
 const oniWaveRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumOniWave');
 let oniWavePreview=oniWaveRequested;
 const oniWaveQA=oniWaveRequested&&new URLSearchParams(window.location?.search).get('premiumOniWaveQA')==='1';
 if(oniWaveQA)window.setPremiumOniWavePreview=on=>{oniWavePreview=on===true;return oniWavePreview};
 const bloomRequested=typeof window!=='undefined'&&premiumCombatFlag(window.location?.search,'premiumSakuraBloom');
 let bloomPreview=bloomRequested;
 const bloomQA=bloomRequested&&new URLSearchParams(window.location?.search).get('premiumSakuraBloomQA')==='1';
 if(bloomQA)window.setPremiumSakuraBloomPreview=on=>{bloomPreview=on===true;return bloomPreview};
 const contactQA=contactRequested&&new URLSearchParams(window.location?.search).get('premiumContactAccentQA')==='1';
 if(contactQA)window.setPremiumContactAccentPreview=on=>{contactAccentPreview=on===true;return contactAccentPreview};
 if(typeof window!=='undefined'&&new URLSearchParams(window.location?.search).get('recallAccentQA')==='1')window.setPremiumRecallAccentPreview=on=>{recallAccentPreview=on===true;return recallAccentPreview;};
 let ready=false,enabled=false,disposed=false,state={projectiles:0,respawns:0,impacts:0,dashes:0,recalls:0,guards:0,heavies:0,blooms:0,duelArrivals:0,oniWaves:0,shields:0,shieldOwners:[],heals:0,slows:0,slowOwners:[],solarGroundInstances:0,expectedInstances:0};
 const empty=()=>({projectiles:new Set(),respawns:new Set(),impacts:new Set(),dashes:new Set(),recalls:new Set(),guards:new Set(),heavies:new Set(),blooms:new Set(),duelArrivals:new Set(),oniWaves:new Set(),shields:new Set(),heals:new Set(),slows:new Set(),effects:[],expected:0});
 function clear(){art.update({effects:[]});state={projectiles:0,respawns:0,impacts:0,dashes:0,recalls:0,guards:0,heavies:0,blooms:0,duelArrivals:0,oniWaves:0,shields:0,shieldOwners:[],heals:0,slows:0,slowOwners:[],solarGroundInstances:0,expectedInstances:0}}
 async function prepare(){if(disposed)return false;ready=await art.prepareCatalog();return ready}
 function setEnabled(on){
  enabled=on===true&&ready&&!disposed;
  if(!enabled)clear();
  // The native blade is a module of this same catalog, one existing mesh.
  if(typeof window!=='undefined'&&!enabled)window.setSakuraPremiumBlade?.(false);
  return enabled;
 }
 function frame(v,w,height){
  if(!enabled||disposed)return empty();
  // If actor assets finished later than the atmosphere compile, attach the
  // same control lazily. Never creates another history or material owner.
  if(typeof window!=='undefined'){const blade=window.sakuraPremiumBladeInspect?.(),on=w?.index===0&&v?.quietLight!==true;if(blade?.ready&&blade.enabled!==on)window.setSakuraPremiumBlade?.(on);}
  try{
  const p=planPremiumFrame(v,w,height,{contactAccents:contactAccentPreview,sakuraBloom:bloomPreview,duelArrival:duelArrivalRequested,oniWave:oniWavePreview,liveShield:shieldRequested,liveHeal:healRequested,liveSlow:slowRequested,solarGround:solarGroundRequested,solarCache});if(!recallAccentPreview)p.recalls.clear();
   if(art.update({effects:p.effects})!==true||art.info().instances!==p.expected)throw Error('exact replacement count guard');
   state={projectiles:p.projectiles.size,respawns:p.respawns.size,impacts:p.impacts.size,dashes:p.dashes.size,recalls:p.recalls.size,guards:p.guards.size,heavies:p.heavies.size,blooms:p.blooms.size,duelArrivals:p.duelArrivals.size,oniWaves:p.oniWaves.size,shields:p.shields.size,shieldOwners:[...p.shields],heals:p.heals.size,slows:p.slows.size,slowOwners:[...p.slows],solarGroundInstances:p.solarGroundInstances||0,expectedInstances:p.expected};return p;
  }catch{try{clear()}catch{art.dispose();disposed=true;ready=enabled=false}return empty();}
 }
 function dispose(){if(oniWaveQA)delete window.setPremiumOniWavePreview;if(bloomQA)delete window.setPremiumSakuraBloomPreview;if(contactQA)delete window.setPremiumContactAccentPreview;if(disposed)return;setEnabled(false);disposed=true;ready=false;art.dispose()}
 return {prepare,setEnabled,frame,dispose,info:()=>({ready,enabled,disposed,contactRequested,contactAccentPreview,bloomRequested,bloomPreview,duelArrivalRequested,oniWaveRequested,oniWavePreview,shieldRequested,healRequested,slowRequested,solarGroundRequested,...state,visuals:art.info(),blade:typeof window!=='undefined'?window.sakuraPremiumBladeInspect?.()??null:null})};
}
