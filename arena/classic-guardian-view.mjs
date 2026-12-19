// View-only sampling for the existing Guardian GLB and attack schedule.
export const GUARDIAN_RELEASE_POSE=.49;
const FINISH=.52;
const clamp01=x=>Math.min(1,Math.max(0,x));
export function guardianCastVisual(previous,z,time) {
 if(!(z.hp>0))return null;
 const at=z.warning?.at;
 if(Number.isFinite(at)&&time<=at){
  // The existing basic (1.24 s) and enraged (.87 s) warnings are authoritative.
  const lead=(z.warning.damage===34)? .87 : 1.24;
  const phase=clamp01(1-(at-time)/lead);
  return {at,action:'Warning',frame:GUARDIAN_RELEASE_POSE*(1-(1-phase)**2)};
 }
 // Cancellation (death, missing target/reset) never displays a release.
 const age=time-(previous?.at??Infinity);
 if(age<0||age>=FINISH)return null;
 const phase=clamp01(age/FINISH);
 return {at:previous.at,action:'Release',frame:GUARDIAN_RELEASE_POSE+(1-GUARDIAN_RELEASE_POSE)*(1-(1-phase)**2)};
}
export function guardianLabelHeight(z,u,fallback){
 return z?.kind==='guardian'&&u?.type==='lord2'&&Number.isFinite(u.visualHeight)?u.visualHeight+11:fallback;
}
