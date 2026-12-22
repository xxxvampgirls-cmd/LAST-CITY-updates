/* Sakura-only UI geometry, based on authoritative cast timing, not damage logic. */
(function(root){
 'use strict';
 const TAU=Math.PI*2, HALF=Math.acos(.2), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
 function sectorPoints(c,n=40){
  const points=c.cone?[{x:c.x,y:c.y}]:[],start=c.cone?c.angle-HALF:0,sweep=c.cone?HALF*2:TAU;
  for(let i=0;i<=n;i++){const a=start+sweep*i/n;points.push({x:c.x+Math.cos(a)*c.reach,y:c.y+Math.sin(a)*c.reach})}
  return points;
 }
 function warning(c,{now,side,duel=false,visible=true}){
  if(!c||!visible||duel!==c.duel||now<c.born||now>=c.end||!(c.reach>0)||c.impact<=c.born)return null;
  const windup=now<c.impact,progress=clamp((now-c.born)/(c.impact-c.born)),alpha=windup?1:Math.max(0,.52*(1-(now-c.impact)/Math.max(.01,c.end-c.impact)));
  return {...c,windup,progress,alpha,role:c.team===side?'ally':c.team===2?'neutral':'enemy'};
 }
 const styles={
  enemy:{stroke:'#ff7962',fill:'#d8342428',inner:'#ffe0bd',dash:[]},
  ally:{stroke:'#70dcfa',fill:'#438cad1f',inner:'#e0faff',dash:[7,5]},
  neutral:{stroke:'#ffd181',fill:'#c98f3030',inner:'#fff1b6',dash:[6,4]}
 };
 function roleStyle(role){return styles[role]||styles.neutral}
 const radii={hero:24,minion:12,siege:32,camp:26,tower:40,base:99,lord:39,guardian:39,bridge:46};
 function lockRadius(o){return radii[o.kind]||22}
 function projectileColor(team,side){return team===2?styles.neutral.stroke:team===0||team===1?(team===side?styles.ally.stroke:styles.enemy.stroke):null}
 function concealment({sameTeam,inCover,hidden,alive}){
  if(!sameTeam||!inCover||!alive)return {alpha:1,label:null};
  return hidden?{alpha:.45,label:'СКРЫТНОСТЬ · В КУСТАХ'}:{alpha:1,label:'РАСКРЫТ · В КУСТАХ'};
 }
 const api={sectorPoints,warning,roleStyle,lockRadius,projectileColor,concealment};
 root.ClassicCombatReadability=Object.freeze(api);
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
