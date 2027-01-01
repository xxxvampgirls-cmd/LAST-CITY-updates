// Cosmetic variation only on the existing blocked-shallows motifs.
// No asset replacement, new vertices, placement, occupancy or gameplay edits.
export const MOTIF_VERSION='1.0.0';
const hash=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295};
export function shoreMotifVariation(f,sign,j){
 if(!Number.isFinite(f)||f<0||f>1||![1,-1].includes(sign)||!Number.isInteger(j)||j<0||j>3)throw Error('Invalid shoreline motif');
 const half=Math.round(Math.min(f,1-f)*1000),side=f>.5?-sign:sign,seed=half*41+side*97+817;
 const v=Math.floor(hash(seed)*3),r0=hash(seed+j*213+11),r1=hash(seed+j*311+17),r2=hash(seed+j*479+71);
 if(j===0)return {asset:'crag',r:8.8+r0*4.2,h:5.8+r1*3.2,angle:r2*Math.PI*2};
 const heights=[[17.8,10.5,14.0],[10.2,17.8,8.8],[13.0,8.6,17.8]][v],h=Math.min(18,heights[j-1]*(.95+.05*r1));
 return {asset:'grass',r:5.1+r0*1.9,h,angle:j*.9+(r2-.5)*1.9}
}
