/* Optional camera only: the simulation, fog-of-war and collision rules are unchanged. */
(function(root){
 'use strict';
 const FOV=Math.PI/3, FAR=1350, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const unit=(x,y,z)=>{const n=Math.hypot(x,y,z)||1;return{x:x/n,y:y/n,z:z/n}};
 const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
 function pose(hero,yaw,pitch,height,free,size,distance=172){
  const fx=Math.cos(yaw),fy=Math.sin(yaw),h=height(hero.x,hero.y)||0;
  const requested=clamp(distance,105,245);let arm=requested;
  const clear=(d)=>{const x=hero.x-fx*d,y=hero.y-fy*d;return x>=6&&y>=6&&x<=size-6&&y<=size-6&&free(x,y)};
  for(let d=18;d<=requested;d+=12)if(!clear(d)){arm=Math.max(18,d-12);break;}
  const x=clamp(hero.x-fx*arm,6,size-6),y=clamp(hero.y-fy*arm,6,size-6);
  // Raise/tilt only when the collision-safe boom is compressed; keep the avatar in frame.
  const compressed=1-clamp((arm-30)/100,0,1),lift=compressed*58;
  const eye={x,y,z:Math.max(h,height(x,y)||0)+70+Math.min(14,arm*.07)+lift+clamp(pitch,-20,30)*.65};
  const ahead=(arm*.23+8)*(1-.65*compressed),target={x:hero.x+fx*ahead,y:hero.y+fy*ahead,z:h+47-12*compressed};
  const forward=unit(target.x-x,target.y-y,target.z-eye.z),right=unit(-forward.y,forward.x,0);
  const up=unit(-right.y*forward.z,right.x*forward.z,right.y*forward.x-right.x*forward.y);
  return{eye,target,forward,right,up,fov:FOV,far:FAR};
 }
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
 root.ClassicThirdCamera=Object.freeze({pose,project,ground,move});
})(globalThis);
