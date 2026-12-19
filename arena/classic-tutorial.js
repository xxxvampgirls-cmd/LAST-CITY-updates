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
 function markerPosition(p,w,h,card){
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const fits=p.x>=55&&p.x<=w-55&&p.y>=h*.28&&p.y<=h*.79;
  let x=fits?p.x:clamp(p.x,w*.20,w*.80),y=fits?p.y:clamp(p.y,h*.28,h*.79);
  let arrow=!fits;
  if(card&&x+70>card.left&&x-70<card.right&&y+24>card.top&&y-34<card.bottom){
   y=Math.min(h*.80,card.bottom+40);
   if(y-34<card.bottom){
    const left=card.left-74,right=card.right+74;
    if(left>=70&&(right>w-70||Math.abs(left-x)<=Math.abs(right-x)))x=left;
    else if(right<=w-70)x=right;
    else y=Math.min(h-27,card.bottom+40);
   }
   arrow=true;
  }
  const angle=Math.atan2(p.y-y,p.x-x);
  return {x,y,arrow,angle};
 }
 const api=Object.freeze({create,stages,targetDistance,maxMovePerTick,markerPosition});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicTutorial=api;
})(globalThis);
