/* Classic Lord: readable phase-aware telegraphs; matches own rewards and capture. */
(function(g){
 'use strict';
 const PROFILE=Object.freeze({radius:38,leash:143,mass:8.4,armor:0});
 const DATA={
  slam:{kind:'slam',pose:'Slam',radius:91,wind:1.12,play:1.04,marker:.56,damage:32},
  sweep:{kind:'sweep',pose:'Sweep',radius:109,arc:.91,wind:.98,play:1.08,marker:.50,damage:38},
  pulse:{kind:'pulse',pose:'Pulse',radius:117,inner:40,wind:.91,play:1.1,marker:.62,damage:46},
  stomp:{kind:'stomp',pose:'Stomp',radius:73,wind:.66,play:.9,marker:.58,damage:38}
 };
 const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),F=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const alive=x=>x&&x.hp>0;
 const stageAt=t=>Number.isFinite(t)&&t>=600?2:Number.isFinite(t)&&t>=300?1:0;
 const armorScale=stage=>stage===2?.84:stage===1?.92:1;
 function state(z,mode,t){const w=z.lordState;if(w.mode===mode)return;w.mode=mode;w.since=t;w.serial++;z.monsterAction=mode;}
 function reset(z,t,spawn=false){
  z.home??={x:z.x,y:z.y};
  z.lordState={mode:spawn?'Respawn':'Idle',since:t,serial:(z.lordState?.serial||0)+1,phase:0,target:null,speed:0,
    specialAt:t+(spawn?2:0),shortAt:t+1.6,scanAt:t,stepAt:0,stuck:0,routeAt:0,patrolAt:t+5,pattern:null,recover:0};
  z.monsterAction=z.lordState.mode;z.attackTelegraph=null;
 }
 function patternHit(p,h){
  if(!p||!alive(h))return false;
  const d=D(p,h);
  return d<=p.radius&&d>=(p.inner||0)&&(!p.arc||Math.abs(wrap(F(p,h)-p.angle))<=p.arc);
 }
 function recover(z,t){
  const w=z.lordState;w.pattern=null;z.attackTelegraph=null;w.recover=t+.70;state(z,'Recover',t);
 }
 function toward(z,goal,speed,dt,api){
  const w=z.lordState,p=PROFILE,d=D(z,goal),heading=d>.2?F(z,goal):z.angle||0;
  const a=z.angle||0;z.angle=a+clamp(wrap(heading-a),-dt*2.6,dt*2.6);
  const r=(speed>w.speed?245:410)/Math.sqrt(p.mass);
  w.speed=Math.max(0,w.speed+clamp((d>2?speed:0)-w.speed,-r*dt,r*dt));
  if(d<2||w.speed<.1)return;
  let moved=0;const n=Math.ceil(w.speed*dt/2.5),step=w.speed*dt/n;
  for(let i=0;i<n;i++){
   let ok=false;
   for(const offset of [0,.52,-.52,1,-1,1.54,-1.54]){
    const x=z.x+Math.cos(heading+offset)*step,y=z.y+Math.sin(heading+offset)*step;
    if(Math.hypot(x-z.home.x,y-z.home.y)>p.leash||!api.walkable(x,y,p.radius)||!api.body(x,y,p.radius,z))continue;
    z.x=x;z.y=y;moved+=step;ok=true;break;
   }
   if(!ok)break;
  }
  w.stuck=moved>.02?0:w.stuck+dt;
  if(w.stuck>.24)w.speed*=Math.exp(-10*dt);
  z.travel=(z.travel||0)+moved;
  if(z.travel-w.stepAt>26){w.stepAt=z.travel;api.event?.('step',z);}
 }
 function step(z,t,dt,heroes,api){
  if(!z.lordState){reset(z,t);if(!alive(z))state(z,'Dormant',t);}dt=clamp(dt,0,.1);
  const w=z.lordState,p=PROFILE,age=t-w.since;
  if(!alive(z)){
   if(w.mode==='Dormant')return;
   if(w.mode!=='Death'){state(z,'Death',t);z.attackTelegraph=null;w.pattern=null;w.target=null;w.speed=0;api.event?.('death',z);}
   return;
  }
  if(w.mode==='Death'||w.mode==='Dormant'){reset(z,t,true);api.event?.('respawn',z);return;}
  if(w.mode==='Respawn'&&age<1.35)return;
  if(w.pattern){
   const q=w.pattern;w.speed*=Math.exp(-dt*9);
   if(w.mode==='Warning')z.angle=(z.angle||0)+clamp(wrap(q.angle-(z.angle||0)),-dt*3.8,dt*3.8);
   if(w.mode==='Warning'&&t>=q.commitAt){state(z,q.pose,t);api.event?.('attack',z);}
   if(!q.fired&&t>=q.hitAt){
    q.fired=true;z.attackTelegraph=null;api.event?.('impact',z);
    for(const h of heroes)if(patternHit(q,h)&&api.clear(z,h))api.hit?.(h,z,q);
   }
   if(t>=q.finishAt)recover(z,t);
   return;
  }
  if(w.mode==='Recover'&&t<w.recover||w.mode==='Enrage'&&age<.96||w.mode==='Hit'&&age<.26)return;
  const hpPhase=z.hp>z.max*.68?0:z.hp>z.max*.35?1:2;
  const phase=Math.max(hpPhase,clamp(api.stage?.(t)||0,0,2));
  if(phase!==w.phase){w.phase=phase;
   if(phase===2){state(z,'Enrage',t);api.event?.('enrage',z);return;}
  }
  const eligible=h=>alive(h)&&D(z.home,h)<=p.leash+1&&api.clear(z,h);
  if(w.scanAt<=t){
   let best=Infinity;w.scanAt=t+.2;
   w.target=eligible(z.attacker)?z.attacker:null;
   if(!w.target)for(const h of heroes)if(eligible(h)&&D(z,h)<best){best=D(z,h);w.target=h;}
  }
  const h=(alive(w.target)&&D(z.home,w.target)<p.leash+3)?w.target:null;
  z.attacker=h;z.agg=h?t+1:0;
  if(h){
   w.returning=true;w.patrol=null;const d=D(z,h),theta=F(z,h);
   let q=null;
   if(w.specialAt<=t&&d<112){q=DATA[phase===0?'slam':phase===1?'sweep':'pulse'];w.specialAt=t+[7.2,6.1,5.1][phase];}
   else if(w.shortAt<=t&&d<70){q=DATA.stomp;w.shortAt=t+2.2;}
   if(q&&api.clear(z,h)){
    const commitAt=t+q.wind,hitAt=commitAt+q.play*q.marker;
    z.attackTelegraph=w.pattern={...q,x:z.x,y:z.y,angle:theta,started:t,commitAt,hitAt,until:hitAt,finishAt:commitAt+q.play,fired:false};
    state(z,'Warning',t);api.event?.('warning',z);return;
   }
   if(d>57){state(z,'Walk',t);toward(z,h,phase===2?44:33,dt,api);}
   else{state(z,'Guard',t);w.speed*=Math.exp(-dt*9);}
   return;
  }
  if(w.returning&&D(z,z.home)>5){
   state(z,'Return',t);
   if(w.stuck>.22&&w.routeAt<=t&&api.route){w.routeAt=t+.9;w.route=api.route(z,z.home,p.radius);}
   if(w.route?.length&&D(z,w.route[0])<8)w.route.shift();
   toward(z,w.route?.[0]||z.home,33,dt,api);return;
  }
  w.returning=false;
  if(z.flash>t&&age>.28){state(z,'Hit',t);return;}
  if(!['Idle','Scan','Guard'].includes(w.mode))state(z,'Idle',t);
  if(t>=w.patrolAt){w.patrolAt=t+5.2;state(z,w.mode==='Scan'?'Idle':'Scan',t);}
 }
 const api={step,reset,patternHit,stageAt,armorScale,PROFILE};
 if(typeof module==='object'&&module.exports)module.exports=api;else g.ClassicMechanicalLord=Object.freeze(api);
})(globalThis);
