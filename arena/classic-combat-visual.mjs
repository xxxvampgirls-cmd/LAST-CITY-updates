// Deterministic variation is tied to the attack event, not frame rate or a
// simulation RNG. Every fifteen strikes give all five slots three turns.
const order=Object.freeze([0,1,2,3,4,1,4,0,2,3,0,4,2,1,3]);
export function strikeVariation(id,sequence){
 const step=Math.max(0,Math.trunc(sequence||1)-1);
 return (order[(step+Math.abs(id*3))%15]+id)%5;
}
export function contactPhase(phase,hit,clip){
 if(phase<=0)return 0;if(phase>=1)return 1;
 if(!(hit>.055&&hit<.94&&clip>.055&&clip<.94))return phase;
 return phase<=hit?phase/hit*clip:clip+(1-clip)*(phase-hit)/(1-hit);
}
