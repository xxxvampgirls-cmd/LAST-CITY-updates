// LAST CITY laboratory cosmetic collapse. Simulation has no gameplay side effects.
const H=1/60;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const v=(a)=>Array.from(a);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const side=(a,b)=>a[0]*b[0]+a[2]*b[2];
const hash=(s)=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// Center-ground sample, exact yaw/pitch/roll vertical box projection.
function floorFor(p,ground){const [w,h,d]=p.bounds,[rx,,rz]=p.rotation,c=Math.cos(rx);return ground(p.position[0],p.position[2])+Math.max(.018,(Math.abs(c*Math.sin(rz))*w+Math.abs(c*Math.cos(rz))*h+Math.abs(Math.sin(rx))*d)*.5);}
export class Destruction {
  constructor({parts,mode='adaptive',maxBodies=48,ground=()=>0,maxPairs=180,gravity=9.81}){
    if(!Array.isArray(parts)||!parts.length||!['adaptive','full'].includes(mode)||!Number.isInteger(maxBodies)||maxBodies<1)throw Error('invalid destruction configuration');
    this.def=parts.map(p=>({...p,id:String(p.id),center:v(p.center),bounds:v(p.bounds),supports:(p.supports||[]).map(String)}));
    this.mode=mode;this.maxBodies=maxBodies;this.ground=ground;this.maxPairs=maxPairs;this.gravity=gravity;
    const ids=new Set(this.def.map(p=>p.id));if(ids.size!==parts.length)throw Error('duplicate part ids');
    for(const p of this.def){if(p.center.length!==3||p.bounds.length!==3||!p.center.every(Number.isFinite)||!p.bounds.every(x=>Number.isFinite(x)&&x>=0)||p.supports.some(x=>!ids.has(x)||x===p.id))throw Error('invalid part '+p.id)}
    this.reset();
  }
  reset(){
    this.parts=this.def.map(p=>({id:p.id,kind:p.kind,anchored:!!p.anchored,supports:p.supports,center:p.center,bounds:p.bounds,status:'fixed',position:v(p.center),rotation:[0,0,0],velocity:[0,0,0],spin:[0,0,0],health:1,age:0,sleep:0}));
    this.byId=new Map(this.parts.map(p=>[p.id,p]));
    this.acc=0;this.steps=0;this.pairs=0;this.lastPairs=0;this.maxActive=0;this.detached=0;
  }
  reachable(){
    let keep=new Set(this.parts.filter(p=>p.anchored&&p.status==='fixed').map(p=>p.id));
    // Authored supports are alternatives; isolated decorative parts must not cause a cascade.
    for(let changed=true;changed;){changed=false;for(const p of this.parts)if(p.status==='fixed'&&!keep.has(p.id)&&(!p.supports.length||p.supports.some(s=>keep.has(s)))){keep.add(p.id);changed=true}}
    return keep;
  }
  _detach(p,point,forced=false){
    if(p.status!=='fixed'||p.anchored)return false;
    const rnd=hash(p.id),dx=p.center[0]-point[0],dz=p.center[2]-point[2],l=Math.hypot(dx,dz);
    const dir=l>.01?[dx/l,dz/l]:[Math.cos(rnd),Math.sin(rnd)];
    const active=this.parts.reduce((s,p)=>s+(p.status==='dynamic'),0);
    const f=forced?1.15:.22;
    p.status=active<this.maxBodies?'dynamic':'culled';p.health=0;p.age=0;p.sleep=0;this.detached++;
    p.velocity=[dir[0]*f,forced?.75:0,dir[1]*f];
    p.spin=[((rnd&255)/255-.5)*3,(((rnd>>>8)&255)/255-.5)*2,(((rnd>>>16)&255)/255-.5)*3];
    if(p.status==='culled'){ // no invisible gameplay collider; cheap settled rubble instead
      p.rotation=[.75,((rnd>>>12)&255)/255*Math.PI,.15];p.position[1]=floorFor(p,this.ground);p.velocity=[0,0,0];p.spin=[0,0,0];
    }
    this.maxActive=Math.max(this.maxActive,active+(p.status==='dynamic'));
    return true;
  }
  hit(id,damage=1,point=null){
    const p=this.byId.get(String(id));if(!p||p.status!=='fixed'||p.anchored||!Number.isFinite(damage)||damage<=0)return {hit:false,detached:[]};
    point=point&&point.length===3&&point.every(Number.isFinite)?point:p.center;
    p.health=Math.max(0,p.health-damage);
    if(p.health>0)return {hit:true,detached:[],health:p.health};
    const detached=[];
    if(this._detach(p,point,true))detached.push(p.id);
    const keep=this.reachable();
    // Lower components fall first. Roof and upper beams remain if any intact support path exists.
    for(const q of this.parts.filter(q=>q.status==='fixed'&&!keep.has(q.id)).sort((a,b)=>a.center[1]-b.center[1]))if(this._detach(q,point))detached.push(q.id);
    return {hit:true,detached,health:0};
  }
  step(dt){
    if(!Number.isFinite(dt)||dt<0)throw Error('invalid dt');
    this.acc+=Math.min(dt,.1);
    while(this.acc+1e-9>=H){this._tick(H);this.acc=Math.max(0,this.acc-H)}
  }
  _tick(dt){
    const moving=this.parts.filter(p=>p.status==='dynamic');this.lastPairs=0;
    for(const p of moving){
      p.age+=dt;p.velocity[1]-=this.gravity*dt;
      for(let i=0;i<3;i++){p.position[i]+=p.velocity[i]*dt;p.rotation[i]+=p.spin[i]*dt;}
      p.velocity[0]*=.997;p.velocity[2]*=.997;p.spin=p.spin.map(x=>x*.995);
      // Conservative rotated box support height. Real terrain sampled per visual chunk.
      const floor=floorFor(p,this.ground);
      if(p.position[1]<floor){p.position[1]=floor;p.velocity[1]=Math.max(0,-p.velocity[1]*.20);p.velocity[0]*=.62;p.velocity[2]*=.62;p.spin=p.spin.map(x=>x*.55);if(Math.hypot(...p.velocity)<.14&&Math.hypot(...p.spin)<.18)p.sleep+=dt;else p.sleep=0;
        if(p.sleep>.3||p.age>5){p.status='settled';p.velocity=[0,0,0];p.spin=[0,0,0]}
      }
      if(p.age>8){p.status='settled';p.position[1]=floor;p.velocity=[0,0,0];p.spin=[0,0,0]}
    }
    // Same narrow-phase rule in both modes. Adaptive uses bounded nearest cell candidates.
    const live=moving.filter(p=>p.status==='dynamic');
    const contacts=(a,b)=>{
      this.lastPairs++;
      const ra=Math.max(.04,Math.min(...a.bounds)*.40),rb=Math.max(.04,Math.min(...b.bounds)*.40);
      const delta=a.position.map((x,i)=>x-b.position[i]);const d=Math.hypot(...delta),r=ra+rb;
      if(d>=r||d<1e-6)return;
      const n=delta.map(x=>x/d),overlap=Math.min(.075,(r-d)*.5);
      const rel=dot(a.velocity.map((x,i)=>x-b.velocity[i]),n);
      for(let q=0;q<3;q++){a.position[q]+=n[q]*overlap;b.position[q]-=n[q]*overlap;if(rel<0){a.velocity[q]-=n[q]*rel*.54;b.velocity[q]+=n[q]*rel*.54}}
    };
    if(this.mode==='full'){
      for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++)contacts(live[i],live[j]);
    }else{
      const cell=1.2;const key=(x,y,z)=>x+','+y+','+z;
      const grid=new Map(),coords=live.map(p=>p.position.map(x=>Math.floor(x/cell)));
      coords.forEach((c,i)=>{const k=key(...c);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i)});
      outer:for(let i=0;i<live.length;i++){const [x,y,z]=coords[i];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(const j of grid.get(key(x+a,y+b,z+c))||[]){if(j>i)contacts(live[i],live[j]);if(this.lastPairs>=this.maxPairs)break outer}}
    }
    this.pairs+=this.lastPairs;this.steps++;
  }
  snapshot(){
    const parts=this.parts.map(({id,kind,status,position,rotation,velocity,health})=>({id,kind,status,position:v(position),rotation:v(rotation),velocity:v(velocity),health}));
    return {parts,stats:{active:parts.filter(p=>p.status==='dynamic').length,settled:parts.filter(p=>p.status==='settled').length,culled:parts.filter(p=>p.status==='culled').length,detached:this.detached,steps:this.steps,pairs:this.pairs,lastPairs:this.lastPairs,maxActive:this.maxActive}};
  }
}
