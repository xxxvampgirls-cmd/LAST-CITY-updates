/* Classic red camp: crystal salamander with an aimed, evadable discharge. */
(function(g){
 'use strict';
 const PROFILE=Object.freeze({radius:17,leash:105,speed:65,mass:2.6,wind:.81,play:.68,marker:.55,damage:18});
 const m=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const live=x=>x&&x.hp>0;
 const IDLE=['Idle','Bask','TailCurl','FlickTongue','Scan','Sniff','Breathe'];
 function state(z,k,t){const w=z.plasma;if(w.mode!==k){w.mode=k;w.at=t;w.serial++;z.monsterAction=k;}}
 function reset(z,t,wake=false){
  z.home??={x:z.x,y:z.y};
  z.plasma={mode:wake?'Respawn':'Idle',at:t,serial:(z.plasma?.serial||0)+1,speed:0,shotAt:t+(wake?1.70:.22),
   scanAt:t,restAt:t+2.7,goal:null,focus:null,habit:0,stuck:0,routeAt:0,charge:wake?0:1};
  z.monsterAction=z.plasma.mode;z.attackTelegraph=null;
 }
 function point(z,a,len){return{x:z.x+Math.cos(a)*len,y:z.y+Math.sin(a)*len};}
 function inside(l,h){
  if(!l||!live(h))return false;
  const x=h.x-l.x,y=h.y-l.y,c=Math.cos(l.angle),s=Math.sin(l.angle);
  return x*c+y*s>=4&&x*c+y*s<=l.reach&&Math.abs(y*c-x*s)<=l.halfWidth;
 }
 function face(z,a,t){z.angle=(z.angle||0)+m(wrap(a-(z.angle||0)),-t*4.3,t*4.3);}
 function move(z,to,speed,dt,api){
  const x=z.plasma,p=PROFILE,len=d(z,to),heading=len>.1?ang(z,to):z.angle||0;
  face(z,heading,dt);
  if(len<1)speed=0;const a=(speed>x.speed?284:402)/Math.sqrt(p.mass);
  x.speed+=m(speed-x.speed,-a*dt,a*dt);
  if(len<1||x.speed<.06)return 0;
  let moved=0;const budget=Math.min(len,x.speed*dt),k=Math.ceil(budget/2.5),part=budget/k;
  for(let n=0;n<k;n++){
   let ok=false;
   for(const offset of [0,.43,-.43,.88,-.88,1.52,-1.52]){
    const q=point(z,heading+offset,part);
    if(d(q,z.home)>p.leash||!api.walkable(q.x,q.y,p.radius)||!api.body(q.x,q.y,p.radius,z))continue;
    z.x=q.x;z.y=q.y;moved+=part;ok=true;break;
   }
   if(!ok)break;
  }
  x.stuck=moved>.025?0:x.stuck+dt;
  if(x.stuck>.18)x.speed*=Math.exp(-11*dt);
  z.travel=(z.travel||0)+moved;
  if(moved>0&&(z.travel-(x.stepAt||0))>21){x.stepAt=z.travel;api.event?.('step',z);}
  return moved;
 }
 function step(z,t,dt,heroes,api){
  if(!z.plasma)reset(z,t);
  const w=z.plasma,p=PROFILE,age=t-w.at;dt=m(dt,0,.1);
  if(!live(z)){
   if(w.mode!=='Death'){state(z,'Death',t);z.attackTelegraph=null;w.arc=null;w.speed=0;api.event?.('death',z);}
   return;
  }
  if(w.mode==='Death'){reset(z,t,true);api.event?.('respawn',z);return;}
  if(w.mode==='Respawn'&&age<1.1)return;
  if(w.arc){
   const l=w.arc;w.speed*=Math.exp(-11*dt);face(z,l.angle,dt);
   if(t>=l.commit&&w.mode==='Warning')state(z,'Discharge',t);
   if(t>=l.fire&&!l.emitted){
    l.emitted=true;z.attackTelegraph=null;w.charge=0;api.event?.('attack',z,l);
    const h=l.target;if(inside(l,h)&&api.clear(z,h))api.hit?.(h,z,l);
   }
   if(t>=l.end){w.arc=null;state(z,'Recover',t);}
   return;
  }
  w.charge=Math.min(1,w.charge+dt*.58);
  if(w.mode==='Recover'&&age<.49||w.mode==='Hit'&&age<.23)return;
  if(z.flash>t&&(w.lastHit||0)<t){w.lastHit=t+.9;state(z,'Hit',t);return;}
  if(w.scanAt<=t){
   w.scanAt=t+.17;let best=Infinity;
   const legal=h=>live(h)&&d(z.home,h)<=p.leash&&api.clear(z,h);
   if(legal(z.attacker))w.focus=z.attacker;
   if(!legal(w.focus)){w.focus=null;for(const h of heroes)if(legal(h)&&d(z,h)<best){best=d(z,h);w.focus=h;}}
  }
  const h=live(w.focus)&&d(z.home,w.focus)<=p.leash+2?w.focus:null;
  z.attacker=h;z.agg=h?t+1:0;
  if(h){
   w.returning=true;w.goal=null;const r=d(z,h),a=ang(z,h);
   if(r<=93&&t>=w.shotAt&&w.charge>.68&&api.clear(z,h)){
    const commit=t+p.wind,fire=commit+p.play*p.marker;
    w.shotAt=t+2.16;state(z,'Warning',t);
    z.attackTelegraph=w.arc={x:z.x,y:z.y,angle:a,reach:Math.min(98,r+10),halfWidth:17,started:t,until:fire,commit,fire,end:commit+p.play,target:h};
    api.event?.('warning',z);return;
   }
   if(r<64){
    let q=point(z,a+Math.PI*.84,29);if(d(q,z.home)>p.leash)q=point(z,a-Math.PI*.84,29);
    state(z,'Backstep',t);move(z,q,31,dt,api);
   }else if(r>83){state(z,r>96?'Run':'Walk',t);move(z,h,r>96?p.speed:35,dt,api);}
   else{face(z,a,dt);state(z,'IdleAlert',t);w.speed*=Math.exp(-10*dt);}
   return;
  }
  if(w.returning&&d(z,z.home)>5){
   state(z,'Return',t);
   if(w.stuck>.18&&w.routeAt<=t&&api.route){w.routeAt=t+.67;w.route=api.route(z,z.home,p.radius);}
   if(w.route?.length&&d(z,w.route[0])<6)w.route.shift();
   move(z,w.route?.[0]||z.home,37,dt,api);return;
  }
  w.returning=false;if(d(z,z.home)<5)z.hp=Math.min(z.max,z.hp+dt*z.max*.08);
  if(w.goal){
   if(d(z,w.goal)<3||w.stuck>.45||age>3){w.goal=null;w.restAt=t+2.6;state(z,'Bask',t);}
   else{state(z,'Walk',t);move(z,w.goal,18,dt,api);}
   return;
  }
  if(t>=w.restAt){
   const i=w.habit++;w.restAt=t+2.2+i%4*.51;
   if(i%3===1){
    const q=point(z.home,i*2.4+(z.owner||0)*Math.PI,23+i%4*3);
    if(api.walkable(q.x,q.y,p.radius)&&api.clear(z,q)){w.goal=q;state(z,'Walk',t);return;}
   }
   state(z,IDLE[i%IDLE.length],t);
  }else if(!IDLE.includes(w.mode))state(z,'Idle',t);
 }
 const api={step,reset,inside,PROFILE};if(typeof module==='object'&&module.exports)module.exports=api;else g.ClassicPlasmaBeast=Object.freeze(api);
})(globalThis);
