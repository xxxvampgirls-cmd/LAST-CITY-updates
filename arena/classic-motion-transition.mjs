// Preserve continuous blend weights when a neutral locomotion transition reverses.
// Never reuse an interrupted attack/cast/death or restart an existing loop on reversal.
export function reverseNeutralBlend(u,g,loop,serial,forced,t){
 if(!u.premiumMotion||!loop||forced||serial!=='neutral'||u.serial!=='neutral'||u.previousSerial!=='neutral'||!u.loop||!u.previousLoop||u.previous!==g||!u.active||u.active===g||!Number.isFinite(u.fade)||u.fade<0||u.fade>=1)return false;
 const old=u.active;u.active=g;u.previous=old;u.fade=1-u.fade;u.began=t;u.sampled=null;
 // smoothstep(1-x) = 1-smoothstep(x), so both pose weights remain continuous.
 return true;
}
