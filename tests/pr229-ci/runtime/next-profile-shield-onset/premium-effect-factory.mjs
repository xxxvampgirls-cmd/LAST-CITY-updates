// Unified PR229 runtime adapter. One render snapshot, no second scheduler.
// Existing classic combat/particle pools remain authoritative fallback.
import {createEffectVisuals} from './effect-visuals-catalog.mjs';
import {planClassicProjectiles} from './projectile-adapter.mjs';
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
 normalHeroContact:candidate('normal','contactCue mode impact reach19/.26, unique hero styles only; melee/ranged unspecified'),
 meleeNormal:old('normal','slash and weapon-specific marker unavailable in copied contact cue; generic normalHeroContact subset only'),
 meleeCritical:old('critical','contactCue crush reach38/.48 is hard (damage>=90 OR third combo OR tower kill), not exclusive critical marker'),
 blockedHit:old('critical','contactCue guard, authoritative shield/absorbedAll'),
 rangedHero:old('normal','attack/emberShotOrigin/overlay, specialized projectiles excluded'),
 ultimate:old('critical','mode ultimate and separate authoritative readability warning'),
 shield:candidate('critical','additive self ultimate onset accent only; legacy guard, shield status and ultimate warnings untouched'),
 dash:candidate('critical','exact local player burstAt dash 42/.26; legacy visual samples only, actual dashMotion unchanged'),
 slow:old('critical','legacy pet/frost/boon state'),
 heal:old('critical','pet heal float and existing boon/ally cue'),
 death:old('critical','drawHeroDeathFX/deathVisual, preserve visibility/death pose'),
 zone:old('critical','legacy radius and readability cone/range/duration'),
 wave:old('critical','legacy mode/ultimate visual geometry'),
 recall:old('critical','legacy rise/teleport events; excludes exact hero respawn signature'),
 teleport:old('critical','legacy duel/portal/return effects and actual positions'),
 towerAttack:candidate('normal','strict style8 projectile record; tower-specific hit/beam fallback'),
 towerDestruction:old('critical','towerDust and destruction branch; existing ground/debris pool'),
 bridgeDestructionRepair:old('critical','authoritative bridge phase and existing assembly/debris'),
 jungleBoss:old('critical','existing neutral/camp/boss attack and defeat effects'),
 pet:old('critical','pet contact/skills/recall/heal/slow existing source'),
 environment:old('normal','PR226 west bridge lantern/haze/dust; no replacement'),
});
export function planPremiumFrame(v,w,height){
 const projectiles=new Set(),respawns=new Set(),impacts=new Set(),dashes=new Set(),shields=new Set(),effects=[];
 if(w?.index!==0||v?.quietLight===true||!Array.isArray(v?.combatFx)||![0,1].includes(v?.player?.team)||typeof height!=='function')return {projectiles,respawns,impacts,dashes,shields,effects,expected:0};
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
 // One additive onset cue, not a replacement for the stock shield HUD,
 // guard or ultimate attack warning. Extension of active shield is not
 // onset. Only a live, visible, current-timer witness from the render gather.
 const shieldOwners=new Set();
 for(const f of v.combatFx){
  if(shields.size>=1||effects.length>=16)break;
  const m=f?.visualMeta?.selfShield,o=f?.selfShieldView;
  if(f?.mode!=='ultimate'||!m||!o||m.kind!=='shield-status-start-or-extend'||m.source!=='heroUltimate'||
     !Number.isInteger(m.ownerId)||m.ownerId<0||m.ownerId>9||![0,1].includes(m.team)||Math.floor(m.ownerId/5)!==m.team||
     f.style!==m.ownerId||o.id!==m.ownerId||o.team!==m.team||shieldOwners.has(o.id)||
     ![m.born,m.previousEnd,m.end,o.now,o.end,o.x,o.y,f.life,f.max,f.angle].every(finite)||
     m.previousEnd>m.born||m.end<=m.born||o.end!==m.end||o.now>=o.end||o.now<m.born||o.now-m.born>=.30||
     f.life<=0||f.life>1||f.max<=0||f.radius||f.projectile||f.slash||f.destruction||f.readability)continue;
  let y;try{y=height(o.x,o.y)}catch{continue}if(!finite(y))continue;
  const age=o.now-m.born;
  effects.push({kind:'shield',variant:'classic-self-shield-onset',position:[o.x,y,o.y],team:o.team===v.player.team?0:1,age,duration:.30,progress:age/.30,rotation:f.angle,seed:0,particleBudget:0});
  shieldOwners.add(o.id);shields.add(f);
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
 return {projectiles,respawns,impacts,dashes,shields,effects,expected:projectiles.size*5+respawns.size*3+impacts.size*3+dashes.size*3+shields.size*2};
}
export function createPremiumEffectFactory(B,scene){
 const art=createEffectVisuals(B,scene,{maxEffects:16,maxParticles:0});
 let ready=false,enabled=false,disposed=false,state={projectiles:0,respawns:0,impacts:0,dashes:0,shields:0,expectedInstances:0};
 const empty=()=>({projectiles:new Set(),respawns:new Set(),impacts:new Set(),dashes:new Set(),shields:new Set(),effects:[],expected:0});
 function clear(){art.update({effects:[]});state={projectiles:0,respawns:0,impacts:0,dashes:0,shields:0,expectedInstances:0}}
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
  const p=planPremiumFrame(v,w,height);
  try{
   if(art.update({effects:p.effects})!==true||art.info().instances!==p.expected)throw Error('exact replacement count guard');
   state={projectiles:p.projectiles.size,respawns:p.respawns.size,impacts:p.impacts.size,dashes:p.dashes.size,shields:p.shields.size,expectedInstances:p.expected};return p;
  }catch{try{clear()}catch{art.dispose();disposed=true;ready=enabled=false}return empty();}
 }
 function dispose(){if(disposed)return;setEnabled(false);disposed=true;ready=false;art.dispose()}
 return {prepare,setEnabled,frame,dispose,info:()=>({ready,enabled,disposed,...state,visuals:art.info(),blade:typeof window!=='undefined'?window.sakuraPremiumBladeInspect?.()??null:null})};
}
