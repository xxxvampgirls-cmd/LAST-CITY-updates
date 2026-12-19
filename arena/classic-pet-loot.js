/* A companion may pick up an existing, landed neutral drop for its own hero. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicPetLoot=api;
})(globalThis,function(){
 'use strict';
 const LAND=.55,EXPIRE=45,CONTACT=14,LEASH=112,REACH=68;
 const IDLE_SUMMON=new Set(['idle','look','sit','sleep','sniff','explore','follow']);
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 const key=h=>h.team*5+h.i;
 function credit(h,heroes){
  return h?.kind==='hero'&&Number.isInteger(h.i)&&h.i>=0&&h.i<5&&(h.team===0||h.team===1)&&heroes[key(h)]===h?h:null;
 }
 function safe(h,time){
  const danger=h?.visualEnemy;
  return point(h)&&h.hp>0&&!(h.strikeEnd>time||h.castUntil>time||h.swing>time||h.dashMotion?.end>time||h.recoilUntil>time)
    &&!(danger?.hp>0&&point(danger)&&sq(h,danger)<Math.max(112,(h.spec?.range||0)+12)**2);
 }
 const landed=(c,time)=>point(c)&&!c.claimed&&time-c.born>=LAND&&time-c.born<EXPIRE;
 function passive(h,p){
  return point(p)&&p.visible===true&&p.ownerId===key(h)&&p.state==='follow'&&!p.terminal;
 }
 function claim(c,time,{heroes,party,player,summon,clear}){
  if(!landed(c,time))return null;
  const h=credit(c.owner,heroes);
  if(!safe(h,time))return null;
  let p=party[key(h)];
  if(h===player&&summon?.summoned){
   p=summon;
   if(!point(p)||!IDLE_SUMMON.has(p.state)||p.bite||p.commandUntil>time||p.attackUntil>time)return null;
  }else if(!passive(h,p))return null;
  if(sq(h,c)>LEASH**2||sq(h,p)>LEASH**2||sq(p,c)>CONTACT**2||!clear(p,c))return null;
  return {hero:h,pet:p};
 }
 function target(h,p,coins,time,clear){
  if(!safe(h,time)||h.walk>time||!passive(h,p)||p.ownerSpeed>24||sq(h,p)>LEASH**2)return null;
  let best=null,closest=REACH**2;
  for(const c of coins){
   if(c.owner!==h||!landed(c,time)||sq(h,c)>LEASH**2)continue;
   const d=sq(p,c);
   if(d<closest&&clear(p,c)){best=c;closest=d;}
  }
  return best;
 }
 return {credit,claim,target};
});
