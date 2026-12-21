/* Classic robot paint and tactical floor badge are part of each existing
 * cached pose. The original model/clip, material and instances stay intact. */
(function (g,f){
 const api=f();if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else g.ClassicMinionReadability=api;
})(globalThis,function(){
 'use strict';
 const clamp=x=>Math.max(0,Math.min(1,x));
 const mix=(a,b,t)=>a+(b-a)*t;
 const tones=[[.40,1.0,1.21],[1.32,.60,.52]];
 const oldTones=[[.52,.86,1],[1,.56,.5]];
 function pigment(r,g,b,team,out){
  const l=.2126*r+.7152*g+.0722*b, high=Math.max(r,g,b),low=Math.min(r,g,b);
  // Preserve differences in metal, rubber and original warm/cool panels.
  // Bright neutral plates get the strongest team tint.
  const coat=.073+.62*l,tint=tones[team===1?1:0],keep=Math.min(.61,.26+(high-low)*.36);
  const prior=oldTones[team===1?1:0];
  out[0]=clamp(mix(coat*tint[0],r*prior[0],keep));
  out[1]=clamp(mix(coat*tint[1],g*prior[1],keep));
  out[2]=clamp(mix(coat*tint[2],b*prior[2],keep));
  return out;
 }
 const paint=(r,g,b,team)=>pigment(r,g,b,team,[0,0,0]);
 const badges=[0,1].map(team=>{
  const data=[], dark=[.08,.11,.16], light=team===1?[1,.52,.32]:[.40,.89,1];
  const poly=(points,z,clr)=>{
   for(let i=1;i<points.length-1;i++)for(let p of [points[0],points[i],points[i+1]])data.push(p[0],p[1],z,...clr);
  };
  // Project behind the feet so the two cues remain visible when units meet.
  poly([[-16,-11],[-12,-7.4],[-12,7.4],[-16,11],[-25,8],[-25,-8]],1.75,dark);
  if(team===0){
   poly([[-24,0],[-18.3,-6.2],[-13.8,0],[-18.3,6.2]],2.09,light);
  }else{
   for(const side of [-1,1]){
    const y=4.5*side;
    poly([[-23.6,y-1.7],[-14.2,y-1.7],[-14.2,y+1.7],[-23.6,y+1.7]],2.09,light);
   }
  }
  return Object.freeze(data);
 });
 const mark=team=>badges[team===1?1:0];
 function appendPose(out,data,team,enabled=true,showBadge=enabled){
  let sole=Infinity;
  for(let i=2;i<data.length;i+=6)sole=Math.min(sole,data[i]);
  const tint=oldTones[team===1?1:0],color=[0,0,0];
  for(let i=0;i<data.length;i+=6){
   const r=data[i+3],g=data[i+4],b=data[i+5];
   if(enabled)pigment(r,g,b,team,color);
   else {color[0]=clamp(r*tint[0]);color[1]=clamp(g*tint[1]);color[2]=clamp(b*tint[2]);}
   out.push(data[i]*27,data[i+1]*27,(data[i+2]-sole)*27,color[0],color[1],color[2]);
  }
  if(showBadge)out.push(...mark(team));
  return out;
 }
 return Object.freeze({paint,mark,appendPose});
});
