/* Short cosmetic greetings. Never moves a pet or owner, selects targets, or consumes game RNG. */
(function(root){
 'use strict';
 const squared=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 const RESTLESS=new Set(['wander','sniff','sleep','lie']);
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const ease=n=>{let x=Math.max(0,Math.min(1,n));return x*x*(3-2*x)};
 const hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296};
 function create({clear=()=>false,seed=741}={}){
  const owners=new Map(),seen=new Map(),pairs=new Map(),eligible=[];
  let now=0,serial=0,scanAt=0,startAt=3,meeting=null;
  function calm(f,h,r){
   return point(f)&&point(h)&&h.socialVisible===true&&f.visible&&h.alive!==false&&
    !h.socialBusy&&!h.attacking&&!h.danger&&!f.terminal&&!f.moving&&!f.coinGoal&&
    f.state==='follow'&&!RESTLESS.has(f.pose)&&(f.speed||0)<4&&(f.ownerSpeed||0)<9&&squared(f,h)<90**2&&
    (r.x===undefined||(h.x-r.x)**2+(h.y-r.y)**2<.07**2);
  }
  function together(a,b){
   return a!==b&&a.owner.team===b.owner.team&&squared(a.owner,b.owner)<=122**2&&
    squared(a.fox,b.fox)>=14**2&&squared(a.fox,b.fox)<=68**2;
  }
  function walkable(a,b){
   return clear(a.fox,b.fox,a.owner)&&clear(b.fox,a.fox,b.owner);
  }
  function forget(){
   if(!meeting)return;
   meeting.a.fox.social=null;meeting.b.fox.social=null;meeting=null;
  }
  function pose(f,initiator,bit){
   if(f.species==='panda'||f.species==='polar'||f.species==='smile'||f.species==='shustrik'||f.species==='tigritsa'||f.species==='polosatik'||f.species==='buran'||f.species==='oreshek'||f.species==='pushinka'||['volchok','hohotala','persik','rychka','saharok'].includes(f.species))return 'greet';
   if(f.species==='owl')return initiator?'scan':'ear-twitch';
   return initiator||bit?'play-bow':'sniff';
  }
  function remember(a,b,key){
   const r=hash(seed+(a.fox.ownerId|0)*313+(b.fox.ownerId|0)*937+Math.floor(now*.5)*37);
   const first=r<.5?a:b,second=first===a?b:a;
   const span=1.38+r*.24;
   first.fox.social={partner:second.fox.ownerId,pose:pose(first.fox,true,false),angle:angle(first.fox,second.fox),age:0,weight:0};
   second.fox.social={partner:first.fox.ownerId,pose:pose(second.fox,false,r>.81),angle:angle(second.fox,first.fox),age:0,weight:0};
   a.cooldown=now+35+17*r;b.cooldown=now+40+13*r;pairs.set(key,now+80+18*r);
   meeting={a,b,key,start:now,end:now+span,probeAt:now+.34};
   startAt=now+9+4*r;
  }
  function update(dt,heroes,foxes,outcome){
   now+=Math.max(0,Math.min(.08,Number.isFinite(dt)?dt:0));serial++;
   const ended=typeof outcome==='number'||outcome?.winnerTeam!=null||outcome?.finished===true;
   if(ended){forget();return;}
   const scanning=now>=scanAt&&now>=startAt&&!meeting;
   if(scanning){eligible.length=0;scanAt=now+.41;}
   owners.clear();for(const h of heroes)owners.set(h.id,h);
   for(const f of foxes){
    const owner=owners.get(f.ownerId);let r=seen.get(f.ownerId);
    if(!r){r={quietSince:Infinity,cooldown:0};seen.set(f.ownerId,r);}
    r.fox=f;r.owner=owner;r.serial=serial;r.calm=calm(f,owner,r);
    if(!r.calm)r.quietSince=Infinity;else if(r.quietSince===Infinity)r.quietSince=now;
    r.x=owner?.x;r.y=owner?.y;
    if(scanning&&r.calm&&now-r.quietSince>=.68&&r.cooldown<=now)eligible.push(r);
   }
   if(meeting){
    const {a,b,start,end}=meeting;
    if(now>=end||a.serial!==serial||b.serial!==serial||!a.calm||!b.calm||!together(a,b)
       ||now>=meeting.probeAt&&!walkable(a,b)){
      // An aborted greeting still has a cooldown, but need not waste a full minute.
      if(now-start<.34){a.cooldown=b.cooldown=now+18;pairs.set(meeting.key,now+26);}
      forget();return;
    }
    if(now>=meeting.probeAt)meeting.probeAt=now+.34;
    const age=now-start,weight=ease(age/.25)*ease((end-now)/.29);
    a.fox.social.age=age;a.fox.social.weight=weight;b.fox.social.age=Math.max(0,age-.12);b.fox.social.weight=weight;
    return;
   }
   if(!scanning)return;
   // Stable roster order and canonical pair keys; at most one greeting anywhere at once.
   eligible.sort((a,b)=>Number(a.fox.ownerId)-Number(b.fox.ownerId));
   for(let i=0;i<eligible.length;i++)for(let j=i+1;j<eligible.length;j++){
    const a=eligible[i],b=eligible[j],key=a.fox.ownerId+':'+b.fox.ownerId;
    if((pairs.get(key)||0)>now||!together(a,b)||!walkable(a,b))continue;
    remember(a,b,key);return;
   }
  }
  return {update,reset(){forget();owners.clear();seen.clear();pairs.clear();eligible.length=0;now=serial=scanAt=0;startAt=3;}};
 }
 const api=Object.freeze({create});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicCompanionSocial=api;
})(globalThis);
