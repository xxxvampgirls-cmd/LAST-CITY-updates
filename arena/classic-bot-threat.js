/* Classic combat AI consumes the same geometry as the visible monster warning. */
(function(root){
 'use strict';
 const TAU=Math.PI*2,EPS=.001,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 function willHit(s,p,pad=0){
  if(s.target&&s.target!==p&&s.target!==p.botOwner)return false;
  const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy);
  if(Number.isFinite(s.reach)){
   const co=Math.cos(s.angle),si=Math.sin(s.angle),x=dx*co+dy*si,y=dy*co-dx*si;
   return x>=-pad&&x<=s.reach+pad&&Math.abs(y)<=s.halfWidth+pad;
  }
  return d<=(s.radius||0)+pad&&d>=Math.max(0,(s.inner||0)-pad)&&
    (!s.arc||Math.abs(wrap(Math.atan2(dy,dx)-s.angle))<=s.arc+(pad?Math.min(.4,pad/Math.max(d,pad)):0));
 }
 function fromActors(list,now){
  const out=[];
  for(const z of list){
   if(z.hp<=0)continue;
   const x=z.attackTelegraph,m=z.wolf||z.scarab;
   if(x&&x.until>now){
    const target=Number.isFinite(x.reach)?x.target||m?.foe||m?.target||null:null;
    const home=z.home||z;out.push({...x,target,key:[z.kind,z.name,z.owner,home.x,home.y,x.started].join('/'),hold:(z.species==='cyberwolf'||z.species==='scarab') ? .3 : .06});continue;
   }
   const old=z.warning;
   if(old&&old.at>now)out.push({x:z.x,y:z.y,radius:old.radius,started:old.at-1.1,until:old.at,key:[z.kind,z.name,z.x,z.y,old.at].join('/'),hold:.06});
  }
  return out;
 }
 function pick(h,warnings,now,legal,reaction=.12){
  const active=warnings.filter(s=>s.until>now&&now-(s.started??now)>=(typeof reaction==='function'?reaction(s,h):reaction)&&willHit(s,h,4));
  if(!active.length)return null;
  // Keep the dangerous shape at its fixed impact location. Offer the closest legal exit, not an arbitrary retreat.
  active.sort((a,b)=>a.until-b.until);
  const danger=active[0],axis=Number.isFinite(danger.reach)?danger.angle+Math.PI/2:Math.atan2(h.y-danger.y,h.x-danger.x);
  const distance=Math.max(18,Math.min(128,(danger.until-now)*153+13));
  for(let d=10;d<=distance+EPS;d+=7){
   for(let j=0;j<16;j++){
    const a=axis+(j%2?-1:1)*Math.ceil(j/2)*TAU/16;
    const q={x:h.x+Math.cos(a)*d,y:h.y+Math.sin(a)*d,botOwner:h};
    if(warnings.some(s=>s.until>now&&willHit(s,q,7))||!legal(h,q))continue;
    return {x:q.x,y:q.y};
   }
  }
  return null;
 }
 const api=Object.freeze({willHit,pick,fromActors});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicBotThreat=api;
})(globalThis);
