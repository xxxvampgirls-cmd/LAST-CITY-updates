// Original narrow bridge from actual Classic rendered projectile records.
// Uses the legacy 3D visual sampling formula; never reads/updates hit scheduler.
const finite=Number.isFinite;
export function planClassicProjectiles(v,w,height,{maxEvents=8}={}){
 const effects=[],handled=new Set();
 if(w?.index!==0||!Array.isArray(v?.combatFx)||typeof height!=='function'||![0,1].includes(v.player?.team)||!Number.isInteger(maxEvents)||maxEvents<1||maxEvents>12)return {effects,handled};
 // The old red/blue instance pools each cap64; leave the whole frame legacy
 // if any might saturate. Replacement must not unlock skipped legacy shots.
 const counts=[0,0];
 for(const f of v.combatFx)if(f?.projectile&&f.b)counts[f.team===1?1:0]+=5;
 if(counts.some(n=>n>64))return {effects,handled};
 for(const f of v.combatFx){
  if(effects.length>=maxEvents)break;
  // Exact ordinary minion/tower-style projectile only. Distinct hero ember
  // launch origin, zone/ultimate, custom/wolf/neutral shots keep old route.
  if(f?.projectile!==true||f.style!==8||![3,5].includes(f.w)||![0,1].includes(f.team)||
     f.mode||f.slash||f.radius||f.destruction||f.readability||f.emberBorn!==undefined||
     ![f.a?.x,f.a?.y,f.b?.x,f.b?.y,f.life,f.max,f.windup].every(finite)||
     f.life<=0||f.life>1||f.windup<=0||f.max<=f.windup||Math.abs(f.max-f.windup-.09)>1e-6)continue;
  const dx=f.b.x-f.a.x,dz=f.b.y-f.a.y;
  if(Math.hypot(dx,dz)<1e-6)continue;
  const p=1-f.life,k=Math.min(1,p*f.max/f.windup),samples=[];
  for(let j=0;j<5;j++){
   const u=Math.max(0,k-j*.035),x=f.a.x+dx*u,z=f.a.y+dz*u;
   let h;try{h=height(x,z)}catch{break}
   if(!finite(h))break;
   samples.push([x,h+22+Math.sin(u*Math.PI)*8,z,3.1-j*.48]);
  }
  if(samples.length!==5)continue;
  // Artist shader uses +Z forward; actual native sample coordinates retained.
  effects.push({kind:'trail',team:f.team===v.player.team?0:1,age:p*f.max,duration:f.max,progress:p,position:samples[0].slice(0,3),rotation:Math.atan2(dx,dz),variant:'classic-bolt-samples',seed:0,particleBudget:0,samples});
  handled.add(f);
 }
 return {effects,handled};
}
export function renderClassicProjectiles(visuals,v,w,height,options){
 if(!visuals)return new Set();
 const {effects,handled}=planClassicProjectiles(v,w,height,options);
 try{
  // No second scheduler; snapshot uses authoritative render-record age.
  if(visuals.update({effects},null)!==true||visuals.info().instances!==effects.length*5)throw Error('projectile effect pool mismatch');
  return handled;
 }catch{
  try{if(visuals.update({effects:[]},null)!==true)visuals.dispose()}catch{try{visuals.dispose()}catch{}}
  return new Set(); // original renderer retains every event
 }
}
