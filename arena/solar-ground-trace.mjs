// Original local solar contact mark in the existing 16-effect Premium FX pool.
// This adapter never creates events or observes occupancy. The event emitter
// must certify a resolved visible/public actual contact (= exact enum below).
export const SOLAR_SURFACE_LIFE=1.25;
const F=Number.isFinite,clamp=x=>Math.max(0,Math.min(1,x));
function legal(w,x,z,margin=0){
 if(![x,z,margin].every(F)||x<20+margin||z<20+margin||x>w.size-20-margin||z>w.size-20-margin||w.river.blocked(x,z)||typeof w.river.bank==='function'&&Math.abs(w.river.bank(x,z))<40+margin)return false;
 for(const [rows,defaultR] of [[w.rocks,0],[w.bush,0],[w.bases,111],[w.towers,44],[w.camps,46],[w.bosses,90]]){
  if(rows.some(o=>{const a=o.home??o,r=F(o.r)?o.r:defaultR;return F(a?.x)&&F(a?.y)&&Math.hypot(x-a.x,z-a.y)<r+margin;}))return false;
 }
 return true;
}
const isEvent=f=>f?.mode==='surface-reaction'&&f.surfaceReaction==='tanuki-solar'&&f.contactKind==='cast-origin'&&f.style===4&&f.max===SOLAR_SURFACE_LIFE&&F(f.life)&&f.life>0&&f.life<=1&&F(f.angle)&&F(f.a?.x)&&F(f.a?.y)&&!f.b&&!f.radius&&!f.projectile&&!f.slash&&!f.destruction&&!f.readability&&!f.float&&f.emberBorn===undefined;
// Existing feathered streak instances, projected onto sampled local terrain.
// The affine basis has independent vertical components (not flat placement).
// If the sampled terrain is too curved, split along the stroke once. Unsafe
// footprints remain rejected; there are at most eight existing pool instances.
const STROKES=[[-9,-4,28,17,.34,[.13,.065,.035],.86],[8,7,24,15,-.69,[.19,.09,.045],.77],[0,-12,19,13,1.15,[.26,.12,.045],.66],[3,-1,13,9,.18,[.98,.38,.075],.75]];
export const SOLAR_MAX_STROKES=8;
const GRID=[-1,-.5,0,.5,1],CROSS=[-.12,-.06,0,.06,.12];
function fitPatch(w,height,X,Z,sx,sz,rotation,alpha,rgb){
 const c=Math.cos(rotation),s=Math.sin(rotation);let rows=[],sum=0,xx=0,zz=0,xh=0,zh=0;
 for(const u of CROSS)for(const t of GRID){
  const x=X+c*sx*u+s*sz*t,z=Z-s*sx*u+c*sz*t;
  if(!legal(w,x,z,.25))return null;let h;try{h=height(x,z)}catch{return null;}if(!F(h))return null;
  rows.push([u,t,h]);sum+=h;xx+=u*u;zz+=t*t;xh+=u*h;zh+=t*h;
 }
 const center=sum/rows.length,dyX=xh/xx,dyZ=zh/zz;
 if(![center,dyX,dyZ].every(F)||Math.hypot(dyX/sx,dyZ/sz)>.95)return null;
 let min=Infinity,max=-Infinity;for(const [u,t,h] of rows){const q=center+u*dyX+t*dyZ-h;min=Math.min(min,q);max=Math.max(max,q);}
 // Keep the previous strict residual span (.45) but relative to fitted
 // surface, not world-horizontal. Offset .14 leaves the thin crossed
 // vertical stroke and numerical precision safely above sampled terrain.
 if(max-min>.45)return null;
 return [X,center-min+.14,Z,sx,.05,sz,rotation,alpha,...rgb,dyX,dyZ];
}
export function planSolarGroundTrace(v,w,height,{enabled=false,cache=null}={}){
 if(!enabled||w?.index!==0||w.size!==3000||v?.quietLight===true||v?.player?.team!==0||!Array.isArray(v?.combatFx)||typeof height!=='function'||typeof w.river?.blocked!=='function'||![w.rocks,w.bush,w.bases,w.towers,w.camps,w.bosses].every(Array.isArray))return null;
 // Newest single authoritative visual event. An unsafe latest event never
 // substitutes another previous contact, and no timer/history is maintained.
 let f=null;for(let i=v.combatFx.length-1;i>=0;i--){if(isEvent(v.combatFx[i])){f=v.combatFx[i];break;}}if(!f||!legal(w,f.a.x,f.a.y,3))return null;
 const x=f.a.x,z=f.a.y,a=f.angle,p=clamp(1-f.life),t=1-p;let y;try{y=height(x,z)}catch{return null;}if(!F(y))return null;
 const key=f.a,prior=cache?.get(key);
 let base; if(prior?.world===w&&prior.height===height&&prior.angle===a&&prior.x===x&&prior.z===z)base=prior.base;
 else {base=[];for(let j=0;j<STROKES.length;j++){
  const [ox,oz,sx,sz,yaw,rgb,intensity]=STROKES[j],rotation=a+yaw,c=Math.cos(a),s=Math.sin(a),X=x+c*ox+s*oz,Z=z-s*ox+c*oz;
  const alpha=intensity;
  const full=fitPatch(w,height,X,Z,sx,sz,rotation,alpha,rgb);
  if(full){base.push({sample:full,ember:j===3});continue;}
  // Split into two overlapping short brush sections. Each independently
  // certifies the actual footprint; never bridge a rejected terrain region.
  for(const sign of [-1,1]){
   const d=sign*sz*.43;
   const half=fitPatch(w,height,X+Math.sin(rotation)*d,Z+Math.cos(rotation)*d,sx,sz*.57,rotation,alpha*.82,rgb);
   if(half)base.push({sample:half,ember:j===3});
  }
 }if(cache)cache.set(key,{world:w,height,angle:a,x,z,base});}
 const samples=[];for(const {sample,ember} of base){const alpha=sample[7]*t*t*(ember?Math.max(0,1-p*1.6):1);if(alpha>.003){const q=sample.slice();q[7]=alpha;samples.push(q)}}
 if(!samples.length)return null;
 return {kind:'impact',variant:'solar-ground-trace',position:[x,y,z],team:2,age:p*SOLAR_SURFACE_LIFE,duration:SOLAR_SURFACE_LIFE,progress:p,rotation:a,seed:0,particleBudget:0,samples};
}
