// Original local solar contact mark in the existing 16-effect Premium FX pool.
// This adapter never creates events or observes occupancy. The event emitter
// must certify a resolved visible/public actual contact (= exact enum below).
export const SOLAR_SURFACE_LIFE=1.25;
const F=Number.isFinite,clamp=x=>Math.max(0,Math.min(1,x));
function legal(w,x,z,margin=0){
 if(![x,z,margin].every(F)||x<20+margin||z<20+margin||x>w.size-20-margin||z>w.size-20-margin||w.river.blocked(x,z))return false;
 for(const [rows,defaultR] of [[w.rocks,0],[w.bush,0],[w.bases,111],[w.towers,44],[w.camps,46],[w.bosses,90]]){
  if(rows.some(o=>{const a=o.home??o,r=F(o.r)?o.r:defaultR;return F(a?.x)&&F(a?.y)&&Math.hypot(x-a.x,z-a.y)<r+margin;}))return false;
 }
 return true;
}
const isEvent=f=>f?.mode==='surface-reaction'&&f.surfaceReaction==='tanuki-solar'&&f.style===4&&f.max===SOLAR_SURFACE_LIFE&&F(f.life)&&f.life>0&&f.life<=1&&F(f.angle)&&F(f.a?.x)&&F(f.a?.y)&&!f.b&&!f.radius&&!f.projectile&&!f.slash&&!f.destruction&&!f.readability&&!f.float&&f.emberBorn===undefined;
// Existing stock streak form has horizontal plane width .12*sx, z extent sz.
// Fully sample the footprint (including corners) and accept only mild slopes;
// no flying plane, water decal, concealment reveal or strategic footprint.
const STROKES=[[-9,-4,20,14,.34,[.17,.095,.052],.66],[8,7,17,12,-.69,[.23,.12,.057],.60],[0,-12,13,9,1.15,[.30,.14,.052],.52],[3,-1,10,7,.18,[.93,.38,.075],.54]];
export function planSolarGroundTrace(v,w,height,{enabled=false}={}){
 if(!enabled||w?.index!==0||w.size!==3000||v?.quietLight===true||v?.player?.team!==0||!Array.isArray(v?.combatFx)||typeof height!=='function'||typeof w.river?.blocked!=='function'||![w.rocks,w.bush,w.bases,w.towers,w.camps,w.bosses].every(Array.isArray))return null;
 // Newest single authoritative visual event. An unsafe latest event never
 // substitutes another previous contact, and no timer/history is maintained.
 let f=null;for(let i=v.combatFx.length-1;i>=0;i--){if(isEvent(v.combatFx[i])){f=v.combatFx[i];break;}}if(!f||!legal(w,f.a.x,f.a.y,3))return null;
 const x=f.a.x,z=f.a.y,a=f.angle,p=clamp(1-f.life),t=1-p;let y;try{y=height(x,z)}catch{return null;}if(!F(y))return null;
 const samples=[];for(let j=0;j<STROKES.length;j++){
  const [ox,oz,sx,sz,yaw,rgb,intensity]=STROKES[j],rotation=a+yaw,c=Math.cos(a),s=Math.sin(a),X=x+c*ox+s*oz,Z=z-s*ox+c*oz,d=Math.cos(rotation),e=Math.sin(rotation),width=.12*sx;
  const alpha=intensity*t*t*(j===3?Math.max(0,1-p*1.6):1);if(alpha<=.003)continue;
  let top=-Infinity,bottom=Infinity,ok=true;
  for(const along of [-sz,0,sz])for(const across of [-width,0,width]){
    const xx=X+d*across+e*along,zz=Z-e*across+d*along;
    if(!legal(w,xx,zz,.25)){ok=false;break;}let h;try{h=height(xx,zz)}catch{ok=false;break;}if(!F(h)){ok=false;break;}top=Math.max(top,h);bottom=Math.min(bottom,h);
  }
  if(!ok||top-bottom>.45||Math.abs(top-y)>1.25)continue;
  samples.push([X,top+.12,Z,sx,.05,sz,rotation,alpha,...rgb]);
 }
 if(!samples.length)return null;
 return {kind:'impact',variant:'solar-ground-trace',position:[x,y,z],team:2,age:p*SOLAR_SURFACE_LIFE,duration:SOLAR_SURFACE_LIFE,progress:p,rotation:a,seed:0,particleBudget:0,samples};
}
