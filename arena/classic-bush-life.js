/* Local presentation only: no game RNG, damage, pathfinding, or visibility mutations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicBushLife=api})(globalThis,()=>{
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 const duration=2.9;
 function create(){return {restAt:null,nextAt:0,lastTime:null,scene:null}}
 function cancel(s,t){s.restAt=null;s.scene=null;s.nextAt=Math.max(s.nextAt,t+2);return null}
 function choose(o){
  const {owner,fox,zone}=o,from={x:fox.x,y:fox.y};
  if(dist(from,zone)>zone.r-8||dist(from,owner)>52)return null;
  const angle=Math.atan2(owner.y-fox.y,owner.x-fox.x);
  for(const side of [1,-1])for(const reach of [17,12,8]){
   const to={x:from.x+Math.cos(angle+side*1.45)*reach,y:from.y+Math.sin(angle+side*1.45)*reach};
   if(dist(to,zone)>zone.r-9||dist(to,owner)<17||dist(to,owner)>42||!o.free(to.x,to.y)||!o.clear(from,to))continue;
   return {from,to,zone,owner:{x:owner.x,y:owner.y},night:!!o.night};
  }
  return null
 }
 function step(s,o){
  const {time:t,active,owner,fox,zone}=o;
  if(!Number.isFinite(t))return null;
  if(s.lastTime!==null&&t<s.lastTime){Object.assign(s,create())}
  s.lastTime=t;
  if(!active||!owner||!fox||!zone)return cancel(s,t);
  if(s.scene&&(s.scene.zone!==zone||dist(owner,s.scene.owner)>4||dist(fox,s.scene.from)>4))return cancel(s,t);
  if(!s.scene){
   if(s.restAt===null)s.restAt=t;
   if(t<s.nextAt||t-s.restAt<5.25+(owner.id%3)*.25)return null;
   const scene=choose(o);
   if(!scene){s.nextAt=t+5;return null}
   s.scene={...scene,start:t};s.nextAt=t+22+(owner.id%3)*3;
  }
  const {from,to,night,start}=s.scene,age=t-start;
  if(age>=duration){s.scene=null;s.restAt=t;return null}
  const leap=ease((age-.73)/.62),returning=ease((age-1.88)/.70),pos=lerp(lerp(from,to,leap),from,returning);
  const jump=age>=.73&&age<1.35,returnWalk=age>=1.88&&age<2.58;
  const bob=jump?Math.sin(Math.PI*clamp((age-.73)/.62))*6.5:0;
  const aim=age<1.88?to:from;
  const angle=Math.atan2(aim.y-pos.y,aim.x-pos.x);
  const insect=lerp(from,to,ease(age/.9));
  const flyBack=ease((age-1.28)/1.25);
  const flight=lerp(insect,from,flyBack*.5);
  const jitter=Math.sin(age*9)*1.8*Math.sin(Math.PI*clamp(age/duration));
  const x=flight.x+jitter,y=flight.y+Math.cos(age*8)*1.4;
  return {age,insect:{kind:night?'firefly':'butterfly',x,y,lift:7+13*ease(age/.45)+Math.sin(age*3.8)*2.8+5*flyBack,alpha:Math.min(1,age/.18,(duration-age)/.35)},fox:{...pos,angle:Number.isFinite(angle)?angle:fox.angle||0,state:jump?'jump':returnWalk?'return':age>2.58?'sit':'look',testClip:jump?'jump':returnWalk?null:age>2.58?'sit':'idle_alt',shelterLift:bob,shelterAlpha:age>2.58?.45:.70,attack:false,summon:false,speed:returnWalk?26:0,walk:returnWalk,pose:null},gesture:age>=1.62&&age<2.55?'recall':null,gesturePhase:clamp((age-1.62)/.93)};
 }
 // Paired owner/pet moments differ from the existing independent idle and
 // pet-to-pet social system: one companion acts, its owner responds.
 const exchanges=Object.freeze({
  fox:['idle_alt','sit'],cat:['eat','sit'],panda:['eat','wave'],polar:['sniff','shy'],
  smile:['blossom','offer'],shustrik:['lookout','greet'],tigritsa:['stretch','greet'],polosatik:['wash','greet'],buran:['sniff','greet'],oreshek:['eat','greet'],pushinka:['sniff','greet'],volchok:['sniff','jump'],hohotala:['sniff','greet'],persik:['sniff','jump'],rychka:['sniff','greet'],saharok:['sniff','jump']
 });
 function createOwnerMoment(){return {restAt:null,nextAt:0,lastTime:null,scene:null}}
 function ownerStep(s,o){
  const {time:t,active,owner,pet}=o;
  if(!Number.isFinite(t))return null;
  if(s.lastTime!==null&&t<s.lastTime)Object.assign(s,createOwnerMoment());s.lastTime=t;
  const clips=pet&&exchanges[pet.species];
  if(!active||!owner||!pet||!clips||dist(owner,pet)<12||dist(owner,pet)>64||pet.speed>3||pet.moving||pet.attack||pet.summon||pet.terminal||pet.coinGoal||pet.social){
   return cancel(s,t);
  }
  if(s.scene&&(s.scene.species!==pet.species||s.scene.id!==pet.id||dist(owner,s.scene.owner)>3||dist(pet,s.scene.pet)>5))return cancel(s,t);
  if(!s.scene){
   if(s.restAt===null)s.restAt=t;
   if(t<s.nextAt||t-s.restAt<8+(owner.id%4)*.3)return null;
   s.scene={start:t,species:pet.species,id:pet.id,owner:{x:owner.x,y:owner.y},pet:{x:pet.x,y:pet.y}};s.nextAt=t+27+(owner.id%5)*3;
  }
  const age=t-s.scene.start;
  if(age>=3.2){s.scene=null;s.restAt=t;return null}
  const reply=age>=1.32;
  return {species:pet.species,age,
   pet:{testClip:reply?clips[1]:clips[0],pose:null,poseAge:0,angle:Math.atan2(owner.y-pet.y,owner.x-pet.x),attack:false,summon:false,speed:0,walk:false},
   owner:age>=.95?{phase:clamp((age-.95)/2.25),angle:Math.atan2(pet.y-owner.y,pet.x-owner.x)}:null};
 }
 // Menu tap reuses the same affectionate clips, with no match state or RNG.
 function lobbyGreeting(species,age){
  const clips=exchanges[species];if(!clips||!Number.isFinite(age)||age<0||age>=3.2)return null;
  return {clip:clips[age<1.32?0:1],heroPhase:clamp((age-.25)/2.95)};
 }
 return {create,step,createOwnerMoment,ownerStep,lobbyGreeting};
});
