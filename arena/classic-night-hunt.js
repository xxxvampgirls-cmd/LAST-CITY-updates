/* Sakura neutral night packs. Authoritative fixed-tick state; rendering/audio are observers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicNightHunt=api})(globalThis,function(){
 'use strict';
 const TAU=2*Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=(a,r,z)=>({x:a.x+Math.cos(z)*r,y:a.y+Math.sin(z)*r}),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const LAIRS=Object.freeze([0,1].map(side=>{const mirror=p=>Object.freeze(side?{x:3000-p.x,y:3000-p.y}:p);return Object.freeze({home:mirror({x:85,y:520}),gate:mirror({x:335,y:595}),patrol:mirror({x:520,y:680}),roam:Object.freeze([{x:880,y:1030},{x:1290,y:1460},{x:1420,y:1580}].map(mirror)),slots:Object.freeze([{x:85,y:484},{x:119,y:484},{x:85,y:520},{x:119,y:520},{x:85,y:556}].map(mirror))})}));
 const DEFAULTS=Object.freeze({cycle:480,warningAt:330,startAt:340,dawnAt:460,leaderHP:650,hunterHP:345,leaderDamage:31,hunterDamage:16,heavyDamage:43,leapDamage:35,leaderReward:30,hunterReward:9,speed:138,stalkSpeed:108,returnSpeed:150,boost:1.18,howlDuration:4,howlCooldown:19,markDuration:5,markCooldown:17,leapCooldown:12,heavyCooldown:7,detect:390,leash:480,pursuitSeconds:16,recovery:8,dangerRadius:150,withdrawHP:.35,successorDelay:4,nightGrowth:.17,nightGrowthCap:1.42,petPanicSeconds:1.8,petPanicCooldown:18,decoySeconds:1.2,lairs:LAIRS});
 // Classic movement tolerates some shallows (bank >= 35), but large wolf
 // models must keep their feet on the visibly dry bank or an intact deck.
 function dryFootprint(river,x,y,body=14){
  if(!river)return true;
  if(Math.abs(river.bank(x,y))>=50+body*1.12)return true;
  return river.bridges.some((b,i)=>{
   if(river.bridgeState&&!river.bridgeState.isPassable(river.bridgeState.bridges[i]))return false;
   const dx=x-b.x,dy=y-b.y,l=Math.abs(dx*b.c+dy*b.s),r=Math.abs(dx*b.s-dy*b.c);
   return l<104&&r<32-body*.38
  });
 }
 function drySegment(river,a,b,body){const n=Math.max(1,Math.ceil(dist(a,b)/8));for(let i=1;i<=n;i++){const f=i/n;if(!dryFootprint(river,a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,body))return false}return true}
 const alive=w=>w&&w.hp>0;
 function petReaction(owner,pet,wolf,now,allowed,legal,cfg=DEFAULTS){
  if(!owner||!pet||!Number.isFinite(now)||!allowed||!alive(owner)||!alive(wolf)||owner.petBattleLevel>=3||dist(owner,pet)>110||dist(owner,wolf)>145){if(pet)pet.nightPanic=null;return null;}
  if(pet.nightPanic){const a=pet.nightPanic;if(now<a.until&&alive(a.wolf)&&a.wolf.exposed&&dist(owner,a.goal)<=110&&legal(a.goal,owner,pet))return a;pet.nightPanic=null;return null;}
  if(now<(pet.nightPanicReady||0)||!wolf.exposed||dist(pet,wolf)>100)return null;
  const turn=Math.atan2(pet.y-wolf.y,pet.x-wolf.x);
  for(const side of [0,.65,-.65,1.2,-1.2]){const g=point(pet,64,turn+side);if(dist(owner,g)>100||dist(g,wolf)<dist(pet,wolf)+22||!legal(g,owner,pet))continue;pet.nightPanicReady=now+cfg.petPanicCooldown;return pet.nightPanic={owner,wolf,goal:g,until:now+cfg.petPanicSeconds,pet,packId:wolf.packId};}
  return null;
 }

 function createNightHunt(input={},api={}){
  const cfg={...DEFAULTS,...input},wolves=[],packs=[],pMemory=[];
  let night=-1,warned=-1,last=-Infinity,turnedOff=true;
  const send=(kind,w,data={})=>api.event?.(kind,w,data);
  const valid=(w,t)=>alive(t)&&(t.kind==='hero'?(t.team===0||t.team===1):t.kind==='nightWolf'&&w.packId!==t.packId&&t.exposed)&&api.valid?.(w,t)!==false;
  function clear(){wolves.length=0;packs.length=0;pMemory.length=0;night=warned=-1;last=-Infinity;turnedOff=true}
  function makePack(i,now){
   const lair=cfg.lairs[i],p={id:i,lair,wolves:[],commander:null,state:'emerge',startedAt:now,target:null,anchor:lair.patrol,roamIndex:-1,dwellAt:now+3,engageOrigin:lair.patrol,nextDecision:now+i*.085,engageAt:-Infinity,holdUntil:0,retaliateUntil:0,decoy:null,decoyReady:now,protectReady:0,regroupPoint:null,cautious:!!pMemory[i]?.leaderDown,markUntil:0,markReady:now,howlReady:now,boostUntil:0,successorAt:Infinity,leaderDown:false,cycle:night};
   for(let j=0;j<5;j++){
    const home=lair.slots[j],leader=j===0,scale=Math.min(cfg.nightGrowthCap,1+Math.max(0,night)*cfg.nightGrowth),max=Math.round((leader?cfg.leaderHP:cfg.hunterHP)*scale),w={id:'night-'+i+'-'+j,i:j,packId:i,team:2,kind:'nightWolf',species:'nightwolf',name:leader?'Вожак ночной стаи':'Ночной охотник',leader,commander:leader,bodyRadius:leader?18:14,hp:max,max,nightScale:scale,home:{...home},x:home.x,y:home.y,angle:Math.atan2(lair.gate.y-home.y,lair.gate.x-home.x),mode:'emerge',action:'Idle',actionAt:now,serial:0,exposed:false,enterAt:now+j*.32,moving:false,travel:0,readyAt:now+j*.19,leapAt:now,heavyAt:now,windup:null,fallen:null,stage:0,stuck:0,navPath:null,reward:leader?cfg.leaderReward:cfg.hunterReward};
    p.wolves.push(w);wolves.push(w);
   }
   p.commander=p.wolves[0];packs.push(p);return p
  }
  function pose(w,action,now,force=false){if(force||w.action!==action){w.action=action;w.actionAt=now;w.serial++;}}
  function safeGoal(w,g){return api.goal?.(w,g)||g}
  function go(w,g,s,dt,now,action='Walk'){
   if(!g)return;g=safeGoal(w,g);
   const before={x:w.x,y:w.y},prior=w.travel||0;api.move?.(w,g,s*dt);
   const travel=dist(before,w);w.moving=travel>.015;
   if(w.moving){w.travel=prior+travel;w.angle=Math.atan2(w.y-before.y,w.x-before.x);w.stuck=0;pose(w,action,now)}
   else if(dist(w,g)>22){w.stuck+=dt;pose(w,'Idle',now)}
   else {w.stuck=0;pose(w,'Idle',now)}
  }
  function mark(p,w,t,now){if(now>=p.markReady){p.markReady=now+cfg.markCooldown;p.markUntil=now+cfg.markDuration;send('mark',w,{target:t,until:p.markUntil})}}
  function howl(p,w,now){if(now>=p.howlReady){p.howlReady=now+cfg.howlCooldown;p.boostUntil=now+cfg.howlDuration;w.howlUntil=now+.72;pose(w,'Howl',now,true);send('howl',w,{until:p.boostUntil})}}
  function centroid(p){const active=p.wolves.filter(w=>alive(w)&&w.exposed);if(!active.length)return p.lair.patrol;return {x:active.reduce((n,w)=>n+w.x,0)/active.length,y:active.reduce((n,w)=>n+w.y,0)/active.length}}
  function score(p,w,t,heroes,center){
   if(!valid(w,t)||api.see?.(w,t)===false||dist(center,t)>cfg.leash)return -Infinity;
   const d=dist(center,t);if(d>cfg.detect)return -Infinity;
   if(t.kind==='nightWolf')return 74-d*.13+(t.leader?8:0);
   const ratio=clamp(t.hp/(t.max||t.hp),0,1),near=heroes.reduce((n,h)=>n+(h!==t&&h.team===t.team&&alive(h)&&dist(h,t)<cfg.dangerRadius),0);
   return 102-d*.17+(1-ratio)*43-near*19
  }
  function decide(p,now,heroes){
   if(p.state==='withdraw')return;
   const units=p.wolves.filter(w=>alive(w)&&w.exposed);
   if(!units.length)return;
   const attacked=units.filter(w=>w.agg>now&&valid(w,w.attacker)&&api.see?.(w,w.attacker)!==false&&dist(w,w.attacker)<cfg.detect).sort((a,b)=>b.agg-a.agg||a.i-b.i)[0]?.attacker||null;
   if(p.state==='emerge'&&!attacked)return;
   if(p.commander&&!alive(p.commander)){const old=p.commander;p.commander=null;p.target=null;p.engageAt=-Infinity;p.decoy=null;p.holdUntil=now+cfg.successorDelay;p.successorAt=p.holdUntil;p.leaderDown=true;p.state='regroup';old.commander=false;for(const w of units){w.windup=null;w.howlUntil=0}send('leaderDown',old);}
   if(!p.commander&&now>=p.successorAt){p.commander=units.slice().sort((a,b)=>b.hp-a.hp||a.i-b.i)[0];p.commander.commander=true;p.successorAt=Infinity;send('succession',p.commander);}
   if(now<p.holdUntil){p.state='regroup';p.target=null;p.decoy=null;return}
   p.regroupPoint=null;
   if(p.target&&(!valid(units[0],p.target)||dist(p.engageOrigin,p.target)>cfg.leash||now-p.engageAt>=cfg.pursuitSeconds)){
    p.target=null;p.engageAt=-Infinity;p.decoy=null;p.holdUntil=now+cfg.recovery;p.state='regroup';return
   }
   const center=centroid(p),opponents=wolves.filter(w=>w.packId!==p.id&&w.exposed&&alive(w));
   const w=p.commander||units[0];
   let best=null,bestScore=12;
   for(const t of [...heroes,...opponents]){
    const n=score(p,w,t,heroes,center)+(t===p.target&&now<p.markUntil?32:0)+(t===attacked?95:0);
    if(n>bestScore){bestScore=n;best=t}
   }
   if(!best&&p.target){p.target=null;p.engageAt=-Infinity;p.decoy=null;p.holdUntil=now+cfg.recovery;p.state='regroup';return}
   if(!best){p.target=null;p.engageAt=-Infinity;p.decoy=null;p.state='patrol';const roam=p.lair.roam;
    if(roam?.length&&p.roamIndex<roam.length-1&&now>=p.dwellAt&&dist(center,p.anchor)<80){p.anchor=roam[++p.roamIndex];p.dwellAt=now+4;}
    return}
   if(best!==p.target){
    const start=!p.target||!Number.isFinite(p.engageAt);p.target=best;if(start){p.engageAt=now;p.engageOrigin={...center};}
    p.state='observe';p.observeUntil=now+(attacked===best ? .3 : p.cautious ? 1.1 : .65);send('notice',w,{target:best});
   }
   if(attacked===best)p.retaliateUntil=now+4;
   if(p.decoy&&(!alive(p.decoy.hunter)||!alive(p.decoy.owner)||!valid(w,p.decoy.owner)||p.decoy.until<=now||p.decoy.pet.nightPanic!==p.decoy.panic))p.decoy=null;
   if(!p.decoy&&now>=p.decoyReady&&now>=p.observeUntil&&units.length>=3&&api.decoys){
    for(const a of api.decoys(p)||[]){
     if(!a?.pet||a.pet.nightPanic!==a||a.until<=now||a.packId!==p.id||a.owner!==best||!valid(w,a.owner)||dist(a.owner,a.pet)>110)continue;
     const hunter=units.filter(u=>!u.leader&&!u.commander&&!u.windup&&u.stage>=2&&dist(u,a.pet)>=34&&dist(u,a.pet)<=105&&api.decoyLegal?.(u,a.pet,a.owner)!==false).sort((x,y)=>dist(x,a.pet)-dist(y,a.pet)||x.i-y.i)[0];
     if(!hunter)continue;
     p.decoy={hunter,pet:a.pet,owner:a.owner,panic:a,until:Math.min(a.until,now+cfg.decoySeconds)};p.decoyReady=now+cfg.petPanicCooldown;
     send('decoy',hunter,{owner:a.owner,pet:a.pet,until:p.decoy.until});break;
    }
   }
   if(p.commander?.leader){
    const leader=p.commander;
    if(leader.hp/leader.max<cfg.withdrawHP&&now>=p.protectReady){
     p.target=null;p.engageAt=-Infinity;p.decoy=null;p.holdUntil=now+3.2;p.protectReady=now+14;p.state='regroup';
     p.regroupPoint=point(center,120,Math.atan2(p.lair.patrol.y-center.y,p.lair.patrol.x-center.x));
     for(const ally of units){ally.windup=null;ally.howlUntil=0}send('protect',leader);return
    }
    if(now>=p.observeUntil){mark(p,leader,best,now);if(units.length>=3)howl(p,leader,now)}
   }
   p.state=now<p.observeUntil?'observe':best.kind==='nightWolf'?'territory':dist(center,best)>145&&now>=p.retaliateUntil?'stalk':'encircle';
  }
  function windup(w,t,kind,now,p){
   const leap=kind==='leap',heavy=kind==='heavy',dur=leap?.83:heavy?.67:.55,reach=w.bodyRadius+(api.bodyRadius?.(t)||t.bodyRadius||18)+7,range=Math.max(leap?60:heavy?49:43,reach);
   w.windup={target:t,kind,at:now+dur,started:now,range,damage:Math.round((leap?cfg.leapDamage:heavy?cfg.heavyDamage:w.leader?cfg.leaderDamage:cfg.hunterDamage)*(1+(w.nightScale-1)*.65)*(!w.leader&&p.commander?.leader&&alive(p.commander)&&now<p.markUntil&&t===p.target?1.13:1))};
   w.readyAt=now+(leap?2.45:heavy?2.25:1.46+(w.i%3)*.11);
   if(leap)w.leapAt=now+cfg.leapCooldown;if(heavy)w.heavyAt=now+cfg.heavyCooldown;
   pose(w,leap?'Gallop_Jump':'Attack',now,true);send('telegraph',w,{target:t,kind,at:w.windup.at,radius:range});
  }
  function moveWolf(p,w,now,dt){
   if(!alive(w)){
    if(w.fallen===null){w.fallen=now;w.windup=null;w.howlUntil=0;pose(w,'Death',now,true);send('death',w)}
    if(now-w.fallen>=1.45)w.exposed=false;return
   }
   if(!w.exposed){if(p.state==='withdraw'||now<w.enterAt||wolves.some(v=>v!==w&&v.exposed&&alive(v)&&dist(w,v)<w.bodyRadius+v.bodyRadius+1)||api.canSpawn?.(w)===false)return;w.exposed=true;send('emerge',w)}
   if(p.state==='withdraw'){
    w.mode='withdraw';w.windup=null;w.howlUntil=0;
    if(w.stage>0&&dist(w,p.lair.gate)>22&&w.returnStage!==1){go(w,p.lair.gate,cfg.returnSpeed,dt,now,'Gallop');return}
    w.returnStage=1;
    if(dist(w,w.home)>6)go(w,w.home,cfg.returnSpeed,dt,now,'Gallop');
    else {w.exposed=false;w.returned=true;pose(w,'Idle',now);send('return',w)}
    return
   }
   if(w.returned)return;
   if(w.stage<2&&p.target&&w.agg>now)w.stage=2;
   if(w.stage<2){w.mode='emerge';const goal=safeGoal(w,w.stage===0?point(p.lair.gate,w.i*7,p.id?Math.PI/2:-Math.PI/2):point(p.lair.patrol,w.i*14,(p.id?Math.PI:0)+w.i*TAU/5));
    if(dist(w,goal)<15){w.stage++;w.navPath=null}else go(w,goal,cfg.speed,dt,now,'Walk');return;}
   const target=p.target,t=valid(w,target)?target:null,speed=cfg.speed*(now<p.boostUntil?cfg.boost:1);
   if(w.windup){
    const a=w.windup;
    if(!valid(w,a.target)||p.state==='regroup'){w.windup=null;pose(w,'Idle',now);return}
    w.angle=Math.atan2(a.target.y-w.y,a.target.x-w.x);
    if(a.kind==='leap'&&now>=a.started+.28&&now<a.at&&dist(w,a.target)>34){const dx=dist(w,a.target),g=point(a.target,32,Math.atan2(w.y-a.target.y,w.x-a.target.x));go(w,g,Math.min(speed*2.6,(dx-32)/dt),dt,now,'Gallop_Jump')}
    if(now<a.at)return;
    w.windup=null;
    if(dist(w,a.target)<=a.range&&api.canHit?.(w,a.target)!==false&&valid(w,a.target)){
     const hit=api.hit?.(w,a.target,a.damage,a.kind);
     if(hit!==false)send('impact',w,{target:a.target,kind:a.kind,damage:a.damage});
    }else send('miss',w,{target:a.target,kind:a.kind});
    return
   }
   if(w.howlUntil>now){w.moving=false;return}
   const chase=p.decoy;
   if(chase?.hunter===w&&chase.until>now&&chase.pet.nightPanic===chase.panic&&valid(w,chase.owner)&&dist(chase.owner,chase.pet)<=110&&api.decoyLegal?.(w,chase.pet,chase.owner)!==false){
    w.mode='decoy';const d=dist(w,chase.pet);
    if(d>29)go(w,point(chase.pet,26,Math.atan2(w.y-chase.pet.y,w.x-chase.pet.x)),speed,dt,now,'Gallop');else{p.decoy=null;pose(w,'Idle_2_HeadLow',now)}return;
   }
   if(!t||p.state==='regroup'||p.state==='patrol'){
    w.mode=p.state;
    const angle=(p.id?Math.PI:0)+w.i*TAU/5,center=p.state==='regroup'&&p.regroupPoint?p.regroupPoint:p.anchor;
    const g=point(center,p.state==='regroup'?(w===p.commander?16:49):66+12*Math.sin(now*.12+w.i),angle+Math.sin(now*.052+w.i)*.4);
    if(dist(w,g)>16)go(w,g,p.state==='regroup'?cfg.returnSpeed:cfg.stalkSpeed,dt,now,'Walk');else pose(w,p.state==='regroup'?'Idle_2_HeadLow':'Idle',now);
    return
   }
   w.mode=p.state;
   const d=dist(w,t),head=Math.atan2(t.y-w.y,t.x-w.x),contact=w.bodyRadius+(api.bodyRadius?.(t)||t.bodyRadius||18)+3;
   if(p.state!=='observe'&&now>=w.readyAt&&api.canHit?.(w,t)!==false){
    if(w.leader&&w===p.commander&&now>=w.leapAt&&d>=Math.max(43,contact)&&d<=145){windup(w,t,'leap',now,p);return}
    if(w.leader&&w===p.commander&&now>=w.heavyAt&&d<=Math.max(47,contact+3)){windup(w,t,'heavy',now,p);return}
    if(d<=Math.max(38,contact+3)){windup(w,t,'bite',now,p);return}
   }
   const fromHome=Math.atan2(t.y-p.anchor.y,t.x-p.anchor.x),angle=fromHome+Math.PI+(w.i===0?0:(w.i%2?1:-1)*Math.ceil(w.i/2)*1.24);
   const radius=p.state==='observe'?87:p.state==='stalk'?Math.max(52,contact+13):contact+3+(w.i%2)*2;
   const g=point(t,radius,angle);
   if(dist(w,g)>9)go(w,g,p.state==='observe'?cfg.stalkSpeed:speed,dt,now,p.state==='observe'?'Walk':'Gallop');
   else if(p.state!=='observe'&&d>contact+3)go(w,point(t,contact,Math.atan2(w.y-t.y,w.x-t.x)),speed,dt,now,'Gallop');else{w.angle=head;pose(w,'Idle_2_HeadLow',now);}
  }
  function step(now,dt,heroes=[],enabled=true){
   if(!enabled){if(!turnedOff)clear();return}
   if(!Number.isFinite(now)||!Number.isFinite(dt)||dt<=0)return;
   if(now+1e-6<last)clear();turnedOff=false;last=now;
   const cycle=Math.floor(now/cfg.cycle),phase=now-cycle*cfg.cycle;
   if(phase>=cfg.warningAt&&phase<cfg.dawnAt&&warned!==cycle){warned=cycle;for(let i=0;i<cfg.lairs.length;i++)send('warning',{id:'lair-'+i,packId:i,...cfg.lairs[i].home},{cycle});}
   if(phase>=cfg.startAt&&phase<cfg.dawnAt&&night!==cycle){for(const p of packs)pMemory[p.id]={leaderDown:p.leaderDown};wolves.length=0;packs.length=0;night=cycle;for(let i=0;i<cfg.lairs.length;i++)makePack(i,now)}
   if(!packs.length)return;
   for(const p of packs){
    if(phase<cfg.startAt||phase>=cfg.dawnAt){if(p.state!=='withdraw'){p.state='withdraw';p.target=null;p.decoy=null;send('dawn',p.commander||p.wolves[0]);}}
    if(p.state==='emerge'&&(p.wolves.every(w=>!alive(w)||w.stage>=2)||now-p.startedAt>12&&p.wolves.filter(w=>alive(w)&&w.stage>=2).length>=3)){p.state='patrol';p.nextDecision=now;}
    if(now>=p.nextDecision){p.nextDecision=now+.24+p.id*.045;decide(p,now,heroes)}
    for(const w of p.wolves)moveWolf(p,w,now,dt);
   }
  }
  return Object.freeze({step,reset:clear,wolves,packs,config:cfg});
 }
 return Object.freeze({DEFAULTS,LAIRS,dryFootprint,drySegment,petReaction,createNightHunt})
});
