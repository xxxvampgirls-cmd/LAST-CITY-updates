/* Independent interception and escort duties for a real Lord siege. */
(function(root){
 'use strict';
 const PROFILE=Object.freeze({scan:.27,towerThreat:268,baseThreat:254,joinWithin:585,holdWithin:635,minHealth:.55});
 const ESCORT=Object.freeze({scan:.29,laneProgress:.23,joinWithin:365,holdWithin:430,minHealth:.58,minSiegeHealth:.22});
 const alive=o=>o&&o.hp>0;
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function create(){
  let reservation=null,tracked=null,scanAt=0;
  let escort=null,escortSiege=null,escortScan=0;
  function updateEscort(now,siege,heroes,player,busy){
   if(!alive(siege)||siege.kind!=='siege'||siege.lane!==1||
     (siege.team!==0&&siege.team!==1)||siege.hp<(siege.max||800)*ESCORT.minSiegeHealth||
     !(siege.team?1-siege.f>=ESCORT.laneProgress:siege.f>=ESCORT.laneProgress)){
    escort=escortSiege=null;escortScan=0;return;
   }
   if(siege!==escortSiege){escort=null;escortSiege=siege;escortScan=0;}
   const eligible=(h,range)=>h!==player&&h.team===siege.team&&h.lane===1&&alive(h)&&!h.aiHeal&&
      h.hp>=h.max*ESCORT.minHealth&&d(h,siege)<=range&&!busy?.(h,siege);
   if(escort&&eligible(escort.hero,ESCORT.holdWithin))return;
   if(!escort&&now<escortScan)return;
   escort=null;escortScan=now+ESCORT.scan;
   let hero=null,shortest=Infinity;
   for(const h of heroes)if(eligible(h,ESCORT.joinWithin)){
    const range=d(h,siege);
    if(range<shortest||(range===shortest&&h.i<hero.i)){hero=h;shortest=range;}
   }
   if(hero)escort={hero,siege};
  }
  // Not a retreat override: healing, active duels and already-engaged boss encounters retain priority.
  function usable(h,side,siege,player,busy,hold){
   return h!==player&&h.team===side&&h.lane===1&&alive(h)&&!h.aiHeal&&h.hp>=h.max*PROFILE.minHealth&&
     d(h,siege)<=(hold?PROFILE.holdWithin:PROFILE.joinWithin)&&!busy?.(h,siege);
  }
  function update(now,siege,heroes,towers,bases,player,busy){
   updateEscort(now,siege,heroes,player,busy);
   if(!alive(siege)||siege.kind!=='siege'||siege.lane!==1||(siege.team!==0&&siege.team!==1)){
    reservation=tracked=null;scanAt=0;return null;
   }
   const team=1-siege.team;
   const changed=tracked!==siege;
   if(changed){tracked=siege;reservation=null;scanAt=0;}
   const incumbent=reservation?.hero;
   const held=incumbent&&usable(incumbent,team,siege,player,busy,true);
   if(!held&&incumbent)reservation=null;
   if(now<scanAt&&!changed&&!incumbent)return reservation;
   if(now<scanAt&&held)return reservation;
   scanAt=now+PROFILE.scan;
   let tower=null,nearest=Infinity,any=false;
   for(const t of towers){
    if(t.team!==team||t.lane!==1||!alive(t))continue;
    any=true;
    const range=d(t,siege);if(range<nearest){tower=t;nearest=range;}
   }
   const objective=any?(nearest<=PROFILE.towerThreat?tower:null):
    (alive(bases[team])&&d(bases[team],siege)<=PROFILE.baseThreat?bases[team]:null);
   if(!objective){reservation=null;return null;}
   if(held){reservation.objective=objective;return reservation;}
   let pick=null,score=Infinity;
   for(const h of heroes){
    if(!usable(h,team,siege,player,busy,false))continue;
    const detail=d(h,siege)-Math.min(210,h.spec?.range||0)*.32;
    if(detail<score||(detail===score&&h.i<pick.i)){score=detail;pick=h;}
   }
   reservation=pick?{hero:pick,siege,objective}:null;
   return reservation;
  }
  return {update,get current(){return reservation;},get escort(){return escort;},reset(){reservation=tracked=escort=escortSiege=null;scanAt=escortScan=0;}};
 }
 const DIFFICULTIES=Object.freeze([
  {lag:1.6,maxBots:1},{lag:1.15,maxBots:2},{lag:.8,maxBots:3},{lag:.5,maxBots:3},{lag:.28,maxBots:4}
 ].map(Object.freeze));
 const TYPES=new Set(['rally','retreat','lord','defend','attack']);
 function createOrders(){
  let order=null;
  function issue(type,now,team,level=2){
   if(!TYPES.has(type)||!Number.isFinite(now)||(team!==0&&team!==1)||!DIFFICULTIES[level]||
     (order&&now-order.at<.65))return false;
   order={type,at:now,team,level};return true;
  }
  function read(c){
   if(!order||order.team!==c.team)return null;
   const {type,at,level,team}=order,profile=DIFFICULTIES[level];
   if(c.now<at+profile.lag||c.now>=at+12)return null;
   const foe=z=>alive(z)&&z.kind==='hero'&&z.team===1-team&&c.visible(z);
   const danger=c.base?.hp>0&&c.heroes.some(z=>foe(z)&&d(z,c.base)<290);
   if(danger&&type!=='defend'&&type!=='retreat')return null;
   let target;
   if(type==='rally')target=alive(c.player)?c.player:null;
   if(type==='retreat')target=alive(c.base)?c.base:null;
   if(type==='lord')target=alive(c.lord)&&c.lord.kind==='lord'?c.lord:null;
   if(type==='attack')target=alive(c.focus)&&c.focus.team===1-team&&c.visible(c.focus)&&
     !c.protected(c.focus)?c.focus:null;
   if(type==='defend'){
    const threats=c.heroes.filter(foe);
    let best=Infinity;
    for(const t of c.towers)if(alive(t)&&t.team===team)
      for(const h of threats){const dist=d(h,t);if(dist<235&&dist<best){best=dist;target=t;}}
    if(danger)target=c.base;
   }
   if(!target)return null;
   const heroes=c.heroes.filter(h=>h.kind==='hero'&&h.team===team&&h!==c.player&&alive(h)&&
     !h.aiHeal&&!c.busy(h)&&(type==='retreat'||h.hp>=h.max*.52)&&(type==='retreat'||d(h,target)<770))
     .sort((a,b)=>(type==='retreat'?d(b,target)-d(a,target):d(a,target)-d(b,target))||a.i-b.i).slice(0,type==='lord'?Math.max(2,profile.maxBots):profile.maxBots);
   if(!heroes.length||type==='lord'&&heroes.length<2)return null;
   return {type,target,heroes};
  }
  return {issue,read,reset(){order=null}};
 }
 // Counter a visible push rather than inspecting the opponent's command or hidden plans.
 function pressureResponse(c,level=2){
  if(!DIFFICULTIES[level])return null;
  const foes=c.heroes.filter(h=>h.kind==='hero'&&h.team===1-c.team&&alive(h)&&c.visible(h));
  if(foes.length<2)return null;
  const threat=(q,range)=>foes.filter(h=>d(q,h)<range);
  let target=alive(c.base)&&!c.protected(c.base)&&threat(c.base,275).length>=2?c.base:null;
  if(!target){
   let best=Infinity;
   for(const t of c.towers)if(t.team===c.team&&alive(t)&&!c.protected(t)){
    const enemies=threat(t,200);
    if(enemies.length<2)continue;
    const nearest=Math.min(...enemies.map(h=>d(h,t)));
    if(nearest<best){best=nearest;target=t;}
   }
  }
  if(!target)return null;
  const rolePriority=h=>h.spec?.role==='Танк'?55:
    ['Стрелок','Маг'].includes(h.spec?.role)?30:0;
  const heroes=c.heroes.filter(h=>h.kind==='hero'&&h.team===c.team&&h!==c.player&&alive(h)&&
    !h.aiHeal&&h.hp>=h.max*.55&&!c.busy(h)&&d(h,target)<(target===c.base?550:425))
    .sort((a,b)=>(d(a,target)-rolePriority(a))-(d(b,target)-rolePriority(b))||a.i-b.i)
    .slice(0,target===c.base&&level>=3?2:1);
  return heroes.length?{type:'counter',target,heroes}:null;
 }
 const api=Object.freeze({create,PROFILE,ESCORT,createOrders,DIFFICULTIES,pressureResponse});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicBotSiegeDefense=api;
})(globalThis);
