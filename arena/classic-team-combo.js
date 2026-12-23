/* Match-local team synergy. Pure calculation: only the existing damage pipeline
 * can commit an actual positive HP loss. No separate damage/reward event. */
(function(g){
 'use strict';
 const SCHOOLS=['blade','shadow','earth','storm','energy'],WINDOW=3,COOLDOWN=8,FACTOR=.08,CAP=10;
 function source(h,kind){
  if(!h||h.kind!=='hero'||![0,1].includes(h.team))return null;
  const id=Number.isInteger(h.id)?h.id:h.team*5+h.i;
  if(!Number.isInteger(id)||id<0||id>=10||Math.floor(id/5)!==h.team)return null;
  return Object.freeze({team:h.team,id,kind,school:kind==='hero'?SCHOOLS[id%5]:'companion'});
 }
 function heroSource(h){return source(h,'hero')}
 function petSource(h,level){return level>=7?source(h,'pet'):null}
 function live(mark,now){return !!mark&&now>=mark.at&&now-mark.at<WINDOW}
 function matches(prior,next){
  if(prior.team!==next.team||prior.id===next.id&&prior.kind===next.kind||prior.kind==='pet'&&next.kind==='pet')return false;
  return prior.kind!==next.kind||prior.school!==next.school;
 }
 // Existing schools, symmetric reactions. The control combination exchanges
 // half its damage bonus for a short existing movement slow, never a stun.
 function reaction(a,b){
  if(a.kind!==b.kind)return 'companion-link';
  const key=[a.school,b.school].sort().join('+');
  return ({'blade+earth':'stone-break','blade+energy':'energy-blade','blade+shadow':'eclipse','blade+storm':'storm-blade','earth+energy':'dawn-pulse','earth+shadow':'shadow-seal','earth+storm':'storm-seal','energy+shadow':'void-pulse','energy+storm':'thunder-pulse','shadow+storm':'night-storm'})[key]||'synergy';
 }
 function plan(target,s,now,raw){
  const prior=target?.comboMark;
  if(!target||target.kind!=='hero'||target.hp<=0||![0,1].includes(target.team)||!s||s.team!==1-target.team||
     !Number.isFinite(now)||!Number.isFinite(raw)||raw<=0||target.comboReadyAt>now)return {source:null,raw,bonus:0,trigger:false,at:now,prior};
  const trigger=live(prior,now)&&matches(prior.source,s);
  const kind=trigger?reaction(prior.source,s):null,control=kind==='storm-seal';
  return {source:s,raw,bonus:trigger?Math.min(CAP*(control?.5:1),raw*FACTOR*(control?.5:1)):0,trigger,at:now,prior,reaction:kind,slow:control?.45:0};
 }
 function clear(target){delete target.comboMark;delete target.comboReadyAt}
 function commit(target,p,now,applied){
  if(!p?.source||!Number.isFinite(applied)||applied<=0||target.comboMark!==p.prior||target.comboReadyAt>now||now!==p.at)return false;
  if(p.trigger){delete target.comboMark;if(target.hp>0){target.comboReadyAt=now+COOLDOWN;if(p.slow>0)target.petSlowUntil=Math.max(target.petSlowUntil||0,now+p.slow)}else clear(target);return true}
  if(target.hp<=0){clear(target);return false}
  // Do not extend the window indefinitely with the same move or pet chain.
  if(!live(p.prior,now))target.comboMark={source:p.source,at:now};
  return false;
 }
 const api=Object.freeze({heroSource,petSource,plan,commit,clear,WINDOW,COOLDOWN,FACTOR,CAP});
 typeof module==='object'&&module.exports?module.exports=api:g.ClassicTeamCombo=api;
})(globalThis);
