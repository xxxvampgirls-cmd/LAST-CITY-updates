(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicKickoff=api;
})(typeof globalThis==='object'?globalThis:this,function(){
 const seconds=10,epsilon=1e-8;
 function enabled({mode,map,guided=false}){return mode==='classic'&&map===0&&!guided;}
 function create(){
  let elapsed=0,previous=seconds,active=true;
  return {
   get active(){return active;},
   get elapsed(){return elapsed;},
   advance(dt){
    if(!active)return {blocked:false,second:null};
    if(!(dt>0))return {blocked:true,second:null};
    elapsed=Math.min(seconds,elapsed+dt);
    if(seconds-elapsed<=epsilon){elapsed=seconds;active=false;}
    const next=Math.max(0,Math.ceil(seconds-elapsed-epsilon));
    const second=next===previous?null:next;
    previous=next;
    return {blocked:true,second};
   }
  };
 }
 // UI countdown can use actual eligible foreground wall time independently of capped physics.
 function createForegroundClock(){
  let last=null;
  return {reset(){last=null},sample(now,eligible){
   if(!eligible||!Number.isFinite(now)){last=null;return 0}
   if(last===null||now<last){last=now;return 0}
   const dt=(now-last)/1000;last=now;return dt;
  }};
 }
 function cameraAt(elapsed,base,hero,reduced=false){
  const t=reduced?1:Math.max(0,Math.min(1,elapsed/3.2));
  const s=t*t*(3-2*t);
  return {x:base.x+(hero.x-base.x)*s,y:base.y+(hero.y-base.y)*s,zoom:.43+.35*s,orbit:-.28*(1-s)||0};
 }
 return {create,createForegroundClock,enabled,cameraAt,seconds};
});
