(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicRecall=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 const seconds=6;
 function create(){
  let casting=new WeakMap();
  return {
   start(hero,now){if(casting.has(hero))return false;casting.set(hero,now);return true;},
   cancel(hero){return casting.delete(hero);},
   progress(hero,now){return casting.has(hero)?Math.min(1,Math.max(0,(now-casting.get(hero))/seconds)):null;},
   finish(hero,now){if(!casting.has(hero)||now-casting.get(hero)<seconds-1e-8)return false;casting.delete(hero);return true;},
   reset(){casting=new WeakMap();}
  };
 }
 function botSafe({hpRatio,homeDistance,nearestThreat,now,lastHit}){
  return hpRatio<.29&&homeDistance>=520&&nearestThreat>=395&&now-lastHit>=3;
 }
 return {create,botSafe,seconds};
});
