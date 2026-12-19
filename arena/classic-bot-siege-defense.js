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
 const api=Object.freeze({create,PROFILE,ESCORT});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicBotSiegeDefense=api;
})(globalThis);
