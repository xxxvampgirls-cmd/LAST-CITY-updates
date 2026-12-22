/* LAST CITY Classic · bounded, match-time camp rewards. No external dependencies. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicCampBoons=api;
})(globalThis,function(){
 'use strict';
 const profiles=Object.freeze({
  scarab:Object.freeze({id:'gold',label:'Золотая добыча',hint:'+10 монет в добыче',color:'#eac56b',duration:0,loot:10}),
  plasmabeast:Object.freeze({id:'plasma',label:'Импульс плазмы',hint:'Навыки −15% перезарядки',color:'#8fd9ff',duration:18}),
  energy:Object.freeze({id:'guard',label:'Энергобарьер',hint:'Поглощает 45 урона',color:'#90e9d5',duration:18}),
  cyberwolf:Object.freeze({id:'speed',label:'След волка',hint:'Скорость +8%',color:'#a4c5ff',duration:18}),
  hunterdrone:Object.freeze({id:'heal',label:'Ремонтный импульс',hint:'До +48 HP за 6 сек.',color:'#97e6a5',duration:6}),
  ore:Object.freeze({id:'attack',label:'Рудное лезвие',hint:'+6 к обычной атаке',color:'#f5ad73',duration:18})
 });
 function profile(z){
  if(!z||z.kind!=='camp'||z.team!==2)return null;
  return profiles[z.species]||(z.name==='Энергоголем'?profiles.energy:z.name==='Рудный жук'?profiles.ore:z.name==='Дрон-охотник'?profiles.hunterdrone:null)||null;
 }
 const isHero=h=>h?.kind==='hero'&&h.hp>0;
 function active(h,now){
  const b=h?.campBoon;
  return isHero(h)&&b&&b.until>now?b:null;
 }
 const lootBonus=z=>profile(z)?.loot||0;
 function grant(h,z,now){
  const p=profile(z);if(!p||!isHero(h)||!Number.isFinite(now))return null;
  if(!p.duration)return p;
  // Same source cannot refill a consumable or repeatedly reduce a cooldown.
  // Different camp replaces the old boon; no stack of simultaneous stat boosts.
  if(active(h,now)?.id===p.id)return null;
  h.campBoon={...p,at:now,until:now+p.duration,remaining:p.id==='guard'?45:0};
  if(p.id==='plasma')for(const key of ['ult','dash','petCd']){
   if(Number.isFinite(h[key])&&h[key]>now)h[key]-=Math.min(2,(h[key]-now)*.15);
  }
  return p;
 }
 const speed=(h,t)=>active(h,t)?.id==='speed'?1.08:1;
 const attack=(h,t)=>active(h,t)?.id==='attack'?6:0;
 const cooldown=(h,n,t)=>active(h,t)?.id==='plasma'?n*.85:n;
 function absorb(h,n,t){
  const b=active(h,t);if(!b||b.id!=='guard'||!(n>0))return 0;
  const used=Math.min(b.remaining,n);b.remaining-=used;return used;
 }
 function step(h,t,dt){
  const b=h?.campBoon;if(!b||!isHero(h))return;
  if(b.id==='heal'){
   const span=Math.max(0,Math.min(t,b.until)-Math.max(t-dt,b.at));
   if(span>0)h.hp=Math.min(h.max,h.hp+8*span);
  }
  if(t>=b.until)clear(h);
 }
 function clear(h){if(h)h.campBoon=null}
 return {profiles,profile,lootBonus,grant,active,speed,attack,cooldown,absorb,step,clear};
});
