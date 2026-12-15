'use strict';
(function(root){
const LIMIT=88, LANES=[-32,0,32], N=89, GRID=2, ROLES=['KIBA','TAKUMI','ONI','RONIN','YUKI'];
const ROLE={KIBA:{hp:170,speed:8,range:3.6,dmg:29},TAKUMI:{hp:155,speed:7.6,range:5.6,dmg:24},ONI:{hp:240,speed:6.7,range:3.8,dmg:25},RONIN:{hp:165,speed:9.6,range:3.8,dmg:39},YUKI:{hp:150,speed:8.1,range:6.7,dmg:22}};
const COST={fence:15,wall:35,gun:80,wave:40,repair:10};
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function createGrid(blocked=()=>false){
 const solid=new Uint8Array(N*N), dynamic=new Uint8Array(N*N), edges=new Uint8Array(N*N);
 const steps=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
 let blockers=[];const dynamicCache=new Int8Array(N*N*8);
 const id=(x,z)=>z*N+x, wx=i=>(i%N)*GRID-LIMIT, wz=i=>Math.floor(i/N)*GRID-LIMIT;
 const world=i=>({x:wx(i),z:wz(i)}), idx=p=>id(Math.max(0,Math.min(N-1,Math.round((p.x+LIMIT)/GRID))),Math.max(0,Math.min(N-1,Math.round((p.z+LIMIT)/GRID))));
 function base(x,z){return Math.abs(x)>=LIMIT||Math.abs(z)>=LIMIT||(Math.abs(z)<4&&!LANES.some(l=>Math.abs(x-l)<3.4))||!!blocked(x,z);}
 for(let i=0;i<solid.length;i++)solid[i]=+base(wx(i),wz(i));
 // A coarse grid can miss a narrow tree or a jutting corner between cell centers.
 // Validate base edges continuously once; invalidate dynamic edges when structures change.
 for(let i=0;i<solid.length;i++)if(!solid[i]){
  const x=i%N,z=Math.floor(i/N);
  steps.forEach(([dx,dz],k)=>{const nx=x+dx,nz=z+dz,j=id(nx,nz);
   if(nx<0||nz<0||nx>=N||nz>=N||solid[j]||dx&&dz&&(solid[id(nx,z)]||solid[id(x,nz)]))return;
   for(let t=1;t<8;t++)if(base(wx(i)+dx*GRID*t/8,wz(i)+dz*GRID*t/8))return;
   edges[i]|=1<<k;
  });
 }
 function setStructures(s){dynamic.fill(0);dynamicCache.fill(0);blockers=s.filter(o=>o.hp>0);for(const o of blockers){const r=o.radius??1.3;const x0=Math.max(0,Math.floor((o.x+LIMIT-r)/GRID)),z0=Math.max(0,Math.floor((o.z+LIMIT-r)/GRID));for(let z=z0;z<N&&z*GRID-LIMIT<=o.z+r;z++)for(let x=x0;x<N&&x*GRID-LIMIT<=o.x+r;x++)if(Math.hypot(x*GRID-LIMIT-o.x,z*GRID-LIMIT-o.z)<r)dynamic[id(x,z)]=1;}}
 const open=i=>!(solid[i]||dynamic[i]);
 function snap(p,from=false){
  const pass=i=>{if(!open(i))return false;if(!from)return true;
   for(let k=1;k<7;k++){const x=p.x+(wx(i)-p.x)*k/7,z=p.z+(wz(i)-p.z)*k/7;if(base(x,z)||blockers.some(o=>Math.hypot(x-o.x,z-o.z)<(o.radius??1.3)))return false;}
   return true;};
  const j=idx(p);if(pass(j))return j;let dst=Infinity,k=-1;
  for(let i=0;i<solid.length;i++)if(Math.abs(wx(i)-p.x)<=8&&Math.abs(wz(i)-p.z)<=8&&pass(i)){let t=Math.hypot(wx(i)-p.x,wz(i)-p.z);if(t<dst){dst=t;k=i;}}
  return k;
 }
 function dynamicEdge(i,j,k){
  const index=i*8+k,value=dynamicCache[index];if(value)return value===1;
  const x=wx(i),z=wz(i),a=wx(j)-x,b=wz(j)-z,m=a*a+b*b;
  const pass=!blockers.some(o=>{const r=o.radius??1.3;if(Math.abs(x-o.x)>r+GRID||Math.abs(z-o.z)>r+GRID)return false;const t=Math.max(0,Math.min(1,((o.x-x)*a+(o.z-z)*b)/m));return Math.hypot(x+a*t-o.x,z+b*t-o.z)<r;});dynamicCache[index]=pass?1:-1;return pass;
 }
 function route(a,b){
  const start=snap(a,true),end=snap(b);if(start<0||end<0)return [];
  const costs=new Float32Array(N*N).fill(Infinity), from=new Int16Array(N*N).fill(-1), q=[];
  const est=i=>Math.hypot(wx(i)-wx(end),wz(i)-wz(end))/GRID;
  function push(i,f){let j=q.length;q.push([i,f]);while(j){const p=(j-1)>>1;if(q[p][1]<=f)break;q[j]=q[p];j=p;}q[j]=[i,f];}
  function pop(){const top=q[0],last=q.pop();if(q.length){let i=0;while(i*2+1<q.length){let c=i*2+1;if(c+1<q.length&&q[c+1][1]<q[c][1])c++;if(last[1]<=q[c][1])break;q[i]=q[c];i=c;}q[i]=last;}return top;}
  costs[start]=0;push(start,est(start));
  while(q.length){const [i,f]=pop();if(f>costs[i]+est(i)+.0005)continue;if(i===end){const p=[];for(let j=end;j!==start;j=from[j])p.push(world(j));if(d(a,world(start))>.23)p.push(world(start));return p.reverse();}const x=i%N,z=Math.floor(i/N);for(let k=0;k<8;k++){if(!(edges[i]&(1<<k)))continue;const [dx,dz]=steps[k],nx=x+dx,nz=z+dz,j=id(nx,nz);if(!open(j)||dx&&dz&&(!open(id(nx,z))||!open(id(x,nz)))||!dynamicEdge(i,j,k))continue;const g=costs[i]+(dx&&dz?Math.SQRT2:1);if(g+.0001<costs[j]){costs[j]=g;from[j]=i;push(j,g+est(j));}}}
  return [];
 }
 return {base,setStructures,route};
}
function createMatch({blocked,resources=[],chosen='RONIN'}={}){
 const grid=createGrid(blocked), units=[], structures=[], events=[], nodes=resources.map(n=>({...n,hp:3,kind:'resource'}));
 let seq=0, lastAI=0, gold=100, enemyGold=100, time=0, nextWave=30, nextExtra=0, winner=null, selection=null;
 const event=(type,o={})=>events.push({type,...o});
 const put=(o,maxHp)=>({...o,id:++seq,hp:maxHp,maxHp,cd:0,angle:o.team?Math.PI:0,moving:false,attack:0,cast:0,hit:0});
 function fort(team,x,z,kind,rank){const o=put({x,z,team,kind,rank,radius:kind==='core'?2.9:1.55},kind==='core'?1140:rank===0?350:440);structures.push(o);return o;}
 for(let t=0;t<2;t++){const sign=t?1:-1;fort(t,0,sign*76,'core',2);for(const x of LANES){const z=sign*26;const tower=fort(t,x,z,'tower',x===0?0:1);for(const dx of [-4,-2,0,2,4]){const f=put({team:t,x:x+dx,z:z-sign*4,kind:'fence',radius:1.05,ready:0,protects:tower.id,initial:true},110);structures.push(f);}}}
 function hero(team,role,i,player=false){const p=put({team,kind:'hero',role,i,player,x:player?0:(i-2)*3.2,z:player?-68:(team?67:-67)+(i%2)*2,lane:LANES[i%3],route:[],repath:0,skill:0},ROLE[role].hp);units.push(p);return p;}
 const camps=[{x:-17,z:-15,name:'Голем',at:90,hp:520},{x:17,z:15,name:'Осадный страж',at:360,hp:1050}];
 const player=hero(0,ROLE[chosen]?chosen:'RONIN',2,true);
 for(let t=0;t<2;t++)ROLES.filter(r=>t||r!==player.role).forEach((r,i)=>hero(t,r,i));
 function free(x,z,ignore=null){return !grid.base(x,z)&&!structures.some(o=>o!==ignore&&o.hp>0&&d(o,{x,z})<o.radius)&&!nodes.some(o=>o.hp>0&&d(o,{x,z})<1);}
 function invalidate(){grid.setStructures([...structures,...nodes.map(n=>({...n,radius:1}))]);for(const u of units)u.repath=0;}
 invalidate();
 function move(u,dx,dz,dt,speed){if(u.hp<=0||winner!==null)return;const v=Math.hypot(dx,dz);if(!v){u.moving=false;return;}const x=u.x+dx/v*speed*dt,z=u.z+dz/v*speed*dt,ox=u.x,oz=u.z;if(free(x,u.z))u.x=x;if(free(u.x,z))u.z=z;u.moving=u.x!==ox||u.z!==oz;if(u.moving)u.angle=Math.atan2(dx,dz);}
 function available(o,t){return o.team!==t&&o.hp>0&&(o.kind!=='core'||!structures.some(q=>q.team===o.team&&q.kind==='tower'&&q.hp>0));}
 function closest(p,arr,r,valid){let best=null;for(const o of arr){if(!valid(o))continue;const x=d(o,p);if(x<r){best=o;r=x;}}return best;}
 function deal(source,target,amount,fire=false){
  if(target.hp<=0||winner!==null)return false;
  if(target.kind==='core'&&!available(target,source.team))return false;
  if(target.kind==='tower'&&structures.some(f=>f.protects===target.id&&f.hp>0))amount*=.25;target.hp=Math.max(0,target.hp-amount*(target.guard>time?.59:1));target.hit=.25;event(fire?'fire':'hit',{source,target,amount});
  if(!target.hp){event('destroy',{source,target});
   if(target.team===2){const c=target.camp;c.at=time+150;const t=source.team;if(t===0||t===1){if(t===0)gold=Math.min(999,gold+100);else enemyGold=Math.min(999,enemyGold+100);units.push(put({team:t,kind:'robot',style:'heavy',siege:true,x:target.x,z:target.z,lane:LANES.reduce((a,b)=>Math.abs(b-target.x)<Math.abs(a-target.x)?b:a),route:[],repath:0},650));event('capture',{team:t,name:c.name});}}
   if(target.team===1&&source.team===0){gold=Math.min(999,gold+(target.kind==='hero'?22:target.kind==='tower'?65:5));}
   if(target.kind==='hero'){target.revive=time+10;target.route=[];}else if(target.kind==='core'){winner=source.team;event('end',{winner});}else if(target.kind!=='robot'){invalidate();}
  }
  return true;
 }
 function fire(a,b,amount,ranged=false){a.angle=Math.atan2(b.x-a.x,b.z-a.z);a.attack=.38;return deal(a,b,amount,ranged);}
 function spawn(team){
  const all=units.filter(q=>q.kind==='robot'&&q.hp>0), active=all.filter(q=>q.team===team).length;
  const count=Math.min(5,20-active,40-all.length);if(count<=0)return false;
  for(let i=0;i<count;i++)units.push(put({team,kind:'robot',style:i===4?'heavy':i===3?'ranged':'melee',x:(i-2)*1.2,z:team?64:-64,lane:LANES[(i+Math.floor(time/30))%3],route:[],repath:0},i===4?125:82));
  event('wave',{team});return true;
 }
 function extra(){if(player.hp<=0||winner!==null||time<nextExtra||gold<COST.wave||!spawn(0))return false;gold-=COST.wave;nextExtra=time+30;return true;}
 function site(a){return {x:Math.round((a.x+Math.sin(a.angle)*3.2)/2)*2,z:Math.round((a.z+Math.cos(a.angle)*3.2)/2)*2};}
 function canBuild(kind,p,a=player,remote=false){return ['fence','wall','gun'].includes(kind)&&a.hp>0&&winner===null&&(remote?p.z< -5:d(a,p)<=4.6)&&Math.abs(p.z)<74&&Math.abs(p.z)>5&&free(p.x,p.z)&&structures.filter(q=>q.team===a.team&&!q.initial&&['fence','wall','gun'].includes(q.kind)&&q.hp>0).length<10&&!structures.some(q=>q.hp>0&&d(q,p)<q.radius+1.2)&&!units.some(q=>q.hp>0&&d(q,p)<1.35)&&(a.team?enemyGold:gold)>=COST[kind];}
 function build(kind,p=site(player),a=player,remote=false){if(!canBuild(kind,p,a,remote))return false;if(a.team)enemyGold-=COST[kind];else gold-=COST[kind];const o=put({...p,team:a.team,kind,radius:1.18,ready:time+(kind==='gun'?4:2.5)*(a.role==='TAKUMI'?.63:1)},kind==='gun'?290:kind==='wall'?270:140);structures.push(o);invalidate();event('build',{source:a,target:o});return o;}
 function repair(a=player){const q=closest(a,structures,4.5,o=>o.team===a.team&&o.hp>0&&o.hp<o.maxHp);if(!q||a.hp<=0||winner!==null||(!a.team?gold:enemyGold)<COST.repair)return false;if(a.team)enemyGold-=COST.repair;else gold-=COST.repair;q.hp=Math.min(q.maxHp,q.hp+(a.role==='TAKUMI'?135:75));event('repair',{source:a,target:q});return true;}
 function interact(){if(player.hp<=0||winner!==null)return false;if(repair())return true;let q=closest(player,nodes,4.3,o=>o.hp>0);if(!q||time<player.cd)return false;player.cd=time+.33;player.attack=.38;q.hp--;event(q.hp?'hit':'destroy',{source:player,target:q});if(!q.hp){gold=Math.min(999,gold+(player.role==='KIBA'?34:22));q.revive=time+90;invalidate();}return true;}
 function attack(a=player){if(a.hp<=0||winner!==null||a.cd>time)return false;const r=ROLE[a.role],enemy=o=>available(o,a.team), q=closest(a,units,r.range,enemy)||closest(a,structures,r.range+3,o=>enemy(o)&&d(a,o)<r.range+Math.max(.4,o.radius*.77));if(!q)return false;a.cd=time+(a.player?.42:.86);return fire(a,q,r.dmg*(a.player?1+(dev.level-1)*.025+(a.devCombo||0)*.15:1),r.range>5);}
 function ability(a=player){if(a.hp<=0||winner!==null||a.skill>time)return false;const foes=[...units,...structures].filter(q=>available(q,a.team)&&d(a,q)<(a.role==='YUKI'?7:5));const allies=units.filter(q=>q.team===a.team&&q.hp>0&&d(a,q)<8);a.skill=time+15;a.cast=.62;event('cast',{source:a,role:a.role});
  if(a.role==='KIBA'){if(a.team)enemyGold=Math.min(999,enemyGold+22);else gold=Math.min(999,gold+22);for(const o of foes)deal(a,o,28);}
  if(a.role==='TAKUMI'){for(const o of structures.filter(o=>o.hp>0&&o.team===a.team&&d(a,o)<9))o.hp=Math.min(o.maxHp,o.hp+65);for(const o of foes)deal(a,o,22,true);}
  if(a.role==='ONI')for(const o of allies){o.guard=time+5;o.hp=Math.min(o.maxHp,o.hp+35);}
  if(a.role==='RONIN')for(const o of foes)deal(a,o,78);
  if(a.role==='YUKI')for(const o of allies){o.hp=Math.min(o.maxHp,o.hp+55);o.boon=time+7;}
  return true;
 }
 function role(r){if(!ROLE[r]||r===player.role||winner!==null)return false;const ally=units.find(q=>q.team===0&&!q.player&&q.role===r);if(!ally)return false;const old=player.role;for(const [o,k] of [[player,r],[ally,old]]){const f=o.hp/o.maxHp;o.role=k;o.maxHp=ROLE[k].hp;o.hp=Math.ceil(f*o.maxHp);o.skill=time+3;event('role',{target:o});}return true;}
 function navigate(u,target,dt){
  if(!target)return;const dist=d(u,target), speed=u.kind==='hero'?ROLE[u.role].speed*.65:u.style==='heavy'?3.2:4.25;
  if(u.repath<=time){let goal=target;
   if(u.team?u.z>5&&target.z<-5:u.z<-5&&target.z>5){const lane=u.lane;goal={x:lane,z:u.team?-6:6};}
   u.route=grid.route(u,goal);u.repath=time+1.4+(u.id%9)*.14;
  }
  while(u.route.length&&d(u,u.route[0])<.24)u.route.shift();
  const q=u.route[0]||target, len=d(u,q), v=Math.min(speed*dt,len), dx=q.x-u.x,dz=q.z-u.z;
  if(len>.001&&free(u.x+v*dx/len,u.z+v*dz/len)){u.x+=v*dx/len;u.z+=v*dz/len;u.angle=Math.atan2(dx,dz);u.moving=true;}else u.moving=false;
  if(!u.moving&&dist>1.3&&u.route.length&&!free(q.x,q.z))u.repath=time;

 }
 function ai(dt){
  for(const a of units){if(a.hp<=0||a.player)continue;
   if(a.team===2){const q=closest(a,units,5,o=>o.team!==2&&o.hp>0);if(q&&a.cd<=time){a.cd=time+1.4;fire(a,q,42);}continue;}
   const r=a.kind==='hero'?ROLE[a.role].range:a.style==='ranged'?5.6:a.style==='heavy'?3.5:2.7;
   const enemy=o=>available(o,a.team);
   let strike=closest(a,units,r,enemy)||closest(a,structures,r+3,o=>enemy(o)&&d(a,o)<Math.max(r+o.radius*.77,o.radius+.6));
   if(strike){a.moving=false;if(a.cd<=time){a.cd=time+(a.kind==='hero'?.9:a.style==='heavy'?1.25:.86);fire(a,strike,(a.kind==='hero'?ROLE[a.role].dmg:a.siege?95:a.style==='heavy'?31:14)*(a.boon>time?1.35:1),r>5);}
    if(a.kind==='hero'&&a.skill<=time&&((a.role==='ONI'||a.role==='YUKI')?a.hp<a.maxHp*.66:d(a,strike)<5))ability(a);
    continue;}
   if(a.kind==='hero'){
    if(a.role==='TAKUMI'&&a.cd<=time&&repair(a)){a.cd=time+3;continue;}
    if(a.hp<a.maxHp*.25&&a.retreat!==true){a.retreat=true;a.repath=0;}
    if(a.hp>a.maxHp*.7)a.retreat=false;
    if(a.retreat){const home={x:(a.i-2)*3,z:a.team?64:-64};if(d(a,home)<6){a.hp=Math.min(a.maxHp,a.hp+dt*18);a.moving=false;}else navigate(a,home,dt);continue;}
   }
   if(a.command){if(d(a,a.command)>1.5){navigate(a,a.command,dt);continue;}if(a.command.mode==='hold'){a.moving=false;continue;}a.command=null;}
   const threats=closest(a,units,a.kind==='hero'?10:4,enemy);
   const q=threats||closest(a,structures,Infinity,o=>enemy(o)&&(['tower','core'].includes(o.kind)||o.initial));
   navigate(a,q,dt);
  }
  for(const a of structures)if(a.hp>0&&a.cd<=time&&(a.kind==='tower'||a.kind==='gun'&&time>=a.ready)){
   const q=closest(a,units,a.kind==='gun'?13:12,o=>available(o,a.team));if(q){a.cd=time+1.05;fire(a,q,a.kind==='gun'?31:24,true);}
  }
 }
 let dev={level:1,god:false,cd:false,bots:false};function devSet(n){dev.level=Math.max(1,Math.min(100,+n||1));player.maxHp=ROLE[player.role].hp+(dev.level-1)*22;player.hp=player.maxHp;}function devAction(k){if(k==='gold'){gold=999;return}if(k==='heal'){player.hp=player.maxHp;return}if(k==='block'){player.devBlock=time+3;return}if(dev.cd){player.cd=0;player.skill=0}if(k==='ult')ability();else if(k==='dash'){move(player,Math.sin(player.angle),Math.cos(player.angle),.2,18)}else {player.devCombo=+k;attack()}}function step(dt,input={}){if(dev.god)player.hp=player.maxHp;if(dev.cd){player.cd=0;player.skill=0;}
  if(winner!==null)return;dt=Math.min(.1,Math.max(0,dt));time+=dt;gold=Math.min(999,gold+.95*dt);enemyGold=Math.min(999,enemyGold+.75*dt);
  for(const c of camps)if(time>=c.at&&!units.some(u=>u.camp===c&&u.hp>0)){units.push(put({team:2,kind:'robot',style:'heavy',camp:c,x:c.x,z:c.z,route:[],repath:0},c.hp));event('camp',{name:c.name});}
  while(time+1e-7>=nextWave){spawn(0);spawn(1);nextWave+=30;}
  for(const a of units){for(const k of ['attack','cast','hit'])a[k]=Math.max(0,a[k]-dt);if(a.kind==='hero'&&!a.hp&&time>=a.revive){a.hp=a.maxHp;a.x=a.player?0:(a.i-2)*3.2;a.z=a.team?67:-68;a.retreat=false;a.repath=0;event('respawn',{target:a});}}
  for(const n of nodes)if(!n.hp&&time>=n.revive){n.hp=3;invalidate();event('respawn',{target:n});}
  move(player,input.x||0,input.z||0,dt,ROLE[player.role].speed);if(input.attack)attack();
  lastAI+=dt;if(lastAI>=.099){if(!dev.bots)ai(lastAI);lastAI=0;for(let i=units.length-1;i>=0;i--)if(units[i].kind==='robot'&&!units[i].hp)units.splice(i,1);}
 }
 function order(ids,p,mode='move'){if(!Number.isFinite(p.x)||!Number.isFinite(p.z))return 0;let n=0;for(const u of units)if(ids.includes(u.id)&&u.team===0&&!u.player&&u.hp>0){u.command={x:Math.max(-84,Math.min(84,p.x+(n%3-1)*2)),z:Math.max(-84,Math.min(84,p.z+Math.floor(n/3)*2)),mode};u.repath=0;n++;}return n;}
 function manualFire(a){if(!a||a.team!==0||a.hp<=0||a.cd>time||a.ready>time)return false;const q=closest(a,units,22,o=>available(o,0));if(!q)return false;a.cd=time+.65;return fire(a,q,48,true);}
 return {order,manualFire,dev,devSet,devAction,units,structures,nodes,player,grid,free,step,attack,ability,interact,repair,build,canBuild,preview:()=>site(player),extra,role,drain:()=>events.splice(0),get gold(){return gold;},get nextWave(){return nextWave;},get time(){return time;},get winner(){return winner;},get nextExtra(){return nextExtra;},get selection(){return selection;},set selection(q){selection=q;}};
}
const api={createMatch,createGrid,ROLE,ROLES,COST,LANES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EVO_MATCH=api;
})(globalThis);
