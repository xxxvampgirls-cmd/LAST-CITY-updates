// Optional experimental crossing state; the original river geometry stays intact.
// All state transitions use gameplay seconds and are authoritative for both banks.
function createBridgeState(crossings){
  const hp=[440,520,400],repairSeconds=25,warningSeconds=2,immuneSeconds=18;
  const bridges=crossings.map((b,id)=>({...b,id,kind:'bridge',team:2,name:'Мост '+(id+1),max:hp[id],hp:hp[id],phase:'open',repair:0,closeAt:0,immuneUntil:0,serial:0,destroyedByTeam:null}));
  const events=[];
  const local=(b,p)=>{const dx=p.x-b.x,dy=p.y-b.y;return {l:dx*b.c+dy*b.s,r:dx*b.s-dy*b.c}};
  const onDeck=(b,p)=>{const q=local(b,p);return Math.abs(q.l)<84&&Math.abs(q.r)<36};
  const isPassable=b=>b.phase==='open'||b.phase==='immune'||b.phase==='closing';
  const available=b=>b.phase==='open'||b.phase==='immune';
  function transition(b,phase,t){
    b.phase=phase;if(phase==='open'||phase==='immune')b.destroyedByTeam=null;b.serial++;events.push({id:b.id,phase,t});
  }
  const canBuild=(b,team)=>b.destroyedByTeam==null||team===1-b.destroyedByTeam;
  const shouldWait=(b,u)=>!!b&&b.destroyedByTeam!=null&&u.team===b.destroyedByTeam&&u.lane===b.id&&!available(b);
  function damage(b,amount,t,team){
    if(!bridges.includes(b)||!Number.isFinite(amount)||amount<=0||!Number.isFinite(t)||t<180||b.phase!=='open'||t<b.immuneUntil)return false;
    if(amount>=b.hp&&bridges.filter(available).length<=1)return false;
    b.hp=Math.max(0,b.hp-amount);
    if(b.hp===0){b.destroyedByTeam=team===0||team===1?team:null;b.closeAt=t+warningSeconds;transition(b,'closing',t);}
    return true;
  }
  function canStep(from,to){
    return !bridges.some(b=>!available(b)&&onDeck(b,to)&&!(b.phase==='closing'&&onDeck(b,from)));
  }
  function step(t,occupants=[],builders=[],dt=0){
    for(const b of bridges){
      if(b.phase==='immune'&&t>=b.immuneUntil)transition(b,'open',t);
      if(b.phase==='closing'&&t>=b.closeAt){
        if(!occupants.some(p=>onDeck(b,p))){
          b.repair=0;b.closedAt=t;b.emergencyRestoration=false;transition(b,'closed',t);
        }else if(t>=b.closeAt+7){
          // If an evacuation gets interrupted, leave the physical deck intact.
          b.hp=Math.ceil(b.max*.25);b.immuneUntil=t+12;transition(b,'open',t);
        }
      }
      if(b.phase!=='closed'&&b.phase!=='repairing')continue;
      // Exceptional hard cap: a contested crossing cannot disappear for the rest of a match.
      if(t>=b.closedAt+100){b.repair=1;b.hp=b.max;b.immuneUntil=t+immuneSeconds;b.emergencyRestoration=true;transition(b,'immune',t);continue;}
      const workers=builders.filter(w=>{
        if(w.bridge!==b.id||w.alive!==true||!canBuild(b,w.team))return false;
        const q=local(b,w);
        return Math.abs(q.l)>=84&&Math.abs(q.l)<=126&&Math.abs(q.r)<=42;
      });
      if(!workers.length||dt<=0)continue;
      if(b.phase==='closed')transition(b,'repairing',t);
      b.repair=Math.min(1,b.repair+dt/repairSeconds);
      if(b.repair>=1){b.hp=b.max;b.immuneUntil=t+immuneSeconds;transition(b,'immune',t)}
    }
  }
  return {bridges,damage,step,canStep,local,onDeck,isPassable,available,canBuild,shouldWait,drain:()=>events.splice(0)};
}

function riverLayout(w){
  const S=w.size;
  const bend=t=>Math.exp(-(((t-.34)/.102)**2));
  const offset=t=>70*(bend(1-t/S)-bend(t/S))+Math.sin(4*Math.PI*t/S)*Math.min(52,S*.026)+Math.sin(10*Math.PI*t/S)*8;
  function stream(t) {const d=offset(t);return {x:t+d,y:t-d};}
  function bank(x,y) {return (x-y-2*offset((x+y)*.5))*Math.SQRT1_2;}
  const bridges=[];
  for (const line of w.paths) {
    for(let k=1;k<line.length;k++) {
      let p=line[k-1],q=line[k],a=bank(p.x,p.y),b=bank(q.x,q.y);
      if(a*b>0)continue;
      const dir=Math.atan2(q.y-p.y,q.x-p.x),c=Math.cos(dir),s=Math.sin(dir);
      for(let j=0;j<12;j++){
        const m={x:(p.x+q.x)*.5,y:(p.y+q.y)*.5};
        if(bank(m.x,m.y)*a>0)p=m;else q=m;
      }
      bridges.push({x:q.x,y:q.y,c,s,dir});
      break;
    }
  }

  const bridgeState=w.bridgeExperiment===true?createBridgeState(bridges):null;
  function blocked(x,y){
    if(Math.abs(x-y)>370)return false;
    const d=Math.abs(bank(x,y));
    if(d>95)return false;
    for(const [i,p] of bridges.entries()){
      const dx=x-p.x,dy=y-p.y,l=Math.abs(dx*p.c+dy*p.s),r=Math.abs(dx*p.s-dy*p.c);
      if(l<84&&r<50)return r>32||(bridgeState&&!bridgeState.isPassable(bridgeState.bridges[i]))||false;
    }
    return d<35;
  }
  return {bank,stream,bridges,blocked,bridgeState};
}
let river=null;
function crossesWater(a,b){
 if(!river)return false;
 const A=a.x-a.y,B=b.x-b.y;
 if(A>370&&B>370||A<-370&&B<-370)return false;
 const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/12);
 for(let j=1;j<=n;j++){const x=a.x+(b.x-a.x)*j/n,y=a.y+(b.y-a.y)*j/n;if(river.blocked(x,y)||(river.bridgeState&&!river.bridgeState.canStep(a,{x,y})))return true;}
 return false
}
