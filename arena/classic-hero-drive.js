(function(g){
 'use strict';
 // Units/second. Keep Classic's terminal speed and responsive, bounded release.
 const MAX=190, DEAD=.10, PUSH=1900, BRAKE=2450, TURN=2150;
 function reset(h){h.driveX=0;h.driveY=0;return h;}
 function step(h,x,y,dt,responsive=false){
  const m=Math.hypot(x,y);
  const speed=MAX*Math.min(1,Math.max(0,(m-DEAD)/(1-DEAD)));
  const tx=m>DEAD?x*speed/m:0,ty=m>DEAD?y*speed/m:0;
  const ox=h.driveX||0,oy=h.driveY||0,dx=tx-ox,dy=ty-oy,d=Math.hypot(dx,dy);
  const rate=responsive?(!speed?3200:ox*tx+oy*ty<0?3800:2650):!speed?BRAKE:ox*tx+oy*ty<0?TURN:PUSH;
  const f=d?Math.min(1,rate*Math.max(0,Math.min(.1,dt))/d):1;
  h.driveX=ox+dx*f;h.driveY=oy+dy*f;
  return {x:h.driveX,y:h.driveY};
 }
 const api={step,reset};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else g.ClassicHeroDrive=Object.freeze(api);
})(globalThis);
