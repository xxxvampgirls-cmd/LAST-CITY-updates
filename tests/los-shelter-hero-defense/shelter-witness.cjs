// Executed only in test page, after natural result Retry or in focused native QA.
// Controlled legal initial pose, then actual fixed-tick update; no synthetic FX,
// no forced shelter state or goal. The witness is not a natural match.
function shelterWitness(){
 const asserted=(v,m)=>{if(!v)throw Error(m)};
 asserted(idx===0&&inMatch&&!over&&player.companionSpecies==='fox'&&!pet.summoned,'Sakura player fox follower required');
 paused=false;freezeUntil=0;accumulator=0;
 const dt=tickDuration;
 for(let n=0;kickoffActive()&&n<Math.ceil(20/dt);n++)update(dt);
 asserted(!kickoffActive(),'actual kickoff did not finish');
 const p=classicFoxParty.foxes[player.team*5+player.i];
 asserted(p&&p.ownerId===player.team*5+player.i,'actual player follower absent');
 const sites=bush.map((z,i)=>({z,i})).filter(({z})=>free(z.x,z.y,heroRadius(player))&&D(z,bases[side])>125).sort((a,b)=>D(a.z,bases[side])-D(b.z,bases[side])||a.i-b.i);
 let site=null,foxStart=null,optionCount=0;
 chooseSite:for(const q of sites){
  for(const radius of [q.z.r+10,q.z.r+22,Math.max(23,q.z.r-12)])for(let k=0;k<16;k++){
   const angle=k*Math.PI/8,a={x:q.z.x+radius*Math.cos(angle),y:q.z.y+radius*Math.sin(angle)};
   if(!free(a.x,a.y,10)||D(a,q.z)<=17||D(a,q.z)>=100||!direct(a,q.z,10))continue;
   // Select a legal test pose with multiple real shelter options; do not select a goal.
   let count=0;for(const r of [23,19,28])for(let j=0;j<8;j++){const yaw=Math.PI+j*Math.PI/4,v={x:q.z.x+r*Math.cos(yaw),y:q.z.y+r*Math.sin(yaw)};if(D(v,q.z)<=q.z.r-9&&free(v.x,v.y,10)&&D(v,a)>9)count++}
   if(count>=8){site=q;foxStart=a;optionCount=count;break chooseSite}
  }
 }
 asserted(site&&foxStart,'no legal actual bush/follower pose');
 // Explicit controlled placement only; shelter controller itself selects and animates.
 Object.assign(player,{x:site.z.x,y:site.z.y,angle:0,revealUntil:0});rememberPose(player);
 Object.assign(p,{x:foxStart.x,y:foxStart.y,visible:true,ownerAlive:true,shelter:null});rememberPose(cam);returnCamera();
 asserted(hidden(player)&&free(player.x,player.y,heroRadius(player))&&free(p.x,p.y,10),'controlled shelter pose illegal');
 const beforeShelter=stepFoxShelter,beforeDirect=direct;let active=false,directCalls=0,selected=null;const trace=[];
 direct=function(...args){if(active)directCalls++;return beforeDirect(...args)};
 stepFoxShelter=function(h,fox,dt,enabled=true){
  if(h!==player||fox!==p)return beforeShelter(h,fox,dt,enabled);
  const prior=fox.shelter?.goal,priorChecks=directCalls;active=true;
  try{const result=beforeShelter(h,fox,dt,enabled);
   if(!prior&&fox.shelter?.goal&&!selected)selected={time,goal:{...fox.shelter.goal},phase:fox.shelter.phase,selectionDirectCalls:directCalls-priorChecks};
   return result;
  }finally{active=false}
 };
 const start={time,hero:{x:player.x,y:player.y,hp:player.hp},fox:{x:p.x,y:p.y},zone:{i:site.i,x:site.z.x,y:site.z.y,r:site.z.r},optionCount,legal:true};
 try{
  for(let n=0;n<Math.ceil(4/dt);n++){
   update(dt);trace.push({time,phase:p.shelter?.phase??null,goal:p.shelter?.goal?{x:p.shelter.goal.x,y:p.shelter.goal.y}:null,x:p.x,y:p.y,angle:p.angle,state:p.state,lift:p.shelterLift,alpha:p.shelterAlpha,jump:p.shelterJump,player:{x:player.x,y:player.y,hp:player.hp},nav:[navSearches,navExpanded]});
   if(selected&&p.shelter?.phase==='hidden')break;
  }
 }finally{stepFoxShelter=beforeShelter;direct=beforeDirect;paused=true;freezeUntil=Number.MAX_SAFE_INTEGER;accumulator=0}
 const end={time,phase:p.shelter?.phase??null,goal:p.shelter?.goal?{...p.shelter.goal}:null,fox:{x:p.x,y:p.y,visible:p.visible,state:p.state,alpha:p.shelterAlpha},hero:{x:player.x,y:player.y,hp:player.hp},legal:free(p.x,p.y,10)&&hidden(player)};
 const result={start,selected:selected&&{time:selected.time,goal:selected.goal,phase:selected.phase},end,trace,selectionDirectCalls:selected?.selectionDirectCalls??null,totalShelterDirectCalls:directCalls,observed:!!selected&&end.phase==='hidden'&&end.legal&&Number.isFinite(end.fox.x+end.fox.y)};
 return result;
}
module.exports={shelterWitness};
