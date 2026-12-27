(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicLivingRespawn=api;
})(globalThis,()=>{
 'use strict';
 const TAU=2*Math.PI,limit=x=>Math.max(0,Math.min(1,x));
 const profiles={
  'Скарабей':['scarab','#ffd58a','#fff6cd',55,'sand',1],
  'Плазмозверь':['plasmabeast','#60ddff','#e5f8ff',60,'plasma',1.10],
  'Киберволк':['cyberwolf','#83f0c9','#e2ffef',57,'mechanical',.90],
  'Энергоголем':['energygolem','#47eadf','#dbfff5',57,'water',1.10],
  'Дрон-охотник':['hunterdrone','#edacff','#ffedff',53,'drone',.94],
  'Рудный жук':['orebeetle','#ffba8b','#fff0cf',52,'ore',.96],
  'Лорд':['lord','#e2b9ff','#fdf4ff',91,'temple',1.35],
  'Хранитель':['guardian','#c6f7a1','#f3ffd6',79,'jade',1.23]
 };
 for(const name of Object.keys(profiles)){
  const [id,color,light,radius,mode,length]=profiles[name];
  profiles[name]=Object.freeze({id,color,light,radius,mode,length});
 }
 const style=z=>profiles[z.name]||profiles['Хранитель'];
 function arm(z,now,deadline){
  z.resp=deadline;z.respawnStart=now;z.respawnWarned=false;z.spawnedAt=undefined;
 }
 function state(z,now){
  if(z.hp>0||!Number.isFinite(z.resp))return null;
  const rem=Math.max(0,z.resp-now),start=z.respawnStart??0;
  return {seconds:Math.ceil(rem),fill:limit((now-start)/Math.max(.001,z.resp-start)),charge:limit(1-rem/3)};
 }
 function shouldWarn(z,now){
  if(z.hp>0||z.respawnWarned||!Number.isFinite(z.resp)||now<z.resp-3||now>=z.resp)return false;
  z.respawnWarned=true;return true;
 }
 const isDue=(z,now)=>z.hp<=0&&Number.isFinite(z.resp)&&now>=z.resp;
 function arrive(z,now){z.spawnedAt=now;z.respawnWarned=true;}
 function arrival(z,now){
  if(z.hp<=0||!Number.isFinite(z.spawnedAt))return null;
  const elapsed=Math.max(0,now-z.spawnedAt),length=style(z).length;
  return elapsed<length?{elapsed,length,phase:elapsed/length}:null;
 }
 function shard(g,x,y,w,h,sides,angle){
  g.moveTo(x+Math.cos(angle)*w,y+Math.sin(angle)*h);
  for(let j=1;j<sides;j++){
   const a=angle+j*TAU/sides;
   g.lineTo(x+Math.cos(a)*w,y+Math.sin(a)*h);
  }
  g.closePath();
 }
 function paint(g,z,now,view){
  const wait=state(z,now),born=arrival(z,now);
  if(!wait&&!born)return false;
  const p=style(z),home=z.home??z,project=view.project,Q=project(home.x,home.y,2),
   scale=view.scale,small=view.small,r=view.outline?.radius||p.radius,rr=r*scale;
  if(Q.x<-rr-26||Q.x>view.width+rr+26||Q.y<-rr-30||Q.y>view.height+rr+26)return false;
  const limits=view.outline?.limits;
  const map=(a,d,h)=>{
   let edge=1;
   if(limits?.length){
    const k=((a%TAU+TAU)%TAU)/TAU*limits.length,i=Math.floor(k);
    edge=(limits[i]+(limits[(i+1)%limits.length]-limits[i])*(k-i))/r;
   }
   return project(home.x+Math.cos(a)*d*edge,home.y+Math.sin(a)*d*edge,h);
  };
  const a0=-Math.PI/2,steps=small?22:36,sizes=small?.73:1,clock=view.reduced?0:now,
   c=wait?.charge??0,mode=p.mode,box=mode==='mechanical'||mode==='drone',circle=mode==='water'||mode==='sand';
  function arc(from,to,radius,h=3){
   if(to<=from)return;
   const n=Math.max(2,Math.ceil((to-from)/TAU*steps));
   g.beginPath();
   let pen=false;for(let i=0;i<=n;i++){const q=map(from+(to-from)*i/n,radius,h);if(q.depth!==undefined&&(q.depth<12||q.scale===0)){pen=false;continue;}if(pen)g.lineTo(q.x,q.y);else g.moveTo(q.x,q.y);pen=true;}
   g.stroke();
  }
  g.save();g.lineCap='round';g.lineJoin='round';
  if(wait){
   g.strokeStyle='#162932';g.lineWidth=3.5*sizes;g.globalAlpha=.63;arc(a0,a0+TAU,r,3);
   g.strokeStyle=p.color;g.lineWidth=1.15*sizes;g.globalAlpha=.37+.22*c;
   for(let i=0;i<(small?4:6);i++){const n=small?4:6,a=a0+clock*(.28+.18*c)+i*TAU/n;arc(a,a+TAU/n*.64,r+1,4);}
   const end=a0+Math.max(.001,wait.fill)*TAU;
   g.globalAlpha=.38+.20*c;g.lineWidth=(4.8+2*c)*sizes;arc(a0,end,r,4);
   g.globalAlpha=.95;g.lineWidth=(1.9+1.25*c)*sizes;g.strokeStyle=p.light;arc(a0,end,r,4);
   const q=map(a0+clock*(.68+.31*c),r+1,5),d=(4+c*2)*sizes;
   g.globalAlpha=.23;g.fillStyle=p.color;g.beginPath();shard(g,q.x,q.y,d*2,d*2,4,0);g.fill();
   g.globalAlpha=1;g.fillStyle=p.light;g.beginPath();shard(g,q.x,q.y,d,d,4,0);shard(g,q.x,q.y,1.8*d,.31*d,4,0);g.fill();
   // Countdown uses the actual due tick, not the rotating spark.
   if(scale>.38||c>0){
    const raw=String(wait.seconds)+' с',txt=globalThis.classicLocale?.text(raw)??raw;g.textAlign='center';g.textBaseline='middle';g.font=(small?'700 12px':'800 14px')+' system-ui';
    const width=g.measureText(txt).width+14;
    g.fillStyle='#101c28';g.beginPath();g.roundRect(Q.x-width/2,Q.y-11,width,22,10);g.fill();
    g.strokeStyle=p.color;g.lineWidth=1;g.stroke();g.fillStyle='#fffaf0';g.fillText(txt,Q.x,Q.y+.5);
   }else if(z.kind!=='camp'){
    g.fillStyle='#fffaf0';g.font='700 11px system-ui';g.textAlign='center';g.fillText(String(wait.seconds),Q.x,Q.y+4);
   }
   if(c>0&&scale>.42&&!view.reduced){
    g.fillStyle=p.light;g.globalAlpha=.30+c*.43;g.beginPath();
    for(let i=0;i<(small?4:8);i++){
     const f=(clock*.7+i*.31)%1,q=map(i*2.39996+clock*.27,r*(.76+.23*f),4+25*f*c);
     shard(g,q.x,q.y,1.3+f*1.4,1.7+f,box?4:circle?6:3,0);
    }
    g.fill();
   }
  }else{
   const k=born.phase,energy=1-k;
   g.globalAlpha=.67*energy;g.strokeStyle=p.color;g.lineWidth=(3+3*energy)*sizes;
   const wave=mode==='water'?r*(.29+k*.97):mode==='mechanical'?r*(1.10-.33*k):r*(.53+k*.62);
   const segments=box||mode==='temple'?6:1;
   for(let i=0;i<segments;i++){const a=a0+i*TAU/segments;arc(a,a+TAU/segments*(segments===1?1:.69),wave,3);}
   if(mode==='water'||mode==='plasma'||mode==='temple'){
    g.globalAlpha=.43*energy;g.lineWidth=1.5*sizes;g.strokeStyle=p.light;arc(a0,a0+TAU,wave*.72,5);
   }
   if(scale>.42&&!view.reduced){
    const count=small?7:14;g.globalAlpha=.79*energy;
    for(let i=0;i<count;i++){
     const f=i*.381966%1,a=i*2.39996+(mode==='plasma'?k*3:mode==='temple'?k:0);
     const d=r*(.36+.50*f)*(mode==='mechanical'?(1-k):.35+.69*k),
      h=3+(mode==='ore'?22:mode==='water'?36:mode==='temple'?86:55)*(f*.48+.53)*Math.sin(k*Math.PI*.83);
     const q=map(a,d,h),m=(1.25+f*2.25)*sizes;
     g.fillStyle=i%3?p.color:p.light;g.beginPath();
     shard(g,q.x,q.y,m,mode==='plasma'?m*2.8:mode==='temple'?m*1.85:m,box?4:circle?6:3,a);
     g.fill();
    }
   }
  }
  g.restore();return true;
 }
 return {style,arm,state,shouldWarn,isDue,arrive,arrival,paint};
});

