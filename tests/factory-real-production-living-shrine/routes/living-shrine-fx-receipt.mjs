// Visual-only consumer of the actual accepted pilot receipt. No scheduler,
// gameplay authority, hit processing, hidden actor data, or arbitrary site
// fallback. The only visual is a ground mark at an authority-recorded cast origin.
import {planSolarGroundTrace,SOLAR_SURFACE_LIFE} from './solar-ground-trace.mjs';
const SITE=Object.freeze({x:724.1256185494964,y:551.4446459656789,r:32,zone:'ruins'});
const F=Number.isFinite,I=Number.isSafeInteger;
const sameSite=s=>s?.x===SITE.x&&s.y===SITE.y&&s.r===SITE.r&&s.zone===SITE.zone;
const HOLD=reason=>({status:'HOLD',reason,event:null});
function receiptValid(s,serial){
 const q=s?.last;
 return s?.serial===serial&&I(serial)&&serial>=0&&sameSite(s.site)&&s.capacity===240&&I(s.accepted)&&s.accepted>0&&
  I(q?.id)&&q.id>=s.accepted&&[q.time,q.incoming,q.absorbed,q.residual,q.remaining,s.remaining].every(F)&&
  q.incoming>0&&q.absorbed>=0&&q.residual>=0&&q.residual===q.incoming-q.absorbed&&q.absorbed<=q.incoming&&
  q.remaining===s.remaining&&q.remaining>=0&&q.remaining+q.absorbed<=s.capacity&&
  q.stockHit===(q.residual>0)&&q.broke===(q.absorbed>0&&q.remaining===0);
}
// Exact once per accepted serial/id (including a rejected visual witness).
// Call from existing render/visual boundary with live match serial + time.
// Snapshot must be actual authoritative LAST_CITY_LIVING_SHRINE_PILOT.snapshot()
// output, not externally supplied/guessed. This module never invents contact.
export function createLivingShrineFXReceiptConsumer(){
 let serial=null,lastId=0,lastAccepted=0;
 return Object.freeze({
  consume(snapshot,{enabled=false,factoryReady=false,currentSerial,now,v,w,height}={}){
   if(!enabled)return HOLD('disabled');
   if(!I(currentSerial)||currentSerial<0||!F(now))return HOLD('actual match context missing');
   if(serial!==currentSerial){
    if(serial!==null&&currentSerial<serial)return HOLD('stale match serial');
    serial=currentSerial;lastId=lastAccepted=0;
   }
   if(!receiptValid(snapshot,serial))return HOLD('no exact accepted shrine receipt');
   const q=snapshot.last;
   if(q.id<=lastId||snapshot.accepted<=lastAccepted)return HOLD('already consumed or stale receipt');
   lastId=q.id;lastAccepted=snapshot.accepted;
   if(!factoryReady)return HOLD('existing Premium Solar factory unavailable or disabled');
   const age=now-q.time;
   if(age<0||age>=SOLAR_SURFACE_LIFE)return HOLD('receipt outside original visual lifetime');
   const p=q.castOrigin;
   // Independent AoE at the true local hero's cast origin, NOT shrine hit.
   // Capture at legal queue time before the actor can move. No target data.
   if(p?.contactKind!=='cast-origin'||p.source!=='living-shrine-accepted-cast'||p.serial!==serial||p.id!==q.id||
      p.publicVisible!==true||![p.x,p.y,p.angle,p.castTime,p.impactAt].every(F)||p.castTime>p.impactAt||p.impactAt>q.time||
      Math.abs(p.impactAt-p.castTime-.18)>1e-7)return HOLD('no exact authority-recorded public cast origin');
   const event={a:{x:p.x,y:p.y},mode:'surface-reaction',surfaceReaction:'tanuki-solar',contactKind:'cast-origin',style:4,angle:p.angle,life:SOLAR_SURFACE_LIFE-age,max:SOLAR_SURFACE_LIFE};
   const effect=planSolarGroundTrace({...v,combatFx:[{...event,life:event.life/event.max}]},w,height,{enabled:true});
   if(!effect)return HOLD('existing WORLD trace geometry/visibility guard rejected');
   // Caller can append this ONE raw event to existing FX queue, no new clock.
   return {status:'READY_EVENT',event,receipt:{serial,id:q.id,incoming:q.incoming,absorbed:q.absorbed,residual:q.residual,broke:q.broke}};
  }
 });
}
