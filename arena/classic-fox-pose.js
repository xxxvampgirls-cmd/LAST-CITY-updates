/* Original, layered pose curves for the Classic fox rig.
 * Rotation deltas are radians in semantic joints, bodyY is a model-height ratio.
 * Apply after sampling the base GLB clip using local anatomical axes, not fixed
 * node Euler axes. Keep each fox's sample destination separate to avoid allocation.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicFoxPose=api;
})(globalThis,function(){
 'use strict';
 const TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=x=>x*x*(3-2*x);
 const channels=Object.freeze(['headPitch','headYaw','headRoll','torsoPitch','torsoRoll','tailYaw','tailPitch','earL','earR','pawL','pawR','hindL','hindR','bodyY','jaw']);
 const poses=Object.freeze(['idle','walk','trot','run','turn','brake','wander','sniff','scan','sit','lie','sleep','stretch','scratch','groom','shake','yawn','ear-twitch','tail-wag','play-bow','alert','crouch','startled','whimper','reunion','victory']);
 const durations={idle:3,walk:.85,trot:.63,run:.52,turn:.42,brake:.37,wander:2.2,sniff:1.7,scan:1.8,sit:3.3,lie:3.5,sleep:6,stretch:1.8,scratch:1.65,groom:2.25,shake:.78,yawn:1.65,'ear-twitch':.6,'tail-wag':1.65,'play-bow':1.6,alert:1.45,crouch:1.35,startled:.64,whimper:1.02,reunion:1.55,victory:2.45};
 const traits=[
  ['дозорный',.92,.68,['scan','sit','ear-twitch','alert','tail-wag','stretch','lie']],
  ['следопыт',1.12,1.22,['sniff','wander','scan','stretch','play-bow','ear-twitch','shake']],
  ['исследователь',.82,1.3,['groom','sniff','sit','wander','tail-wag','yawn','scratch']],
  ['озорник',1.20,1.28,['play-bow','tail-wag','scratch','wander','shake','scan','stretch']],
  ['соня',.63,.66,['lie','sleep','yawn','groom','stretch','sit','ear-twitch']],
  ['страж',1.02,.72,['alert','sit','scan','sniff','ear-twitch','stretch','shake']],
  ['тихоня',.72,.75,['groom','lie','scan','sleep','yawn','sniff','ear-twitch']],
  ['непоседа',1.32,1.43,['wander','shake','play-bow','sniff','tail-wag','scratch','scan']],
  ['чистюля',.85,.9,['scratch','groom','shake','sit','yawn','stretch','lie']],
  ['дружелюбный',1.09,1.12,['tail-wag','play-bow','groom','sit','wander','sniff','sleep']]
 ];
 const otherTraits={
  cat:['любопытный',1.55,1.12,['sniff','play-bow','groom','wander','scratch','sit']],
  owl:['дозорный',.83,.79,['scan','sit','ear-twitch','scan','sleep','alert']],
  panda:['лакомка',.88,.81,['groom','sit','sniff','yawn','sleep','sit','stretch','groom']],
  polar:['робкий следопыт',.91,.86,['sniff','crouch','scan','sniff','sit','stretch','crouch','sleep']],
  smile:['весельчак',1.18,.91,['groom','play-bow','scan','groom','sit','stretch','play-bow','sleep']],
  shustrik:['разведчик',1.26,1.23,['scan','wander','sniff','scan','sit','ear-twitch','stretch']],
  tigritsa:['смелая следопытка',1.12,1.16,['stretch','sniff','play-bow','scan','stretch','sit','tail-wag']],
  buran:['снежный следопыт',1.10,1.05,['sniff','play-bow','scan','groom','sit','sniff']],
  oreshek:['шустрый лесной друг',1.31,1.08,['sniff','groom','play-bow','scan','sniff','sit']],
  volchok:['волчонок',1.00,0.92,['sniff','groom','play-bow','scan','sit','sniff']],
  hohotala:['гиена',1.00,0.92,['sniff','groom','play-bow','scan','sit','sniff']],
  persik:['шпиц',1.00,0.92,['sniff','groom','play-bow','scan','sit','sniff']],
  rychka:['рысёнок',1.00,0.92,['sniff','groom','play-bow','scan','sit','sniff']],
  saharok:['самоед',1.00,0.92,['sniff','groom','play-bow','scan','sit','sniff']],
  pushinka:['нежная путешественница',1.02,0.92,['sniff','groom','play-bow','scan','sit','sniff']],
  polosatik:['дотошный',1.18,1.09,['groom','sniff','groom','scan','sit','tail-wag','sleep']]
 };
 const duration=pose=>durations[pose]||durations.idle;
 function empty(out){for(const k of channels)out[k]=0;return out;}
 const previousBuffer={};
 function render(out,pose,age,phase,intensity,direction,offset){
  empty(out);
  const u=clamp(age/duration(pose),0,1),v=ease(clamp(u*6,0,1))*ease(clamp((1-u)*5,0,1));
  const s=Math.sin(age*4+offset),g=Math.sin(phase*TAU),q=Math.cos(phase*TAU);
  const breath=.012*Math.sin(age*3.4+offset);
  out.tailYaw=.11*s;out.headPitch=breath;out.torsoPitch=breath*.6;out.tailPitch=breath*2;
  const apply=values=>{for(const k in values)out[k]=values[k];};
  switch(pose){
   case 'walk':
    apply({torsoPitch:.035*q,torsoRoll:.037*g,headPitch:-.037*q,headYaw:.037*g,earL:.05*q,earR:-.05*q,tailYaw:.19*g,tailPitch:.12,bodyY:.017*Math.abs(g),pawL:.18*g,pawR:-.18*g,hindL:-.15*g,hindR:.15*g});break;
   case 'trot':
    apply({torsoPitch:.071*q,torsoRoll:.11*g,headPitch:.02-.075*q,headYaw:.067*g,earL:.082*g,earR:-.075*g,tailYaw:.24*g,tailPitch:.22,bodyY:.035*Math.abs(g),pawL:.28*g,pawR:-.28*g,hindL:-.24*g,hindR:.24*g});break;
   case 'run':
    apply({torsoPitch:-.10+.13*g,headPitch:.11-.08*g,earL:-.21+.065*q,earR:-.21-.049*q,tailPitch:-.15-.22*g,tailYaw:.19*q,bodyY:.055*Math.abs(g),pawL:.25*g,pawR:.23*g,hindL:-.28*g,hindR:-.28*g});break;
   case 'turn':
    apply({headYaw:direction*.36*v,headRoll:-direction*.24*v,torsoRoll:direction*.22*v,pawL:direction*.23*v,pawR:-direction*.19*v,tailYaw:-direction*.57*v,tailPitch:.21*v});break;
   case 'brake':
    apply({torsoPitch:.25*v,headPitch:.10*v,bodyY:-.095*v,pawL:-.27*v,pawR:-.32*v,hindL:.26*v,hindR:.22*v,tailPitch:.60*v});break;
   case 'wander':
    apply({headPitch:.13+.14*s,headYaw:.33*s,tailYaw:.28*s,tailPitch:.43,earL:.13*q,earR:-.12*q,pawL:.15*g,pawR:-.15*g,hindL:-.13*g,hindR:.13*g});break;
   case 'sniff':
    apply({headPitch:(.51+.071*Math.sin(age*24))*v,headYaw:.29*Math.sin(age*5)*v,torsoPitch:.22*v,bodyY:-.075*v,tailPitch:.33*v,tailYaw:.13*Math.sin(age*11),pawR:-.15*v});break;
   case 'scan':
    apply({headPitch:-.18*v,headYaw:.63*Math.sin(u*Math.PI*2)*v,headRoll:.10*s*v,earL:.29*v,earR:.16*v,tailPitch:.19*v});break;
   case 'sit':
    apply({torsoPitch:-.38*v,headPitch:.33*v,hindL:.64*v,hindR:.64*v,pawL:-.14*v,pawR:-.14*v,bodyY:-.18*v,tailPitch:-.31*v,tailYaw:.39*v,earL:.13*s});break;
   case 'lie':
    apply({torsoPitch:.19*v,headPitch:.32*v,tailPitch:-.28*v,pawL:.55*v,pawR:.48*v,hindL:.39*v,hindR:.44*v,bodyY:-.27*v,earR:.14*s});break;
   case 'sleep':
    apply({torsoPitch:.13*v+breath,torsoRoll:.21*v,headPitch:.56*v,headRoll:.34*v,tailYaw:.75*v,tailPitch:-.43*v,pawL:.61*v,pawR:.48*v,hindL:.56*v,hindR:.66*v,bodyY:-.31*v+.013*s,earL:-.20*v,earR:-.28*v});break;
   case 'stretch':
    apply({headPitch:.46*v,torsoPitch:.43*v,bodyY:-.25*v,pawL:-.55*v,pawR:-.51*v,hindL:.20*v,hindR:.19*v,tailPitch:.72*v,tailYaw:.17*s*v});break;
   case 'scratch':
    apply({torsoRoll:.31*v,headRoll:-.49*v,headPitch:.21*v,hindL:(.53+.66*Math.sin(age*30))*v,hindR:.29*v,tailPitch:.16*v,earL:-.29*v});break;
   case 'groom':
    apply({headPitch:(.62+.14*Math.sin(age*18))*v,headYaw:-.33*v,headRoll:-.23*v,pawL:(-.34-.19*Math.sin(age*16))*v,pawR:.15*v,hindL:.38*v,hindR:.39*v,torsoPitch:-.11*v,bodyY:-.12*v,tailYaw:.43*v});break;
   case 'shake': {
    const w=Math.sin(age*42)*v;apply({headRoll:.57*w,headYaw:.34*w,torsoRoll:-.25*w,tailYaw:.66*w,earL:-.32*w,earR:.32*w,bodyY:.07*Math.abs(w)});break;
   }
   case 'yawn':
    apply({headPitch:-.41*v,headRoll:.12*v,earL:-.14*v,earR:-.21*v,torsoPitch:-.13*v,tailPitch:.08*v,jaw:.67*v});break;
   case 'ear-twitch':
    apply({earL:(.32+.39*Math.sin(u*15))*v,earR:-.34*Math.sin(u*11)*v,headRoll:.18*v,headYaw:.13*v,tailYaw:.22*v});break;
   case 'tail-wag':
    apply({tailYaw:.68*Math.sin(age*13)*v,tailPitch:.53*v,torsoRoll:.10*Math.sin(age*13)*v,headPitch:-.17*v,earR:.13*v});break;
   case 'play-bow':
    apply({torsoPitch:.52*v,bodyY:-.24*v,pawL:-.54*v,pawR:-.48*v,tailYaw:.44*Math.sin(age*16)*v,tailPitch:.74*v,headPitch:-.16*v,headRoll:.17*v,earL:.21*v,earR:.26*v});break;
   case 'alert':
    apply({torsoPitch:-.11*v,headPitch:-.29*v,headYaw:.24*s*v,tailPitch:.68*v,tailYaw:.08*s,earL:.42*v,earR:.44*v,pawR:-.15*v});break;
   case 'crouch':
    apply({torsoPitch:.16*v,headPitch:.11*v,bodyY:-.19*v,tailPitch:-.49*v,earL:-.30*v,earR:-.42*v,pawL:.30*v,pawR:.28*v,hindL:.42*v,hindR:.37*v});break;
   case 'startled':
    apply({torsoPitch:-.28*v,headPitch:-.43*v,headYaw:direction*.35*v,bodyY:.15*v,pawL:.29*v,pawR:.35*v,tailPitch:.79*v,tailYaw:-direction*.34*v,earL:-.24*v,earR:-.22*v});break;
   case 'whimper':
    apply({torsoPitch:.24*v,headPitch:.46*v,headRoll:-.17*v,bodyY:-.12*v,earL:-.45*v,earR:-.44*v,tailPitch:-.59*v,tailYaw:.29*v,hindL:.30*v,hindR:.28*v,jaw:.13*Math.abs(s)*v});break;
   case 'reunion':
    apply({torsoPitch:-.14*v,headPitch:-.32*v,headYaw:.23*s*v,bodyY:.10*Math.abs(Math.sin(age*12))*v,pawL:-.24*v,pawR:.22*v,earL:.28*v,earR:.24*v,tailPitch:.65*v,tailYaw:.59*Math.sin(age*18)*v});break;
   case 'victory':
    apply({torsoPitch:-.31*v,torsoRoll:.16*s*v,headPitch:-.51*v,headRoll:.22*s*v,jaw:.32*v,bodyY:.13*Math.abs(Math.sin(age*8))*v,pawL:-.37*v,pawR:-.29*v,hindL:.2*v,hindR:.18*v,tailYaw:.63*Math.sin(age*12)*v,tailPitch:.72*v,earL:.38*v,earR:.36*v});break;
  }
  for(const k of channels)out[k]*=intensity;
  return out;
 }
 function sample(fox={},out={}){
  const age=Number(fox.poseAge)||0,phase=Number(fox.phase)||0,i=clamp(fox.poseIntensity??1,0,1.25),side=fox.poseSide===-1?-1:1,off=fox.style?.offset??0;
  render(out,fox.pose||fox.gait||'idle',age,phase,i,side,off);
  if(fox.previousPose&&age<.18){
   render(previousBuffer,fox.previousPose,(fox.previousPoseAge||0)+age,phase,fox.previousPoseIntensity??i,fox.previousPoseSide??side,off);
   const w=ease(clamp(age/.18,0,1));
   for(const k of channels)out[k]=previousBuffer[k]+(out[k]-previousBuffer[k])*w;
  }
  return out;
 }
 function transition(f,next){
  if(f.pose===next)return;
  f.previousPose=f.pose;f.previousPoseAge=f.poseAge||0;f.previousPoseIntensity=f.poseIntensity;f.previousPoseSide=f.poseSide;
  f.pose=next;f.poseAge=0;
 }
 function advance(f,h,dt,time){
  const n=Number(f.ownerId),role=Number.isFinite(n)?Math.abs(n)%10:0;
  const [name,tempo,intensity,habits]=Object.hasOwn(otherTraits,f.species)?otherTraits[f.species]:traits[role];
  f.temperament=name;f.poseIntensity??=intensity;
  if(f.pose==null){f.pose='idle';f.nextHabit=time+1.05+(role%5)*.22;f.habitIndex=0;f.poseSide=role%2?1:-1;f.poseAge=0;}
  f.poseAge+=dt;
  const a=Number(f.angle)||0,prev=f.poseAngle;f.poseAngle=a;
  const turn=Number.isFinite(prev)?Math.atan2(Math.sin(a-prev),Math.cos(a-prev)):0;
  if(Math.abs(turn)>.15)f.poseSide=turn>0?1:-1;
  const wasReturn=f.poseReturning||false;
  f.poseReturning=f.state==='return';
  if(f.state==='victory'){
   if(!f.celebrated){transition(f,'victory');f.celebrated=true;}
   else if(f.pose==='victory'&&f.poseAge>=duration('victory'))transition(f,'tail-wag');
   else if(f.pose==='tail-wag'&&f.poseAge>=duration('tail-wag'))transition(f,'sit');
   else if(f.pose==='sit'&&f.poseAge>=duration('sit'))transition(f,'idle');
   return;
  }
  if(f.state==='idle'&&f.terminal){transition(f,'lie');return;}
  if(f.poseReturning){
   if(!wasReturn){transition(f,'whimper');return;}
   if(f.pose==='whimper'&&f.poseAge<.6)return;
   transition(f,f.moving?(f.gait==='run'?'run':'walk'):'lie');return;
  }
  const wasDanger=f.poseDanger;f.poseDanger=Boolean(h?.danger);
  if(wasReturn&&!f.poseDanger&&!h?.attacking){transition(f,'reunion');return;}
  if(f.poseDanger&&!wasDanger){transition(f,'startled');return;}
  if(f.pose==='startled'&&f.poseAge<.51)return;
  if(f.poseDanger||f.state==='combat'){
   transition(f,f.moving?(f.speed>148?'trot':'walk'):f.poseDanger?'crouch':'alert');return;
  }
  if(f.pose==='reunion'&&f.poseAge<duration('reunion')&&f.ownerSpeed<30)return;
  if(f.ownerSpeed>34||f.moving&&f.speed>28&&!(f.pose==='wander'&&f.poseAge<duration('wander'))){
   if(Math.abs(turn)>.24&&f.speed<118)transition(f,'turn');
   else if(f.pose==='turn'&&f.poseAge<.32){}
   else transition(f,f.gait==='run'?(f.speed>192?'run':'trot'):'walk');
   f.nextHabit=time+(1.15+role*.08)/tempo;return;
  }
  if(f.pose==='walk'||f.pose==='trot'||f.pose==='run'||f.pose==='turn'){transition(f,'brake');return;}
  if(f.pose==='brake'&&f.poseAge<duration('brake'))return;
  if(f.pose==='idle'&&time<f.nextHabit)return;
  if(f.pose!=='idle'&&f.poseAge<duration(f.pose))return;
  if(f.pose!=='idle'){transition(f,'idle');f.nextHabit=time+(.66+((role+f.habitIndex)%4)*.31)/tempo;return;}
  const choice=habits[f.habitIndex++%habits.length];
  transition(f,choice);
 }
 return {poses,channels,duration,sample,advance};
});
