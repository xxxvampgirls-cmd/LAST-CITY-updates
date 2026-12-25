// Decisions run at 5 Hz. Navigation and the contact point of a bite use simulation time.
function freePetAI(h,p,dt){
 p.isPet=true;
 if(typeof stepFoxShelter==='function'&&stepFoxShelter(h,p,dt))return;
 const home=!alive(h),origin=home?spawnPoint(h):h,low=h.hp<h.max*.32;
 const dist=D(p,origin),leash=low?82:155;
 const pilot=Number.isInteger(h.petBattleLevel),protect=pilot&&h.hp<=h.max*.35;
 const command=p.commandUntil>time;
 const targetLimit=protect?65:command?220:low?65:100;
 const returnLimit=protect?72:command?245:leash;
 // Staged prototype: absent progression leaves existing pets on the live rules.
 const battleTarget=z=>{
   const level=h.petBattleLevel;
   if(!pilot)return !nightWolf(z);
   if(protect&&((z.kind!=='hero'&&!nightWolf(z))||D(h,z)>65))return false;
   if(nightWolf(z))return z.exposed&&level>=3&&(nightWolfThreat(z,h)||command);
   if(z.kind==='hero')return level>=4&&z.team===1-h.team&&!(p.slowReadyAt>time)&&p.commandUntil>time;
   if(z.kind==='minion')return level>=2&&z.team===1-h.team;
   if(z.kind==='camp'||z.kind==='guardian'||z.kind==='lord')return level>=3&&z.team===2;
   return false;
 };
 const set=(state,goal=null)=>{
   if(p.state!==state){p.state=state;p.since=time;p.navPath=null}
   if(state!=='loot')p.coinGoal=null;
   p.goal=goal;
 };
 const beside=()=>{
  for(const a of [.72,-.72,1.45,-1.45,0]){
   const q={x:origin.x-38*Math.cos(h.angle+a),y:origin.y-38*Math.sin(h.angle+a)};
   if(free(q.x,q.y,12)&&direct(origin,q))return q;
  }
  return nearestFree(origin)
 };
 const crossing=typeof bridgePetDetour==='function'?bridgePetDetour(p,origin):null;
 if(!crossing&&(!Number.isFinite(dist)||(!home&&dist>520)||p.stuck>3)){
   const q=home?nearestFree(origin):beside();
   for(const a of [p,q])if(Number.isFinite(a.x+a.y))fx.push({a:{x:a.x,y:a.y},radius:39,col:'#8debf5',life:.52,max:.52});
   p.x=q.x;p.y=q.y;p.stuck=0;p.check=null;p.summonTime=time;p.navPath=null;p.bite=null;p.teleports=(p.teleports||0)+1;
   set('return');p.think=0;
 }
 if(crossing){
   p.bite=null;p.enemy=null;p.pounceTarget=null;p.stuck=Math.min(p.stuck||0,1);set('return',crossing);
 }else if(home){
   p.nightPanic=null;
   if(p.state!=='home'){p.interceptUntil=p.lootRushUntil=p.reconUntil=0;p.reconTargets?.clear();p.bite=null;p.enemy=null;p.commandUntil=0;set('home',origin)}
 }else if(p.nightPanic&&time<p.nightPanic.until&&D(h,p.nightPanic.goal)<=110&&nightPetGoalLegal(p.nightPanic.goal,h,p)){
   p.bite=null;p.enemy=null;p.pounceTarget=null;p.attackUntil=0;p.nextDecision=0;set('panic',p.nightPanic.goal);
 }else if(p.state==='panic'){
   p.nightPanic=null;p.think=time+.2;p.nextDecision=0;set('return',beside());
 }else if(pilot&&p.bite&&(dist>returnLimit||D(h,p.bite)>=targetLimit)){
   // The owner can leave range during the wind-up. Do not resolve a remote bite.
   p.bite=null;p.enemy=null;p.nextDecision=0;p.think=time+.2;
   set('return',beside());
 }else if(p.bite){
   const z=p.bite;
   if(time>=p.contact){
     if(alive(z)&&battleTarget(z)&&D(z,p)<49&&lineClear(p,z)){if(z.kind==='hero'&&Number.isInteger(h.petBattleLevel)){
       if(visibleTarget(z)&&D(h,z)<220&&ClassicPetBattleProgress.slow(h,p,z,time)){ray(p,z,'#8debf5',3);playTone(390,.09,p)}
     }else{if(Number.isInteger(h.petBattleLevel))hit(h,z,22+h.lv*3,p);else hit(h,z,22+h.lv*3);ray(p,z,'#ffca77',3);playTone(390,.09,p)}}
     p.bite=null;p.think=time+.36;
     set('rebound',nearestFree({x:p.x-27*Math.cos(p.angle),y:p.y-27*Math.sin(p.angle)}));
   }
 }else if(!(p.think>time)){
   p.think=time+.2;
   const valid=z=>alive(z)&&battleTarget(z)&&z.kind!=='tower'&&z.kind!=='base'&&D(h,z)<targetLimit&&visibleTarget(z);
   const pool=command&&!protect?enemies(h.team).concat(camps,bosses,nightTargets()):enemies(h.team).concat(nightTargets().filter(w=>nightWolfThreat(w,h)));
   const wolf=pilot&&h.petBattleLevel>=3&&!nightProtected(h)&&!hidden(h)?near(h,nightTargets(),Math.min(100,targetLimit),w=>nightWolfThreat(w,h)&&valid(w)&&lineClear(h,w)):null;
   const z=wolf||(command&&p.enemy&&valid(p.enemy)?p.enemy:
    near(h,pool,protect?65:command?220:100,valid)||
    (pilot&&!protect&&h.petBattleLevel>=3?near(h,camps,100,c=>c.kind==='camp'&&c.agg>time&&c.attacker===h&&valid(c)):null));
   // Loot never overrides a live target, retreat, or actual bite animation.
   const coin=!z&&!low&&!protect&&!(h.walk>time)&&p.stuck<.65&&loot.length?
     ClassicPetLoot.summonedTarget(h,p,loot,time,(a,b)=>direct(a,b)):null;
   if((dist>returnLimit&&!coin)||p.stuck>1.3){set('return',beside());p.nextDecision=0}
   else if(z){
     p.enemy=z;p.nextDecision=0;p.angle=Math.atan2(z.y-p.y,z.x-p.x);
     if(D(p,z)>36||!lineClear(p,z))set('hunt',nearestFree({x:z.x-24*Math.cos(p.angle),y:z.y-24*Math.sin(p.angle)}));
     else if(!(p.biteAt>time)){
       set('bite');p.bite=z;p.contact=time+.34;p.biteAt=time+1.35;p.attackUntil=time+.63;
     }else set('guard')
   }else if(coin){p.coinGoal=coin;set('loot',coin);p.nextDecision=0}
   else if(p.state==='loot'){set('return',beside());p.nextDecision=0}
   else if(protect||low||h.walk>time&&dist>78){set('guard',dist>49?beside():null);p.nextDecision=0}
   else if(p.state==='follow'&&alive(p.follow)&&D(h,p.follow)<125&&time<p.nextDecision){
     const u=p.follow;set('follow',nearestFree({x:u.x-28*Math.cos(u.angle||0),y:u.y-28*Math.sin(u.angle||0)}))
   }else if(!(p.nextDecision>time)||['hunt','rebound','follow','home'].includes(p.state)){
     p.nextDecision=time+2.5+Math.random()*2;
     const u=near(p,minions,88,m=>m.team===h.team),r=Math.random();
     if(u&&r<.22){p.follow=u;set('follow')}
     else if(r<.58){
       const a=h.angle+(Math.random()-.5)*3.8;
       set('explore',nearestFree({x:h.x+88*Math.cos(a),y:h.y+88*Math.sin(a)}))
     }else set(r<.70?'look':r<.8?'sit':r<.91?'sniff':'sleep')
   }
 }
 const x=p.x,y=p.y;
 if(p.goal&&D(p,p.goal)>6){
  const pace=p.state==='panic'?215:home||dist>leash?245:p.state==='explore'?72:p.state==='rebound'?95:167;
  navigate(p,p.goal,dt*pace*(pilot&&dist<=leash?ClassicPetBattleProgress.lootPace(h,p,time):1));
 }
 else {p.goal=null;if(p.state==='explore')set('sniff')}
 // Keep a small separation from allies, without crossing a bank or solid object.
 for(let j=-1;j<minions.length;j++){
  const other=j<0?h:minions[j];
  if(!alive(other)||Math.abs(other.x-p.x)>22||Math.abs(other.y-p.y)>22)continue;
  const distance=D(p,other),radius=other===h?21:14;
  if(distance>=radius)continue;
  const a=distance>.01?Math.atan2(p.y-other.y,p.x-other.x):h.angle+Math.PI;
  const push=Math.min(radius-distance,dt*66);
  const q={x:p.x+Math.cos(a)*push,y:p.y+Math.sin(a)*push};
  if(free(q.x,q.y,10)&&direct(p,q)){p.x=q.x;p.y=q.y}
 }
 p.speed=Math.hypot(p.x-x,p.y-y)/Math.max(dt,.001);
 p.walk=p.speed>3?time+.1:0;
 if(!p.goal){p.check=null;p.stuck=0}
 else if(!p.check||D(p,p.check)>9){p.check={x:p.x,y:p.y,t:time};p.stuck=0}
 else {p.stuck=time-p.check.t;if(p.stuck>.65&&!(p.retry>time)){p.navPath=null;p.retry=time+.6}}
}

