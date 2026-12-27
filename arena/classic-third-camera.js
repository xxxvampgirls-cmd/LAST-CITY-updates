/* Optional camera only: the simulation, fog-of-war and collision rules are unchanged. */
(function(root){
 'use strict';
 const FOV=Math.PI/3, FAR=1350, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const unit=(x,y,z)=>{const n=Math.hypot(x,y,z)||1;return{x:x/n,y:y/n,z:z/n}};
 const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
 // Spring arm: choose a clear shoulder first, contract on contact, and ease out.
 // Angles are relative to the player's requested yaw; no hero or pathfinding state is changed.
 function pose(hero,yaw,pitch,height,free,size,distance=172,previous=null,dt=1/60){
  const requested=clamp(distance,105,245),h=height(hero.x,hero.y)||0;
  const clear=(x,y)=>x>=6&&y>=6&&x<=size-6&&y<=size-6&&free(x,y);
  const clearance=angle=>{
   const fx=Math.cos(angle),fy=Math.sin(angle);
   let last=0;
   for(let d=8;d<requested+8;d+=8){
    const t=Math.min(requested,d),x=hero.x-fx*t,y=hero.y-fy*t;
    if(!clear(x,y)){
     let lo=last,hi=t;for(let k=0;k<4;k++){const m=(lo+hi)/2;if(clear(hero.x-fx*m,hero.y-fy*m))lo=m;else hi=m}
     return Math.max(0,lo-5);
    }
    last=t;if(t===requested)break;
   }
   return requested;
  };
  const old=previous?.avoidance||0,straight=clearance(yaw);
  let goal=0;
  if(straight<requested-12){
   let score=straight;
   const angleList=[old,-.42,.42,-.79,.79,-1.12,1.12,-1.32,1.32];
   for(const turn of angleList){
    if(Math.abs(turn)<.01)continue;
    const arm=clearance(yaw+turn),nextScore=arm-Math.abs(turn)*20-(old*turn<0?16:0);
    if(nextScore>score+1){score=nextScore;goal=turn;}
   }
  }
  const step=clamp(dt,0,.10),rate=goal===0?2.2:3.0;
  let offset=previous?old+clamp((goal-old)*(1-Math.exp(-step*8)),-rate*step,rate*step):goal;
  if(Math.abs(offset)<.002)offset=0;
  const effectiveYaw=yaw+offset,fx=Math.cos(effectiveYaw),fy=Math.sin(effectiveYaw);
  const safe=clearance(effectiveYaw),prior=previous?.arm??safe;
  const arm=Math.max(0,Math.min(safe,prior+Math.min(240*step,(safe-prior)*(1-Math.exp(-step*7)))));
  const x=clamp(hero.x-fx*arm,6,size-6),y=clamp(hero.y-fy*arm,6,size-6);
  const near=1-clamp(arm/140,0,1),floor=Math.max(h,height(x,y)||0);
  // Approaching a wall lowers the boom toward shoulder level instead of turning it overhead.
  const eye={x,y,z:floor+70+Math.min(14,arm*.07)-near*25+clamp(pitch,-20,30)*.65};
  const ahead=(arm*.23+8)*(1-.88*near),target={x:hero.x+fx*ahead,y:hero.y+fy*ahead,z:h+47-8*near};
  const forward=unit(target.x-x,target.y-y,target.z-eye.z),right=unit(-forward.y,forward.x,0);
  const up=unit(-right.y*forward.z,right.x*forward.z,right.y*forward.x-right.x*forward.y);
  return{eye,target,forward,right,up,fov:FOV+near*.32,far:FAR,arm,avoidance:offset,yaw:effectiveYaw};
 }
 const depthAt=(p,q)=>dot({x:q.x-p.eye.x,y:q.y-p.eye.y,z:q.z-p.eye.z},p.forward);
 function clipPolygon(p,points,w,h){
  if(!points.length)return [];
  const near=12,clipped=[];
  let a=points.at(-1),da=depthAt(p,a);
  for(const b of points){
   const db=depthAt(p,b);
   if((da>=near)!==(db>=near)){
    const t=(near-da)/(db-da);
    clipped.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
   }
   if(db>=near)clipped.push(b);
   a=b;da=db;
  }
  return clipped.map(q=>project(p,q.x,q.y,q.z,w,h));
 }
 function lineVisible(q){return q.depth===undefined||(q.depth>=12&&q.scale>0)}
 function project(p,x,y,z,w,h){
  const v={x:x-p.eye.x,y:y-p.eye.y,z:z-p.eye.z},depth=dot(v,p.forward),f=h/(2*Math.tan(p.fov/2));
  if(depth<=1||depth>p.far+120)return{x:-5000,y:-5000,depth,scale:0};
  return{x:clamp(w/2+dot(v,p.right)*f/depth,-5000,w+5000),y:clamp(h/2-dot(v,p.up)*f/depth,-5000,h+5000),depth,scale:f/depth};
 }
 function ground(p,x,y,w,h,height,size,capSky=false){
  const f=h/(2*Math.tan(p.fov/2)),u=(x-w/2)/f,v=(h/2-y)/f;
  const r=unit(p.forward.x+p.right.x*u+p.up.x*v,p.forward.y+p.right.y*u+p.up.y*v,p.forward.z+p.right.z*u+p.up.z*v);
  const at=d=>({x:p.eye.x+r.x*d,y:p.eye.y+r.y*d,z:p.eye.z+r.z*d});
  const delta=d=>{const q=at(d);return q.z-(height(clamp(q.x,0,size),clamp(q.y,0,size))||0)};
  let prev=0;
  for(let d=8;d<=p.far;d+=8){if(delta(d)<=0){let lo=prev,hi=d;for(let i=0;i<16;i++){let m=(lo+hi)/2;if(delta(m)>0)lo=m;else hi=m;}const q=at((lo+hi)/2);return{x:clamp(q.x,0,size),y:clamp(q.y,0,size)}}prev=d}
  if(capSky){const q=at(p.far);return{x:clamp(q.x,0,size),y:clamp(q.y,0,size)}}
  return null;
 }
 function move(x,y,yaw){const c=Math.cos(yaw),s=Math.sin(yaw);return{x:-s*x-c*y,y:c*x-s*y}}
 root.ClassicThirdCamera=Object.freeze({pose,project,ground,move,clipPolygon,lineVisible});
})(globalThis);
