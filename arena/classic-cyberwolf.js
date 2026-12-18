/* Classic Cyberwolf. The game owns damage, rewards and the respawn timer.
 * The wolf owns its gait, planning, facing, wind-up and committed attack lane. */
(function (g) {
 'use strict';
 const PROFILE=Object.freeze({radius:19,mass:2.2,leash:105,stalkSpeed:57,lungeSpeed:132,turn:5.8,windup:.57,leap:.32,bite:51,rest:.55,damage:14});
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const normal=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
 const face=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const point=(a,r,angle)=>({x:a.x+Math.cos(angle)*r,y:a.y+Math.sin(angle)*r});
 const live=x=>x&&x.hp>0;
 function laneHit(lane,h){
  if(!lane||!live(h))return false;
  const dx=h.x-lane.x,dy=h.y-lane.y,c=Math.cos(lane.angle),s=Math.sin(lane.angle);
  const forward=dx*c+dy*s,side=Math.abs(-dx*s+dy*c);
  return forward>=4&&forward<=lane.reach&&side<=lane.halfWidth;
 }
 const idle=Object.freeze(['Idle','Sniff','Listen','Scan','Stretch','Yawn','IdleAlert','IdleRelax']);
 function state(z,q,now){
  const w=z.wolf;
  if(w.mode===q)return;
  w.mode=q;w.since=now;w.serial++;z.monsterAction=q;
 }
 function reset(z,t,spawn=false){
  z.home??={x:z.x,y:z.y};
  const seed=Math.abs(Math.round(z.home.x*19+z.home.y*47))%101;
  z.wolf={mode:spawn?'Respawn':'Idle',serial:(z.wolf?.serial||0)+1,since:t,speed:0,sinceSense:-Infinity,
   phase:0,strideMark:0,seed,napAt:t+2+seed%5*.23,habit:0,orbit:seed%2?-1:1,foe:null,heading:z.angle||0,
   aim:null,goal:null,stuck:0,route:null,routeAt:0,hit:false,sawEnemy:false,notice:0};
  z.monsterAction=z.wolf.mode;z.attackTelegraph=null;
 }
 function approach(z,goal,speed,dt,api,strafe=false,committed=false){
  const w=z.wolf,p=PROFILE,dist=distance(z,goal);
  if(dist<.3)speed=0;
  const angle=dist>.2?face(z,goal):(z.angle||0);
  const wanted=strafe?w.heading:angle;
  const delta=normal(wanted-(z.angle||0)),step=p.turn*dt*(committed?1.12:1);
  z.angle=(z.angle||0)+clamp(delta,-step,step);
  const force=speed>w.speed?235:300;
  w.speed=Math.max(0,w.speed+clamp(speed-w.speed,-force*dt,force*dt));
  if(w.speed<.05||dist<.3)return 0;
  const travel=Math.min(dist,w.speed*dt),count=Math.ceil(travel/2.7),stride=travel/count;
  let moved=0;
  for(let i=0;i<count;i++){
   let passed=false;
   for(const off of committed?[0]:[0,.49*w.orbit,-.49*w.orbit,.94*w.orbit,-.94*w.orbit,1.45*w.orbit,-1.45*w.orbit]){
    const x=z.x+Math.cos(angle+off)*stride,y=z.y+Math.sin(angle+off)*stride;
    if(Math.hypot(x-z.home.x,y-z.home.y)>p.leash||!api.walkable(x,y,p.radius)||!api.body(x,y,p.radius,z))continue;
    z.x=x;z.y=y;moved+=stride;passed=true;break;
   }
   if(!passed)break;
  }
  w.stuck=moved<.025&&speed>0?w.stuck+dt:0;
  if(w.stuck>.15)w.speed*=Math.exp(-dt*12);
  z.travel=(z.travel||0)+moved;
  if(moved>0&&w.mode!=='Lunge'){
    w.phase=(w.phase+moved/(w.mode==='Run'?69:47))%1;
    if(z.travel-w.strideMark>=23){w.strideMark=z.travel;api.event?.('step',z);}
  }
  return moved;
 }
 function settle(z,dt){z.wolf.speed*=Math.exp(-dt*14)}
 function turn(z,angle,dt){const d=normal(angle-(z.angle||0));z.angle=(z.angle||0)+clamp(d,-PROFILE.turn*dt,PROFILE.turn*dt);}
 function step(z,t,dt,heroes,api){
  dt=clamp(dt,0,.09);
  if(!z.wolf)reset(z,t);
  const w=z.wolf,p=PROFILE;
  if(!live(z)){
   if(w.mode!=='Death'){state(z,'Death',t);z.attackTelegraph=null;w.speed=0;w.foe=null;z.attacker=null;api.event?.('death',z);}
   return;
  }
  if(w.mode==='Death'){reset(z,t,true);api.event?.('respawn',z);return;}
  if(w.mode==='Respawn'){
   if(t-w.since<.9)return;state(z,'Idle',t);
  }
  const age=t-w.since;
  if(w.mode==='Warning'){
   settle(z,dt);turn(z,w.heading,dt);
   if(age>=p.windup){state(z,'Lunge',t);w.speed=Math.max(w.speed,82);w.hit=false;z.attackTelegraph=null;api.event?.('attack',z);}
   return;
  }
  if(w.mode==='Lunge'){
   const d=approach(z,w.aim,p.lungeSpeed,dt,api,true,true);
   const q=w.foe,gap=live(q)?distance(z,q):Infinity;
   const cone=gap<1||Math.abs(normal(face(z,q||z)-w.heading))<.59;
   if(!w.hit&&age>=.11&&gap<=p.bite&&cone&&laneHit(w.lane,q)&&api.clear(z,q)){
    w.hit=true;api.hit?.(q,z,w.lane);state(z,'Bite',t);return;
   }
   if(age>=p.leap||(!d&&age>.15))state(z,'Recover',t);
   return;
  }
  if(w.mode==='Bite'||w.mode==='Recover'){
    settle(z,dt);if(age<(w.mode==='Bite'?.64:p.rest))return;
    state(z,'IdleAlert',t);w.notice=t+.2;
  }
  if(w.mode==='Stagger'&&age<.35){settle(z,dt);return;}
  if(z.flash>t&&(z.lastWolfFlinch||0)<=t&&!['Warning','Lunge','Bite','Respawn'].includes(w.mode)){
   z.lastWolfFlinch=t+1.1;state(z,(z.wolf?.foe?'Hit':'Stagger'),t);return;
  }
  if(w.mode==='Hit'&&age<.22){settle(z,dt);return;}
  const eligible=h=>live(h)&&distance(z.home,h)<p.leash+1&&api.clear(z,h);
  if(!live(w.foe)||distance(z.home,w.foe)>p.leash+2)w.foe=null;
  if(t>=w.sinceSense+.15){
   w.sinceSense=t;let nearest=p.leash+10;
   if(eligible(z.attacker))w.foe=z.attacker;
   if(w.foe&&!eligible(w.foe))w.foe=null;
   if(!w.foe)for(const h of heroes){const d=distance(h,z);if(d<nearest&&eligible(h)){w.foe=h;nearest=d;}}
  }
  const q=w.foe;z.attacker=q;z.agg=q?t+1:0;
  if(q){
   if(!w.sawEnemy)w.notice=t+.37;
   w.sawEnemy=true;w.goal=null;w.route=null;
   const r=distance(z,q);w.heading=face(z,q);
   if(r<=81&&t>=w.notice&&t>=(z.cd||0)&&api.clear(z,q)){
    z.cd=t+1.51;w.aim=point(z,Math.min(49,Math.max(18,r-30)),w.heading);state(z,'Warning',t);
    z.attackTelegraph=w.lane={x:z.x,y:z.y,angle:w.heading,started:t,until:t+p.windup,reach:Math.min(r+13,86),halfWidth:19};
    api.event?.('warning',z);return;
   }
   const close=r<88,strafe=close&&r>41;
   const goal=strafe?point(q,Math.min(73,Math.max(49,r)),face(q,z)+.38*w.orbit):q;
   state(z,strafe?'Circle':r>92?'Run':'Stalk',t);
   approach(z,goal,r<39?0:strafe?42:r>92?79:p.stalkSpeed,dt,api,strafe);
   if(w.stuck>.2){w.orbit*=-1;w.stuck=0;}
   return;
  }
  const back=distance(z,z.home);
  if(w.sawEnemy){
   if(back>4){state(z,'Return',t);
    if(w.stuck>.13&&t>w.routeAt&&api.route){w.routeAt=t+.6;w.route=api.route(z,z.home,p.radius);}
    if(w.route?.length&&distance(z,w.route[0])<6)w.route.shift();
    approach(z,w.route?.[0]||z.home,48,dt,api);
    return;
   }
   w.sawEnemy=false;w.napAt=t+.6;w.goal=null;
  }
  if(back<6)z.hp=Math.min(z.max,z.hp+dt*z.max*.08);
  if(w.goal){
   state(z,'Walk',t);
   if(distance(z,w.goal)<=3||age>2.7||w.stuck>.3){w.goal=null;w.napAt=t+2.8;state(z,'Sniff',t);}
   else approach(z,w.goal,24,dt,api);
   return;
  }
  settle(z,dt);
  if(t>=w.napAt){
   const n=w.habit++;
   if(n%4===2){const q=point(z.home,17+w.seed%16,w.seed*.19+n*2.39);
    if(api.walkable(q.x,q.y,p.radius)&&api.clear(z,q)){w.goal=q;state(z,'Walk',t);return;}
   }
   state(z,idle[(n+w.seed)%idle.length],t);w.napAt=t+2.45+(n%4)*.62;
  } else if(!idle.includes(w.mode))state(z,'Idle',t);
 }
 const api={step,reset,laneHit,PROFILE};
 if(typeof module==='object'&&module.exports)module.exports=api;else g.ClassicCyberwolf=Object.freeze(api);
})(globalThis);
