/* One central-lane defender for a real enemy Lord siege. The normal bot still chooses and fights its target. */
(function(root){
 'use strict';
 const PROFILE=Object.freeze({scan:.27,towerThreat:268,baseThreat:254,joinWithin:585,holdWithin:635,minHealth:.55});
 const alive=o=>o&&o.hp>0;
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function create(){
  let reservation=null,tracked=null,scanAt=0;
  // Not a retreat override: healing, active duels and already-engaged boss encounters retain priority.
  function usable(h,side,siege,player,busy,hold){
   return h!==player&&h.team===side&&h.lane===1&&alive(h)&&!h.aiHeal&&h.hp>=h.max*PROFILE.minHealth&&
     d(h,siege)<=(hold?PROFILE.holdWithin:PROFILE.joinWithin)&&!busy?.(h,siege);
  }
  function update(now,siege,heroes,towers,bases,player,busy){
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
  return {update,get current(){return reservation;},reset(){reservation=tracked=null;scanAt=0;}};
 }
 const api=Object.freeze({create,PROFILE});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicBotSiegeDefense=api;
})(globalThis);
