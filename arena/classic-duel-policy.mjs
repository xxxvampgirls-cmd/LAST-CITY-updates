/* Deterministic, side-effect-free policy for Classic's experimental duel.
 * Integration must preserve actual hero objects and ordinary match simulation. */
export const DUEL_RULES=Object.freeze({startAt:180,requestLifetime:8,requestCooldown:20,heroCooldown:95,globalCooldown:45,duration:35,maxDistance:240});
const idOf=h=>h?.ownerId??h?.id??(Number.isInteger(h?.team)&&Number.isInteger(h?.i)?h.team*5+h.i:null);
const validHero=h=>h&&idOf(h)!==null&&(h.team===0||h.team===1)&&h.alive!==false&&h.hp>0;
const copy=q=>q?{...q,players:q.players.slice()}:null;
export function createDuelPolicy(){
 let pending=null,active=null,nextGlobal=0,serial=0;
 const cooldown=new Map(),CD=DUEL_RULES;
 function expire(t){if(pending&&t>=pending.until){pending=null;return true}return false}
 function request(a,b,t,context={}){
  expire(t);
  const x=idOf(a),y=idOf(b);
  if(!Number.isFinite(t)||t<CD.startAt||t<nextGlobal||pending||active||!validHero(a)||!validHero(b)||x===y||a.team===b.team||
    (cooldown.get(x)||0)>t||(cooldown.get(y)||0)>t||!context.visible||context.strategic||context.busy||!Number.isFinite(context.distance)||context.distance>CD.maxDistance||context.distance<0)return false;
  pending={id:++serial,players:[x,y],from:x,to:y,at:t,until:t+CD.requestLifetime};
  cooldown.set(x,t+CD.requestCooldown);
  return true;
 }
 function accept(hero,t,context={}){
  expire(t);
  if(!pending||active||idOf(hero)!==pending.to||!validHero(hero)||context.strategic||context.busy||context.valid===false)return null;
  active={id:pending.id,players:pending.players.slice(),from:pending.from,to:pending.to,at:t,until:t+CD.duration};
  pending=null;return copy(active);
 }
 function decline(hero,t){
  expire(t);if(!pending||idOf(hero)!==pending.to)return false;
  cooldown.set(pending.from,Math.max(cooldown.get(pending.from)||0,t+CD.requestCooldown));pending=null;return true;
 }
 function finish(winner,t,reason='ko'){
  if(!active||winner!==null&&!active.players.includes(winner))return null;
  const result={...copy(active),winner,reason,ended:t};
  for(const p of active.players)cooldown.set(p,t+CD.heroCooldown);
  nextGlobal=t+CD.globalCooldown;active=null;return result;
 }
 function tick(t){expire(t);return active&&t>=active.until?finish(null,t,'timeout'):null}
 function abort(t){pending=null;return active?finish(null,t,'match-end'):null}
 function sameSpace(a,b){
  if(!active)return true;
  return active.players.includes(idOf(a))===active.players.includes(idOf(b));
 }
 return {request,accept,decline,expire,tick,finish,abort,sameSpace,pending:()=>copy(pending),active:()=>copy(active),
  cooldown:(hero,t)=>Math.max(0,(cooldown.get(idOf(hero))||0)-t,nextGlobal-t),
  reset(){pending=active=null;cooldown.clear();nextGlobal=0;serial=0;}};
}
export function botDuelAccept(c){
 if(!c?.visible||c.strategic||c.busy||c.ownHP<.55||c.opponentHP<.30||c.nearbyEnemies>c.nearbyAllies+1)return false;
 if(![c.ownHP,c.opponentHP,c.ownPower,c.opponentPower,c.nearbyAllies,c.nearbyEnemies].every(Number.isFinite)||c.opponentPower<=0||c.ownPower<=0)return false;
 const ratio=(c.ownHP*c.ownPower)/(Math.max(.35,c.opponentHP)*c.opponentPower);
 return ratio>=.84&&ratio<=1.8;
}
