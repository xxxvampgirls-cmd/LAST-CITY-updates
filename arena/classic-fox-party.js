/* LAST CITY Classic's cosmetic fox companions. World unit coordinates, seconds.
 * walkable(x,y,hero) tests terrain/structures. route(from,to,hero) may return
 * a bridge-aware waypoint array. home(hero) may return a legal team rally point.
 * update() takes the same roster on each tick (hero id remains stable on swaps);
 * outcome may be {winnerTeam}. reset() starts a new match. No gameplay side effects.
 */
(function(root, factory) {
  if(typeof module==='object'&&module.exports)module.exports=factory(()=>require('./classic-fox-pose.js'),()=>require('./classic-companion-social.js'));
  else root.ClassicFoxParty=factory(()=>root.ClassicFoxPose,()=>root.ClassicCompanionSocial);
})(globalThis, function(getPose,getSocial){
  'use strict';
  const TAU=Math.PI*2, clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const rot=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const polar=(p,a,d)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
  const ROLE={
    'Танк':[56,34], 'Защитник':[56,35], 'Стрелок':[46,32], 'Маг':[48,43],
    'Убийца':[28,46], 'Боец':[38,39], 'Поддержка':[58,34], 'Лесник':[27,44]
  };
  const STEER=[0,.26,-.26,.66,-.66,1.12,-1.12];
  const REST=new Set(['sit','lie','sleep','groom','scratch','yawn','stretch','play-bow','ear-twitch']);
  function mix(n){n=Math.imul((n^(n>>>16))>>>0,0x45d9f3b);n=Math.imul((n^(n>>>16))>>>0,0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
  function idNumber(id){if(Number.isFinite(id))return id|0;let a=0;for(const c of String(id))a=Math.imul(a,31)+c.charCodeAt(0)|0;return a}
  function create({walkable=()=>true,route,home,canStep,detour,shelter,scout,seed=741}={}){
    const foxes=[],byId=new Map(),social=getSocial()?.create({clear,seed});
    let now=0,budget=0;
    function legal(p,h){return point(p)&&walkable(p.x,p.y,h)}
    function clear(a,b,h){
      const n=Math.max(1,Math.ceil(dist(a,b)/8)), dx=(b.x-a.x)/n,dy=(b.y-a.y)/n;
      for(let j=1;j<=n;j++){const x=a.x+dx*j,y=a.y+dy*j;if(!walkable(x,y,h)||(canStep&&!canStep(a,{x,y},h)))return false;}
      return true;
    }
    function place(p,h,from){
      const choose=q=>legal(q,h)&&(!from||clear(from,q,h));
      if(choose(p))return p;
      for(const radius of [12,25,43]){
        for(let i=0;i<8;i++){
          const q=polar(p,i*TAU/8,radius);
          if(choose(q))return q;
        }
      }
      return null;
    }
    function profile(h,id){
      const k=idNumber(id), f=mix(k+seed),r=ROLE[h.role]||ROLE['Боец'];
      if(h.species==='cat')return {name:'Пельмешек/'+id,behind:31+f*8,side:(k%2?1:-1)*(37+f*8),curiosity:17+f*6,offset:f*TAU};
      if(h.species==='buran')return {name:'Буран/'+id,behind:40+f*7,side:(k%2?1:-1)*(35+f*6),curiosity:12+f*5,offset:f*TAU};
      if(h.species==='oreshek')return {name:'Орешек/'+id,behind:31+f*7,side:(k%2?1:-1)*(38+f*6),curiosity:16+f*6,offset:f*TAU};
      if(h.species==='persik')return {name:'Персик/'+id,behind:36+f*6,side:(k%2?1:-1)*(32+f*5),curiosity:10+f*4,offset:f*TAU};
      if(h.species==='hohotala')return {name:'Хохотала/'+id,behind:34+f*6,side:(k%2?1:-1)*(31+f*5),curiosity:9+f*4,offset:f*TAU};
      if(h.species==='volchok')return {name:'Волчок/'+id,behind:32+f*6,side:(k%2?1:-1)*(30+f*5),curiosity:8+f*4,offset:f*TAU};
      if(h.species==='pushinka')return {name:'Пушинка/'+id,behind:34+f*6,side:(k%2?1:-1)*(32+f*5),curiosity:9+f*4,offset:f*TAU};
      if(h.species==='polosatik')return {name:'Полосатик/'+id,behind:34+f*8,side:(k%2?1:-1)*(37+f*6),curiosity:14+f*6,offset:f*TAU};
      if(h.species==='tigritsa')return {name:'Тигрица/'+id,behind:37+f*7,side:(k%2?1:-1)*(36+f*8),curiosity:11+f*6,offset:f*TAU};
      if(h.species==='shustrik')return {name:'Шустрик/'+id,behind:34+f*7,side:(k%2?1:-1)*(39+f*7),curiosity:14+f*7,offset:f*TAU};
      if(h.species==='smile')return {name:'Улыбашка/'+id,behind:38+f*6,side:(k%2?1:-1)*(32+f*6),curiosity:10+f*5,offset:f*TAU};
      if(h.species==='polar')return {name:'Умка/'+id,behind:43+f*6,side:(k%2?1:-1)*(33+f*6),curiosity:9+f*5,offset:f*TAU};
      if(h.species==='panda')return {name:'Пончик/'+id,behind:38+f*6,side:(k%2?1:-1)*(32+f*6),curiosity:5+f*5,offset:f*TAU};
      if(h.species==='owl')return {name:'Лунь/'+id,behind:58+f*8,side:(k%2?1:-1)*(30+f*7),curiosity:2+f*4,offset:f*TAU};
      return {name:(h.role||'Боец')+'/'+String(id),behind:r[0]+f*12,side:(Math.abs(k)%2?1:-1)*(r[1]+f*11),curiosity:5+f*11,offset:f*TAU};
    }
    const shielding=mode=>mode==='combat'||mode==='caution';
    function heading(h,mode){
      // Never use a cursor/lock for an unattended fox: only react to a visible, nearby enemy.
      const threat=mode==='caution'?h.danger:mode==='combat'?(h.target||h.danger):null;
      return point(threat)&&dist(h,threat)>.001?angle(h,threat):Number.isFinite(h.angle)?h.angle:0;
    }
    function anchor(h,f,mode,t){
      const yaw=heading(h,mode),p=f.style;let back=p.behind,right=p.side;
      if(shielding(mode)){
        back=mode==='caution'?back+14:back*.71+12;
        return {x:h.x-Math.cos(yaw)*back-Math.sin(yaw)*right*1.21,y:h.y-Math.sin(yaw)*back+Math.cos(yaw)*right*1.21};
      }
      const sway=Math.sin(t*.85+p.offset)*p.curiosity;
      right+=sway*(f.ownerSpeed<25?1:.28);back+=Math.sin(t*1.15+p.offset)*4;
      return {x:h.x-Math.cos(yaw)*back-Math.sin(yaw)*right,y:h.y-Math.sin(yaw)*back+Math.cos(yaw)*right};
    }
    function make(h,id){
      const style=profile(h,id);
      const f={id:'fox-'+id,ownerId:id,profile:style.name,style,team:h.team,species:h.species||'fox',x:h.x,y:h.y,angle:Number.isFinite(h.angle)?h.angle:0,
        state:'idle',gait:'idle',visible:false,moving:false,speed:0,phase:style.offset/TAU,actionAge:0,
        ownerX:h.x,ownerY:h.y,ownerSpeed:0,ownerAlive:h.alive!==false,nextDecision:now+(style.offset/TAU)*.18,
        nextRoute:now,nextProbe:now,nextMove:now,waypoint:null,goal:null,path:[],pathTo:null,pathCursor:0,trail:[],stuck:0,terminal:false,scout:null,scoutPose:null};
      const p=h.alive===false?(home?.(h)||h):anchor(h,f,'idle',now);
      const spot=(h.alive===false?place(p,h):place(p,h,h))||place(h,h);
      if(spot){f.x=spot.x;f.y=spot.y;f.visible=true;}
      return f;
    }
    function alterState(f,next,dt){if(f.state!==next){f.state=next;f.actionAge=0;}else f.actionAge+=dt}
    function maybeTrail(f,h,dt){
      const d=Math.hypot(h.x-f.ownerX,h.y-f.ownerY);
      if(d>Math.max(140,dt*1250)||f.ownerAlive!==(h.alive!==false)){f.trail.length=0;f.path=[];f.pathCursor=0;f.nextProbe=f.nextMove=f.nextDecision=now;}
      else if(h.alive!==false){
        const end=f.trail.at(-1);
        if(!end||dist(end,h)>23){f.trail.push({x:h.x,y:h.y});if(f.trail.length>40)f.trail.shift();}
      }
      const speed=dt?Math.min(310,d/dt):0;f.ownerSpeed+=(speed-f.ownerSpeed)*Math.min(1,dt*9);
      f.ownerX=h.x;f.ownerY=h.y;f.ownerAlive=h.alive!==false;
    }
    function pickGoal(f,h,heroes){
      const crossing=detour?.(f,h);if(point(crossing))return crossing;
      if(h.alive===false){
        const base=home?.(h);
        if(!point(base))return {x:f.x,y:f.y};
        const a=Math.PI+h.team*Math.PI+f.style.offset*.46;
        return place(polar(base,a,18),h)||place(base,h)||f.goal;
      }
      if(point(h.nightPanicGoal)&&dist(h,h.nightPanicGoal)<=110&&legal(h.nightPanicGoal,h)&&clear(f,h.nightPanicGoal,h))return h.nightPanicGoal;
      if(point(h.nightDefense)&&dist(h,h.nightDefense)<=100){
        const w=h.nightDefense,aim=angle(w,h);
        for(const a of [0,.55,-.55,1.1,-1.1]){
          const q=polar(w,aim+a,Math.max(24,(w.bodyRadius||14)+8));
          if(dist(h,q)<100&&clear(f,q,h)&&clear(h,q,h)&&legal(q,h)&&!crowd(heroes,h,q.x,q.y,20))return q;
        }
      }
      if(f.coinGoal&&legal(f.coinGoal,h)&&clear(f,f.coinGoal,h))return f.coinGoal;
      if(f.scout&&legal(f.scout.goal,h)&&clear(f,f.scout.goal,h))return f.scout.goal;
      if(f.state==='follow'&&!h.danger&&f.ownerSpeed<21&&dist(f,h)<125){
        if(REST.has(f.pose)&&legal(f,h))return {x:f.x,y:f.y};
        if(f.pose==='wander'||f.pose==='sniff'){
          if(f.habitGoalPose!==f.pose){
            const yaw=Number.isFinite(h.angle)?h.angle:0, offset=yaw+f.style.offset*.38+(f.style.side>0?1.2:-1.2);
            const q=polar(f,offset,f.pose==='wander'?32+f.style.curiosity:18);
            f.habitGoal=dist(q,h)<105&&!crowd(heroes,h,q.x,q.y,28)&&clear(f,q,h)?q:{x:f.x,y:f.y};
            f.habitGoalPose=f.pose;
          }
          return f.habitGoal;
        }
      }
      f.habitGoalPose=null;
      const wish=anchor(h,f,f.state,now),sameSide=clear(h,wish,h);
      if(sameSide&&!crowd(heroes,h,wish.x,wish.y,24))return wish;
      const yaw=heading(h,f.state),p=f.style;
      for(const k of [-1,.55,-.55,0]){
        const q={x:h.x-Math.cos(yaw)*Math.max(28,p.behind*.85)-Math.sin(yaw)*p.side*k,
          y:h.y-Math.sin(yaw)*Math.max(28,p.behind*.85)+Math.cos(yaw)*p.side*k};
        if(legal(q,h)&&clear(h,q,h)&&!crowd(heroes,h,q.x,q.y,24))return q;
      }
      // Tight bridge mouths need the last verified owner breadcrumbs, not a straight line across the river.
      for(let i=f.trail.length-1;i>=0;i--){const q=f.trail[i];if(dist(h,q)>22&&legal(q,h))return q;}
      return place(wish,h,h)||place(h,h)||f.goal;
    }
    function crowd(heroes,h,x,y,r){
      for(const q of heroes)if(q!==h&&q.alive!==false&&(q.x-x)**2+(q.y-y)**2<r*r)return true;
      return false;
    }
    function blockedByBody(f,h,heroes,x,y){
      for(const q of heroes)if(q.alive!==false){
        const r=q===h?19:21,d=(q.x-x)**2+(q.y-y)**2;
        if(d<r*r&&d<=(q.x-f.x)**2+(q.y-f.y)**2)return true;
      }
      for(const q of foxes)if(q!==f&&q.visible&&q.team===f.team){
        const d=(q.x-x)**2+(q.y-y)**2;
        if(d<11*11&&d<=(q.x-f.x)**2+(q.y-f.y)**2)return true;
      }
      return false;
    }
    function destination(f,h){
      const q=f.goal;if(!point(q))return null;
      if(clear(f,q,h)){f.path=[];f.pathCursor=0;return q}
      if(f.path.length){
        while(f.pathCursor<f.path.length&&dist(f,f.path[f.pathCursor])<11)f.pathCursor++;
        const current=f.path[f.pathCursor];
        if(current&&clear(f,current,h)&&f.stuck<.62
           &&(dist(f.pathTo,q)<160||dist(f,current)>26))return current;
        f.path=[];f.pathCursor=0;
      }
      const end=f.trail.length-1;
      for(let i=end;i>=0;i--){
        const trail=f.trail[i];
        if(dist(f,trail)>=15&&dist(q,trail)<dist(f,q)*.98&&dist(f,trail)<240&&clear(f,trail,h))return trail;
      }
      if(budget&&route&&now>=f.nextRoute){
        budget--;f.nextRoute=now+.63+f.style.offset*.055;
        const candidate=route({x:f.x,y:f.y},q,h);
        if(Array.isArray(candidate)&&candidate.length){
          f.path=candidate.slice(0,128).filter(point);f.pathTo=q;f.pathCursor=0;
          while(f.pathCursor<f.path.length&&dist(f,f.path[f.pathCursor])<11)f.pathCursor++;
          const first=f.path[f.pathCursor];
          if(first&&clear(f,first,h))return first;
          f.path=[];f.pathCursor=0;
        }
      }
      return q;
    }
    // Oreshek's short independent lookout. Logical position always remains on
    // the same walkable surface; callback offers a verified nearby terrain ledge.
    function endScout(f){f.scout=null;f.scoutPose=null;f.nextScout=now+12+f.style.offset;f.goal=f.waypoint=null;f.path=[];f.pathCursor=0;f.nextDecision=f.nextProbe=now;}
    function scoutStep(f,h,heroes,dt,state){
      const safe=f.species==='oreshek'&&h.scoutAllowed&&state==='follow'&&!h.danger&&!h.attacking&&!h.coinGoal&&!h.socialBusy&&f.ownerSpeed<32&&dist(f,h)<110;
      if(!safe){if(f.scout)endScout(f);return;}
      if(f.scout){
        const q=f.scout;
        if(dist(h,q.goal)>100||now>=q.deadline||!legal(q.goal,h)||!clear(f,q.goal,h)||crowd(heroes,h,q.goal.x,q.goal.y,20)){endScout(f);return;}
        if(dist(f,q.goal)<11){
          if(q.goal.raised&&!q.downUntil&&q.lookUntil==null){q.upUntil??=now+.85;if(now<q.upUntil){f.scoutPose='jump';return;}}
          if(q.lookUntil==null){q.lookUntil=now+1.25;q.lookStart=now;q.heading=angle(h,f);f.goal={x:f.x,y:f.y};}
          if(now<q.lookUntil){f.scoutPose='look';f.angle=q.heading+Math.sin((now-q.lookStart)*6)*.55;}
          else if(q.goal.raised&&!q.downUntil){q.downUntil=now+.65;const homeGoal=anchor(h,f,'follow',now);if(legal(homeGoal,h)&&clear(f,homeGoal,h)){q.goal=homeGoal;f.scoutPose='jump';f.goal=homeGoal;f.waypoint=null;f.nextProbe=now;}else endScout(f);}
          else if(!q.downUntil||now>=q.downUntil)endScout(f);
        }else if(q.downUntil){if(now>=q.downUntil)endScout(f);}
        else if(q.goal.raised&&dist(f,q.goal)<28){q.upUntil??=now+.85;f.scoutPose='jump';}else f.scoutPose=null;
        return;
      }
      if(now<(f.nextScout??(f.nextScout=now+7+f.style.offset)))return;
      f.nextScout=now+12+f.style.offset;
      const q=scout?.(f,h,heroes);
      if(!point(q)||dist(f,q)>78||dist(q,h)>100||!legal(q,h)||!clear(f,q,h)||crowd(heroes,h,q.x,q.y,20))return;
      f.scout={goal:q,deadline:now+3.8};f.goal=q;f.waypoint=null;f.nextDecision=f.nextProbe=now;
    }
    function act(f,h,heroes,dt,outcome){
      if(f.species!==(h.species||'fox')){
        f.species=h.species||'fox';f.style=profile(h,f.ownerId);f.profile=f.style.name;
        f.nextDecision=f.nextProbe=now;f.habitGoalPose=null;f.pose=null;f.previousPose=null;
      }
      maybeTrail(f,h,dt);
      if(!f.visible){
        const p=place(anchor(h,f,'idle',now),h,h)||place(h,h);
        if(!p)return;
        f.x=p.x;f.y=p.y;f.visible=true;
      }
      if(!outcome&&shelter?.(f,h,dt)){if(f.scout)endScout(f);return;}
      const winner=outcome?.winnerTeam??(typeof outcome==='number'?outcome:null);
      const terminal=winner!==null||outcome?.finished===true;
      const state=terminal?(winner===h.team&&h.alive!==false?'victory':'idle'):
        h.alive===false?'return':point(h.nightPanicGoal)?'panic':point(h.nightDefense)?'combat':h.attacking?'combat':point(h.danger)?'caution':'follow';
      if((state==='return')!==(f.state==='return')||terminal!==f.terminal||(state==='panic'||f.state==='panic'||shielding(state)||shielding(f.state))&&state!==f.state){
        f.nextProbe=f.nextMove=f.nextDecision=now;f.nextRoute=Math.min(f.nextRoute,now);f.path=[];f.pathCursor=0;
      }
      const coinGoal=state==='follow'&&f.ownerSpeed<26&&point(h.coinGoal)&&!h.coinGoal.claimed?h.coinGoal:null;
      if(f.coinGoal!==coinGoal){
        f.coinGoal=coinGoal;f.nextDecision=f.nextProbe=f.nextMove=now;f.waypoint=null;f.path=[];f.pathCursor=0;
      }
      f.terminal=terminal;
      alterState(f,state,dt);
      scoutStep(f,h,heroes,dt,state);
      if(terminal){f.goal=null;f.moving=false;f.speed=0;f.gait='idle';getPose()?.advance(f,h,dt,now);return;}
      if(!f.goal||now>=f.nextDecision){
        f.goal=pickGoal(f,h,heroes);f.nextDecision=now+.125+f.style.offset*.009;
      }
      if(now>=f.nextProbe){f.waypoint=destination(f,h);f.nextProbe=now+.075+f.style.offset*.004;}
      const q=f.waypoint;
      let advanced=0;
      if(q){
        const distGoal=dist(f,f.goal||q), d=dist(f,q), threshold=f.path.length?8:10;
        if(d>threshold&&now>=f.nextMove){
          const cruise=state==='panic'?205:state==='return'?220:shielding(state)?145:Math.max(84,f.ownerSpeed*.96);
          const lootPace=state==='follow'&&f.coinGoal&&f.goal===f.coinGoal&&!f.coinGoal.claimed?clamp(h.lootPace||1,1,1.32):1;
          const max=clamp((cruise+distGoal*.60)*lootPace,68,318),softStop=clamp((d-threshold)/22,.10,1);
          const wish=Math.min(d-threshold,max*softStop*dt), aim=angle(f,q);
          for(const ratio of [1,.44]){
            for(const offset of STEER){
              const yaw=aim+offset,x=f.x+Math.cos(yaw)*wish*ratio,y=f.y+Math.sin(yaw)*wish*ratio;
              if(wish*ratio<=.002||!clear(f,{x,y},h)||blockedByBody(f,h,heroes,x,y))continue;
              advanced=Math.hypot(f.x-x,f.y-y);f.x=x;f.y=y;f.angle+=clamp(rot(f.angle,yaw),-dt*12,dt*12);break;
            }
            if(advanced)break;
          }
          if(advanced){f.stuck=Math.max(0,f.stuck-dt*2);if(dist(f,q)<threshold+1)f.nextProbe=now;}
          else{f.stuck+=.12;f.nextMove=now+.11+f.style.offset*.006;f.nextProbe=now;}
        }else if(d<=threshold){
          f.stuck=0;
          if(shielding(state)){
            const threat=state==='caution'?h.danger:h.target||h.danger;
            const facing=point(threat)?angle(f,threat):h.angle;
            if(Number.isFinite(facing))f.angle+=clamp(rot(f.angle,facing),-dt*8,dt*8);
          }
        }
      }
      const speed=dt?advanced/dt:0;
      f.speed+=(speed-f.speed)*Math.min(1,dt*16);f.moving=advanced>.022;
      f.gait=f.moving?(f.speed>151?'run':'walk'):'idle';
      f.phase=(f.phase+advanced/(f.gait==='run'?39:27))%1;
      getPose()?.advance(f,h,dt,now);
    }
    return {
      foxes,
      reset(){social?.reset();foxes.length=0;byId.clear();now=0},
      update(dt,heroes,{outcome}={}){
        const step=clamp(Number.isFinite(dt)?dt:0,0,.08);now+=step;budget=2;
        if(!heroes)return foxes;
        for(const h of heroes){
          if(!point(h)||h.id==null)continue;
          let f=byId.get(h.id);
          if(!f){f=make(h,h.id);byId.set(h.id,f);foxes.push(f);}
          act(f,h,heroes,step,outcome);
        }
        social?.update(step,heroes,foxes,outcome);
        return foxes;
      }
    };
  }
  return {create};
});
