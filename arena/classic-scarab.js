/* Classic shrine scarab; independently timed carapace reflex and slow charge. */
(function(g){
 'use strict';
 const PROFILE=Object.freeze({radius:21,leash:105,mass:3.8,windup:.78,chargeSpeed:101,bite:49,damage:14});
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),face=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),live=h=>h&&h.hp>0;
 const idle=['Idle','CleanMandibles','Antenna','Scan','Sleep','Rattle'];
 function state(z,m,t){if(z.scarab.mode!==m){z.scarab.mode=m;z.scarab.since=t;z.scarab.serial++;z.monsterAction=m;}}
 function reset(z,t,wake=false){
  z.home??={x:z.x,y:z.y};
  z.scarab={mode:wake?'Respawn':'Idle',since:t,serial:(z.scarab?.serial||0)+1,speed:0,habit:0,restAt:t+4,
   senseAt:t,armorAt:0,readyAt:t+.55,target:null,returning:false,goal:null,heading:z.angle||0,stuck:0,route:null,pathAt:0};
  z.monsterAction=z.scarab.mode;z.attackTelegraph=null;
 }
 function toward(z,goal,speed,dt,api,locked=false){
  const q=z.scarab,p=PROFILE,d=dist(z,goal);if(d<.3)speed=0;
  const angle=d>.2?face(z,goal):z.angle||0;
  z.angle=(z.angle||0)+clamp(wrap((locked?q.heading:angle)-(z.angle||0)),-dt*3.9,dt*3.9);
  const rate=(speed>q.speed?210:360)/Math.sqrt(p.mass);
  q.speed=Math.max(0,q.speed+clamp(speed-q.speed,-rate*dt,rate*dt));
  if(d<.3||q.speed<.1)return 0;
  let traveled=0;const want=Math.min(d,q.speed*dt),n=Math.ceil(want/2.5),stride=want/n;
  const offsets=locked?[0]:[0,.58,-.58,1.13,-1.13,1.55,-1.55];
  for(let j=0;j<n;j++){
   let ok=false;
   for(const a of offsets){
    const x=z.x+Math.cos(angle+a)*stride,y=z.y+Math.sin(angle+a)*stride;
    if(Math.hypot(x-z.home.x,y-z.home.y)>p.leash||!api.walkable(x,y,p.radius)||!api.body(x,y,p.radius,z))continue;
    z.x=x;z.y=y;traveled+=stride;ok=true;break;
   }
   if(!ok)break;
  }
  z.travel=(z.travel||0)+traveled;q.stuck=traveled>.03?0:q.stuck+dt;
  if(q.stuck>.17)q.speed*=Math.exp(-dt*11);
  if(traveled>0&&q.mode!=='Charge'&&z.travel-(q.strideAt||0)>20){q.strideAt=z.travel;api.event?.('step',z);}
  return traveled;
 }
 function inside(l,h){
  if(!l||!live(h))return false;
  const dx=h.x-l.x,dy=h.y-l.y,co=Math.cos(l.angle),si=Math.sin(l.angle);
  return dx*co+dy*si>=0&&dx*co+dy*si<=l.reach&&Math.abs(-dx*si+dy*co)<=l.halfWidth;
 }
 function damageScale(z){return z.scarab?.mode==='Shell'?.63:1;}
 function step(z,t,dt,heroes,api){
  if(!z.scarab)reset(z,t);dt=clamp(dt,0,.10);
  const q=z.scarab,p=PROFILE,age=t-q.since;
  if(!live(z)){
   if(q.mode!=='Death'){state(z,'Death',t);z.attackTelegraph=null;q.speed=0;q.target=null;api.event?.('death',z);}
   return;
  }
  if(q.mode==='Death'){reset(z,t,true);api.event?.('respawn',z);return;}
  if(q.mode==='Respawn'&&age<1)return;
  if(q.mode==='Shell'&&age<.92){q.speed*=Math.exp(-18*dt);return;}
  if(q.mode==='Warning'){
   q.speed*=Math.exp(-14*dt);z.angle=(z.angle||0)+clamp(wrap(q.heading-(z.angle||0)),-dt*4.7,dt*4.7);
   if(age>=p.windup){state(z,'Charge',t);q.speed=78;z.attackTelegraph=null;api.event?.('attack',z);}return;
  }
  if(q.mode==='Charge'){
   const moved=toward(z,q.goal,p.chargeSpeed,dt,api,true);
   if(age>.105&&inside(q.lane,q.target)&&dist(z,q.target)<=p.bite&&api.clear(z,q.target)){
    api.hit?.(q.target,z,q.lane);state(z,'Bite',t);return;
   }
   if(age>.36||(!moved&&age>.16))state(z,'Recover',t);
   return;
  }
  if((q.mode==='Recover'&&age<.65)||(q.mode==='Bite'&&age<.61)||(q.mode==='Hit'&&age<.27)){q.speed*=Math.exp(-12*dt);return;}
  if(z.flash>t&&q.armorAt<=t){
   q.armorAt=t+5.3;q.readyAt=t+1.03;state(z,'Shell',t);api.event?.('shell',z);return;
  }
  if(z.flash>t&&q.mode!=='Hit'&&age>.28){state(z,'Hit',t);return;}
  if(q.senseAt<=t){
   q.senseAt=t+.18;
   const valid=h=>live(h)&&dist(z.home,h)<=p.leash&&api.clear(z,h);
   if(valid(z.attacker))q.target=z.attacker;
   if(!valid(q.target)){
    q.target=null;let best=Infinity;
    for(const h of heroes)if(valid(h)){const d=dist(z,h);if(d<best){best=d;q.target=h;}}
   }
  }
  const h=live(q.target)&&dist(z.home,q.target)<p.leash+2?q.target:null;
  z.attacker=h;z.agg=h?t+1:0;
  if(h){
   q.returning=true;q.patrol=null;const r=dist(z,h);
   if(r<79&&q.readyAt<=t&&api.clear(z,h)){
    q.readyAt=t+1.86;q.heading=face(z,h);
    const d=clamp(r-31,12,43);
    q.goal={x:z.x+Math.cos(q.heading)*d,y:z.y+Math.sin(q.heading)*d};
    z.attackTelegraph=q.lane={x:z.x,y:z.y,angle:q.heading,reach:Math.min(87,r+9),halfWidth:25,started:t,until:t+p.windup};
    state(z,'Warning',t);api.event?.('warning',z);return;
   }
   if(r<38){q.speed*=Math.exp(-16*dt);state(z,'Alert',t);return;}
   state(z,r>80?'Run':'Walk',t);toward(z,h,r>80?49:28,dt,api);return;
  }
  if(q.returning&&dist(z,z.home)>4){
   state(z,'Return',t);
   if(q.stuck>.16&&q.pathAt<=t&&api.route){q.pathAt=t+.75;q.route=api.route(z,z.home,p.radius);}
   if(q.route?.length&&dist(z,q.route[0])<6)q.route.shift();
   toward(z,q.route?.[0]||z.home,37,dt,api);return;
  }
  q.returning=false;
  if(dist(z,z.home)<6)z.hp=Math.min(z.max,z.hp+dt*z.max*.08);
  if(q.patrol){
   if(dist(z,q.patrol)<3||age>3||q.stuck>.43){q.patrol=null;q.restAt=t+2.2;state(z,'Scan',t);return;}
   state(z,'Walk',t);toward(z,q.patrol,16,dt,api);return;
  }
  q.speed*=Math.exp(-12*dt);
  if(t>=q.restAt){
   const n=q.habit++,a=(z.owner||0)*Math.PI+n*2.39996,r=19+n%3*4;
   const p={x:z.home.x+Math.cos(a)*r,y:z.home.y+Math.sin(a)*r};
   if(n%3===1&&api.walkable(p.x,p.y,PROFILE.radius)&&api.clear(z,p)){q.patrol=p;state(z,'Walk',t);return;}
   q.restAt=t+3.05+n%4*.6;state(z,idle[n%idle.length],t);
  }else if(!idle.includes(q.mode))state(z,'Idle',t);
 }
 const api={step,reset,inside,damageScale,PROFILE};
 if(typeof module==='object'&&module.exports)module.exports=api;else g.ClassicScarab=Object.freeze(api);
})(globalThis);
