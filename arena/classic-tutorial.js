(function(root){
 'use strict';
 const stages=Object.freeze(['move','attack','ability','gold','tower']),targetDistance=55,maxMovePerTick=24;
 function create({onChange}={}){
  let collectedEarly=false,state=Object.freeze({status:'idle',stage:null,index:-1,distance:0});
  function set(status,index,distance){
   if(state.status===status&&state.index===index&&state.distance===distance)return state;
   state=Object.freeze({status,stage:status==='active'?stages[index]:null,index,distance});
   onChange?.(state);return state;
  }
  return {
   start(){collectedEarly=false;return set('active',0,0);},
   skip(){return state.status==='active'?set('dismissed',state.index,state.distance):state;},
   emit(kind,payload){
    if(state.status!=='active')return state;
    const {stage,index,distance}=state;
    if(stage==='move'){
     const delta=payload?.distance;
     if(kind!=='move'||!Number.isFinite(delta)||delta<=0||delta>maxMovePerTick)return state;
     const total=Math.min(targetDistance,distance+delta);
     return set('active',total>=targetDistance?1:0,total);
    }
    if(stage==='ability'&&kind==='gold'){collectedEarly=true;return state;}
    if(stage==='ability'&&kind==='ability'&&collectedEarly)return set('active',4,distance);
    if(kind==='tower'&&(stage==='gold'||stage==='tower'))return set('completed',stages.length,distance);
    return kind===stage?set('active',index+1,distance):state;
   },
   get state(){return state;}
  };
 }
 const api=Object.freeze({create,stages,targetDistance,maxMovePerTick});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicTutorial=api;
})(globalThis);
