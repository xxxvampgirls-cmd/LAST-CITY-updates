/* LAST CITY Classic: neutral XP-camp Hunter Drone. Visual flight never bypasses collision.
 * Same terrain, body, route, hit and event dependency contract as ClassicPlasmaBeast. */
(function(root){
 'use strict';
 const PROFILE=Object.freeze({radius:13,leash:105,speed:85,patrolSpeed:18,returnSpeed:65,wind:.70,play:.60,marker:.55,death:1.63,respawn:.97,damage:14});
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),live=h=>Boolean(h&&h.hp>0);
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const polar=(p,a,r)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)});
 const PATROL_ANGLES=[0,2.0944,4.1888,.795,2.889,4.9835];
 const TURNS=[0,.38,-.38,.78,-.78,1.23,-1.23];
 function state(z,w,mode,t){if(w.mode===mode)return;w.mode=mode;w.at=t;w.serial++;z.monsterAction=mode;}
 function reset(z,t,wake=false){
  z.home??={x:z.x,y:z.y};
  const mode=wake?'Respawn':'Idle';
  z.drone={mode,at:t,serial:(z.drone?.serial||0)+1,speed:0,scanAt:t,shotAt:t+(wake?1.47:.26),
   inspectAt:t+.88,patrolIndex:0,heading:z.angle||0,focus:null,goal:null,returning:false,route:null,
   routeAt:t,blocked:0,side:z.owner===1?-1:1,lastHitAt:-Infinity,shot:null};
  z.monsterAction=mode;z.attackTelegraph=null;z.attacker=null;z.agg=0;
 }
 function inside(l,h){
  if(!l||!live(h))return false;
  const x=h.x-l.x,y=h.y-l.y,c=l.c??Math.cos(l.angle),s=l.s??Math.sin(l.angle),forward=x*c+y*s;
  return forward>=4&&forward<=l.reach&&Math.abs(y*c-x*s)<=l.halfWidth;
 }
 function face(z,heading,dt){z.angle=(z.angle||0)+clamp(wrap(heading-(z.angle||0)),-6.2*dt,6.2*dt);}
 function muzzleClear(l,h,api){
  if(!api.clear(l,h))return false;
  // Keep the same surface and swept corridor checks at the actual impact time.
  const n=Math.max(1,Math.ceil(distance(l,h)/3.5)),dx=(h.x-l.x)/n,dy=(h.y-l.y)/n;
  for(let i=1;i<=n;i++)if(!api.walkable(l.x+dx*i,l.y+dy*i,0))return false;
  return true;
 }
 function move(z,w,to,maxSpeed,dt,api,t,facing){
  const p=PROFILE,len=distance(z,to);
  const intended=len>.15?angle(z,to):w.heading;
  face(z,facing??intended,dt);
  if(dt===0)return 0;
  const targetSpeed=len>1.6?Math.min(maxSpeed,Math.max(8,len*3.3)):0;
  w.speed+=clamp(targetSpeed-w.speed,-dt*260,dt*155);
  const budget=Math.min(Math.max(0,len-1.05),w.speed*dt);
  if(budget<=.005)return 0;
  const splits=Math.ceil(budget/2.35),part=budget/splits;
  let count=0;
  for(let k=0;k<splits;k++){
   const a=angle(z,to);let next;
   for(const t0 of TURNS){
    const q=polar(z,a+t0*w.side,part);
    if(distance(q,z.home)>p.leash||!api.walkable(q.x,q.y,p.radius)||!api.body(q.x,q.y,p.radius,z))continue;
    next=q;w.heading=a+t0*w.side;break;
   }
   if(!next)break;
   z.x=next.x;z.y=next.y;count++;
  }
  const made=count*part,progress=len-distance(z,to);
  if(progress<budget*.30&&len>4)w.blocked+=dt;
  else w.blocked=Math.max(0,w.blocked-dt*4);
  if(count<splits)w.speed*=Math.exp(-8*dt);
  z.travel=(z.travel||0)+made;
  return made;
 }
 function go(z,w,target,maxSpeed,dt,api,t,lookAt=null){
  if(w.blocked>.20&&w.routeAt<=t&&api.route&&(!w.route?.length||distance(target,w.routeTarget)>18)){
   const route=api.route(z,target,PROFILE.radius);
   w.route=Array.isArray(route)?route.filter(q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&distance(q,z.home)<=PROFILE.leash):null;
   w.routeTarget={x:target.x,y:target.y};w.routeAt=t+.62;
  }
  while(w.route?.length&&distance(z,w.route[0])<4)w.route.shift();
  if(w.route?.length&&distance(target,w.routeTarget)>38)w.route=null;
  const node=w.route?.[0]||target,run=maxSpeed>50;
  state(z,w,run?'Run':'Walk',t);
  return move(z,w,node,maxSpeed,dt,api,t,lookAt);
 }
 function startShot(z,w,h,t,a,d){
  const p=PROFILE, commit=t+p.wind, fire=commit+p.play*p.marker;
  w.shot={x:z.x,y:z.y,angle:a,c:Math.cos(a),s:Math.sin(a),reach:Math.min(82,d+11),halfWidth:9.5,
   started:t,until:fire,commit,fire,end:commit+p.play,target:h,fired:false};
  w.shotAt=t+1.69;w.speed=0;w.route=null;z.attackTelegraph=w.shot;
  state(z,w,'Warning',t);
  return w.shot;
 }
 function step(z,t,dt,heroes,api){
  if(!z.drone)reset(z,t);
  const w=z.drone,p=PROFILE;dt=clamp(Number.isFinite(dt)?dt:0,0,.1);
  const age=t-w.at;
  if(!live(z)){
   if(w.mode!=='Death'){state(z,w,'Death',t);w.shot=w.focus=w.route=null;w.speed=0;z.attackTelegraph=z.attacker=null;z.agg=0;api.event?.('death',z);}
   return;
  }
  if(w.mode==='Death'){reset(z,t,true);api.event?.('respawn',z);return;}
  if(w.mode==='Respawn'&&age<p.respawn)return;
  if(w.shot){
   const lane=w.shot;face(z,lane.angle,dt);
   if(t>=lane.commit&&w.mode==='Warning')state(z,w,'Discharge',t);
   if(t>=lane.fire&&!lane.fired){
    lane.fired=true;z.attackTelegraph=null;
    api.event?.('attack',z,lane);
    const h=lane.target;
    if(inside(lane,h)&&distance(h,z.home)<=p.leash&&muzzleClear(lane,h,api))api.hit?.(h,z,lane);
   }
   if(t>=lane.end){w.shot=null;state(z,w,'Recover',t);}
   return;
  }
  if(w.mode==='Recover'&&age<.36||w.mode==='Hit'&&age<.22)return;
  if(z.flash>t&&w.lastHitAt+.75<=t){w.lastHitAt=t;w.speed=0;state(z,w,'Hit',t);api.event?.('hit',z);return;}
  const legal=h=>live(h)&&distance(z.home,h)<=p.leash;
  if(t>=w.scanAt){
   w.scanAt=t+.20+(z.owner===1?.045:0);
   if(legal(z.attacker)&&api.clear(z,z.attacker))w.focus=z.attacker;
   if(!legal(w.focus)||!api.clear(z,w.focus)){
    w.focus=null;let best=Infinity;
    for(const h of heroes){if(!legal(h))continue;const d=distance(z,h);if(d<best&&api.clear(z,h)){best=d;w.focus=h;}}
   }
  }
  const h=legal(w.focus)?w.focus:null;
  z.attacker=h;z.agg=h?t+1:0;
  if(h){
   w.returning=true;w.goal=null;
   const r=distance(z,h),a=angle(z,h);
   if(r>=20&&r<=72&&t>=w.shotAt&&api.clear(z,h)){
    const l=startShot(z,w,h,t,a,r);api.event?.('warning',z,l);return;
   }
   if(r>64){
    const stop=polar(h,a+Math.PI,48);
    go(z,w,stop,r>85?p.speed:37,dt,api,t,a);
   }else if(r<37||r>45){
    const lateral=r<37?1.02:.64;
    const orbit=polar(h,a+Math.PI+w.side*lateral,46);
    if(distance(orbit,z.home)<p.leash-2){go(z,w,orbit,35,dt,api,t,a);}
    else{face(z,a,dt);w.speed*=Math.exp(-10*dt);state(z,w,'Scan',t);}
   }else{face(z,a,dt);w.speed*=Math.exp(-10*dt);state(z,w,'Scan',t);}
   return;
  }
  if(w.returning&&distance(z,z.home)>4){
   go(z,w,z.home,p.returnSpeed,dt,api,t);return;
  }
  if(w.returning){
   w.returning=false;w.route=null;w.speed=0;w.inspectAt=t+1.25;state(z,w,'Scan',t);
  }
  if(distance(z,z.home)<5)z.hp=Math.min(z.max,z.hp+dt*z.max*.08);
  if(w.goal){
   if(distance(z,w.goal)<3||w.blocked>.69){
    w.goal=null;w.blocked=0;w.inspectAt=t+.94;w.speed=0;state(z,w,'Scan',t);api.event?.('scan',z);
   }else go(z,w,w.goal,p.patrolSpeed,dt,api,t);
   return;
  }
  if(t>=w.inspectAt){
   const i=w.patrolIndex++, phase=PATROL_ANGLES[i%PATROL_ANGLES.length]+(z.owner===1?Math.PI:0)+.67;
   const q=i%4===3?z.home:polar(z.home,phase,26+i%3*4);
   if(distance(z,q)>3&&api.walkable(q.x,q.y,p.radius)&&api.clear(z,q)){w.goal=q;w.route=null;go(z,w,q,p.patrolSpeed,dt,api,t);return;}
   w.inspectAt=t+1+.29*(i%3);w.speed=0;state(z,w,i%2===0?'Scan':'Idle',t);
  }else if(w.mode==='Scan')face(z,w.heading+Math.sin(age*4.2)*.58,dt);
  else state(z,w,'Idle',t);
 }
 const api=Object.freeze({step,reset,inside,PROFILE});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicHunterDrone=api;
})(globalThis);
