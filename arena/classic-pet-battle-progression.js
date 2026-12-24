/* Fox pilot: all seven implemented stages can be earned. This is not profile data. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicPetBattleProgress=api;
})(globalThis,function(){
 'use strict';
 function level(owner){
  const xp=owner?.petBattleXP;
  return xp>=72?7:xp>=54?6:xp>=38?5:xp>=24?4:xp>=12?3:xp>=4?2:1;
 }
 function award(owner,target,origin){
  if(owner?.kind!=='hero'||owner!==origin||!(owner.hp>0)||!(owner.team===0||owner.team===1)||target?.hp!==0)return 0;
  const xp=target.team===2&&target.kind==='camp'?3:
     target.team===1-owner.team?(target.kind==='minion'?1:target.kind==='hero'?4:0):0;
  if(!xp)return 0;
  owner.petBattleXP=Math.min(72,(owner.petBattleXP||0)+xp);
  return xp;
 }
 function slow(owner,pet,target,time){
  if(!Number.isFinite(time)||!(owner?.hp>0)||!(owner.team===0||owner.team===1)||
     owner.petBattleLevel<4||!Number.isInteger(owner.petBattleLevel)||!pet||
     target?.kind!=='hero'||target.team!==1-owner.team||!(target.hp>0)||pet.slowReadyAt>time)return false;
  pet.slowReadyAt=time+8;
  target.petSlowUntil=Math.max(target.petSlowUntil||0,time+1.25);
  return true;
 }
 const speed=(unit,time,dash=false)=>dash?1:unit?.petFrostUntil>time?.7:unit?.petSlowUntil>time?.82:unit?.petHasteUntil>time?1.12:1;
 // An emergency one-hit barrier; it does not create a second timed shield.
 function guard(owner,pet,attacker,damage,time,lineClear){
  if(owner?.kind!=='hero'||!(owner.hp>0)||!(owner.max>0)||!(owner.team===0||owner.team===1)||
     !Number.isInteger(owner.petBattleLevel)||owner.petBattleLevel<5||!pet?.summoned||
     !((attacker?.team===1-owner.team&&(attacker.kind==='hero'||attacker.kind==='minion'))||(attacker?.kind==='nightWolf'&&attacker.team===2&&attacker.exposed&&attacker.hp>0))||
     !Number.isFinite(damage)||damage<=0||!Number.isFinite(time)||owner.shield>time||pet.guardReadyAt>time||
     (!(pet.interceptUntil>time)&&owner.hp-damage>owner.max*.35)||
     !(Math.hypot(owner.x-pet.x,owner.y-pet.y)<=72)||!lineClear(pet,owner))return 0;
  pet.guardReadyAt=time+12;
  const intercept=pet.interceptUntil>time;
  if(intercept)pet.interceptUntil=0;
  return intercept?Math.min(45,damage*.35):Math.min(40,damage*.25);
 }
 const within=(a,b,r)=>(a.x-b.x)**2+(a.y-b.y)**2<=r*r;
 const scoutActive=(owner,pet)=>owner?.kind==='hero'&&owner.hp>0&&
    (owner.team===0||owner.team===1)&&Number.isInteger(owner.petBattleLevel)&&
    owner.petBattleLevel>=6&&pet?.summoned&&within(owner,pet,155);
 function scan(owner,pet,units,time,hidden,lineClear){
  if(!scoutActive(owner,pet)||!Number.isFinite(time)){pet?.scoutTargets?.clear();if(pet)pet.scoutUntil=0;return;}
  if(pet.scoutUntil>time)return;
  const targets=pet.scoutTargets??(pet.scoutTargets=new Set());
  targets.clear();pet.scoutUntil=time+.25;
  for(const z of units)if(z.kind==='hero'&&z.hp>0&&z.team===1-owner.team&&
     within(pet,z,96)&&hidden(z)&&lineClear(pet,z))targets.add(z);
 }
 function sees(owner,pet,z,time,viewerTeam,lineClear){
  if(viewerTeam===owner?.team&&scoutActive(owner,pet)&&z?.kind==='hero'&&z.hp>0&&z.team===1-owner.team&&
     pet.reconUntil>time&&pet.reconTargets?.has(z)&&within(pet,z,pet.reconRange)&&lineClear?.(pet,z))return true;
  return viewerTeam===owner?.team&&scoutActive(owner,pet)&&pet.scoutUntil>time&&
    z?.kind==='hero'&&z.hp>0&&z.team===1-owner.team&&pet.scoutTargets?.has(z)&&within(pet,z,96)&&lineClear?.(pet,z)||false;
 }
 const flameDamage=36;
 function flames(owner,pet,units,time,visible,lineClear){
  if(!scoutActive(owner,pet)||owner.petBattleLevel<7||!Number.isFinite(time)||pet.flameReadyAt>time)return [];
  const targets=[...new Set(units)].filter(z=>z.kind==='hero'&&z.hp>0&&z.team===1-owner.team&&
    within(pet,z,104)&&visible(z)&&lineClear(pet,z)).sort((a,b)=>Math.hypot(a.x-pet.x,a.y-pet.y)-Math.hypot(b.x-pet.x,b.y-pet.y)).slice(0,3);
  if(targets.length)pet.flameReadyAt=time+30;
  return targets;
 }
 const profiles=Object.freeze({
  fox:Object.freeze({name:'Кицунэ',title:'Лисьи огни',damage:flameDamage,size:104,cap:3,recharge:30,color:'#ffb5ed',tone:485}),
  panda:Object.freeze({name:'Пончик',title:'Удар бамбука',damage:28,size:78,cap:1,recharge:34,color:'#f2cf80',tone:245,stun:.55}),
  cat:Object.freeze({name:'Пельмешек',title:'Перехват',size:72,recharge:32,color:'#93ffd9',tone:385,support:'intercept'}),
  shustrik:Object.freeze({name:'Шустрик',title:'Золотой след',size:46,recharge:26,color:'#ffdc75',tone:730,support:'loot'}),
  polosatik:Object.freeze({name:'Полосатик',title:'По следу',size:142,cap:2,recon:2.2,cone:.87,recharge:29,color:'#98eed3',tone:565,support:'recon'}),
  smile:Object.freeze({name:'Улыбашка',title:'Дар сакуры',size:70,recharge:34,color:'#ff9fcf',tone:540,support:'heal'}),
  tigritsa:Object.freeze({name:'Тигрица',title:'Снежный прыжок',size:54,cap:1,recharge:28,color:'#d7ecff',tone:315,damage:44,pounce:true}),
  buran:Object.freeze({name:'Буран',title:'Снежная буря',damage:14,size:120,cap:3,recharge:34,color:'#b9e9ff',tone:630,frost:1.25}),
  oreshek:Object.freeze({name:'Орешек',title:'Дальняя атака',damage:34,size:158,cap:1,recharge:30,color:'#efbd69',tone:730}),
  pushinka:Object.freeze({name:'Пушинка',title:'Ледяное исцеление',size:104,recharge:30,color:'#b9f5f2',tone:540,support:'heal',heal:30}),
  volchok:Object.freeze({name:'Волчок',title:'Охотничий зов',size:105,recharge:32,color:'#efbd69',tone:730,support:'hunt'}),
  hohotala:Object.freeze({name:'Хохотала',title:'Ослабляющий смех',size:106,cap:2,recharge:34,color:'#e9b68e',tone:245,weaken:2}),
  persik:Object.freeze({name:'Персик',title:'Огненный вихрь',damage:24,size:104,cap:3,recharge:30,color:'#ffad72',tone:485}),
  rychka:Object.freeze({name:'Рычька',title:'Прерывающий рык',size:84,cap:1,recharge:34,color:'#efcf98',tone:245,stun:.65,interrupt:true}),
  saharok:Object.freeze({name:'Сахарок',title:'Попутный ветер',size:105,cap:2,recharge:32,color:'#b9f5f2',tone:540,support:'haste'}),
  polar:Object.freeze({name:'Умка',title:'Ледяная волна',damage:20,size:108,cap:2,recharge:32,color:'#89deff',tone:630,frost:2})
 });
 const profile=id=>Object.hasOwn(profiles,id)?profiles[id]:null;
 function special(id,owner,pet,units,time,visible,lineClear,hidden=()=>false){
  const kit=profile(id);
  if(!kit||!scoutActive(owner,pet)||owner.petBattleLevel<7||!Number.isFinite(time)||pet.flameReadyAt>time)return null;
  if(kit.support){
   if(kit.support==='intercept'){
    if(!within(owner,pet,72)||!lineClear(pet,owner)||owner.shield>time||pet.guardReadyAt>time)return null;
    pet.interceptUntil=time+3;
   }else if(kit.support==='heal'){
    if(!within(owner,pet,kit.size)||!lineClear(pet,owner)||!Number.isFinite(owner.max))return null;
    const heal=Math.min(kit.heal??45,owner.max-owner.hp);
    if(heal<1)return null;
    owner.hp+=heal;pet.flameReadyAt=time+kit.recharge;
    return {profile:kit,targets:[],heal};
   }else if(kit.support==='recon'){
    const facing=pet.angle??owner.angle??0,cx=Math.cos(facing),cy=Math.sin(facing);
    const targets=[...new Set(units)].filter(z=>z.kind==='hero'&&z.hp>0&&z.team===1-owner.team&&
     within(pet,z,kit.size)&&hidden(z)&&lineClear(pet,z)&&(!kit.cone||
      ((z.x-pet.x)*cx+(z.y-pet.y)*cy)>=kit.cone*Math.hypot(z.x-pet.x,z.y-pet.y)))
     .sort((a,b)=>Math.hypot(a.x-pet.x,a.y-pet.y)-Math.hypot(b.x-pet.x,b.y-pet.y)).slice(0,kit.cap);
    if(!targets.length)return null;
    pet.reconUntil=time+kit.recon;pet.reconRange=kit.size;pet.reconTargets=new Set(targets);
    pet.flameReadyAt=time+kit.recharge;
    return {profile:kit,targets};
   }else if(kit.support==='hunt'){
    if(!within(owner,pet,kit.size)||!lineClear(pet,owner))return null;
    const hunting=units.some(z=>z.kind==='camp'&&z.team===2&&z.hp>0&&within(owner,z,kit.size)&&within(pet,z,kit.size)&&visible(z)&&lineClear(pet,z)&&lineClear(owner,z));
    if(!hunting)return null;
    owner.petHuntUntil=time+4;
   }else if(kit.support==='haste'){
    if(!within(owner,pet,kit.size)||!lineClear(pet,owner))return null;
    const allies=[...new Set(units)].filter(z=>z!==owner&&z.kind==='hero'&&z.team===owner.team&&z.hp>0&&within(pet,z,kit.size)&&lineClear(pet,z))
     .sort((a,b)=>Math.hypot(a.x-pet.x,a.y-pet.y)-Math.hypot(b.x-pet.x,b.y-pet.y)).slice(0,kit.cap);
    if(!allies.length)return null;
    allies.unshift(owner);
    for(const ally of allies)ally.petHasteUntil=Math.max(ally.petHasteUntil||0,time+2.5);
    pet.flameReadyAt=time+kit.recharge;
    return {profile:kit,targets:[],allies};
   }else pet.lootRushUntil=time+5;
   pet.flameReadyAt=time+kit.recharge;
   return {profile:kit,targets:[]};
  }
  if(id==='fox'){const targets=flames(owner,pet,units,time,visible,lineClear);return targets.length?{profile:kit,targets}:null;}
  const targets=[...new Set(units)].filter(z=>z.kind==='hero'&&z.hp>0&&z.team===1-owner.team&&
   within(pet,z,kit.size)&&visible(z)&&lineClear(pet,z)).sort((a,b)=>Math.hypot(a.x-pet.x,a.y-pet.y)-Math.hypot(b.x-pet.x,b.y-pet.y)).slice(0,kit.cap);
  if(!targets.length)return null;
  pet.flameReadyAt=time+kit.recharge;
  if(kit.pounce){pet.pounceAt=time+.3;pet.pounceTarget=targets[0];}
  return {profile:kit,targets};
 }
 function pounce(owner,pet,time,visible,lineClear){
  const z=pet?.pounceTarget;
  if(!z||!Number.isFinite(time)||pet.pounceAt>time)return null;
  pet.pounceTarget=null;pet.pounceAt=0;
  return scoutActive(owner,pet)&&owner.petBattleLevel===7&&z.kind==='hero'&&z.hp>0&&
   z.team===1-owner.team&&within(pet,z,profiles.tigritsa.size)&&visible(z)&&lineClear(pet,z)?z:null;
 }
 function status(kit,target,time){
  if(!(target?.hp>0))return;
  if(kit.stun)target.petStunUntil=Math.max(target.petStunUntil||0,time+kit.stun);
  if(kit.frost)target.petFrostUntil=Math.max(target.petFrostUntil||0,time+kit.frost);
  if(kit.weaken)target.petWeakenUntil=Math.max(target.petWeakenUntil||0,time+kit.weaken);
 }
 // Scale actual hero-origin damage only. No pet, minion, boss or economic modifier.
 function damageScale(attacker,target,origin,time){
  if(attacker?.kind!=='hero'||origin!==attacker||!Number.isFinite(time))return 1;
  const weakness=attacker.petWeakenUntil>time?.88:1;
  return weakness*(attacker.petHuntUntil>time&&target?.kind==='camp'&&target.team===2?1.12:1);
 }
 function interrupt(kit,target,time,pending,cancelRecall){
  if(!kit?.interrupt||target?.kind!=='hero'||!(target.hp>0)||!Number.isFinite(time))return pending;
  cancelRecall(target);
  target.strikeEnd=time;target.castUntil=time;target.swing=0;
  return pending.filter(hit=>hit.a!==target);
 }
 // Existing level-7 support kits need context, not a mandatory enemy target.
 function botSupportIntent(kit,owner,c={}){
  if(!kit||!owner||!c.safe)return false;
  if(kit.support==='hunt')return !!(c.active&&c.hunting&&!c.duel);
  if(kit.support==='haste')return !!(c.active&&c.allies&&c.fight&&!c.duel);
  if(c.duel)return !!(c.active&&c.fight); // preserve the existing duel behavior
  if(kit.support==='loot')return !!(c.active&&!c.fight&&c.legalLoot);
  if(kit.support==='heal')return owner.max>0&&owner.max-owner.hp>=(kit.heal??45)&&(owner.hp<=owner.max*.70||c.active&&c.fight);
  return !!(c.active&&c.fight);
 }
 const lootPace=(owner,pet,time)=>scoutActive(owner,pet)&&owner.petBattleLevel===7&&
  (pet.state==='loot'||pet.state==='follow'&&pet.ownerId===owner.team*5+owner.i)&&pet.coinGoal&&!pet.coinGoal.claimed&&pet.lootRushUntil>time?1.32:1;
 return Object.freeze({pounce,lootPace,botSupportIntent,level,award,slow,speed,guard,scan,sees,flames,flameDamage,profile,special,status,damageScale,interrupt});
});

