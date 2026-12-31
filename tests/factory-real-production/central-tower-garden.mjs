// Local existing inner-tower garden composition. PR228 anchor/understory hierarchy
// with PR229 restrained warm/cool ground pigment; no gameplay/height-map changes.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pDist=(q,l)=>{let best=Infinity;for(let j=1;j<l.length;j++){const a=l[j-1],b=l[j],x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((q.x-a.x)*x+(q.y-a.y)*y)/(x*x+y*y||1)));best=Math.min(best,Math.hypot(q.x-a.x-x*t,q.y-a.y-y*t));}return best;};
const original=[[91,-42,'grass',13],[96,-30,'crag',7],[98,-24,'grass',10],[103,-13,'flower',8],[-95,25,'grass',13],[-105,33,'crag',8],[-100,45,'flower',8],[-113,42,'grass',13]];
// Two curved stone-led beds on opposite shoulders: grass around stone,
// flower on the taper. No species, radius, height, or orientation changes.
const target=[[100,-57],[103,-36],[113,-18],[103,1],[-105,20],[-110,29],[-104,51],[-115,60]];
export function planCentralTowerGarden(w,v,layout,{enabled=false}={}){
 const hold=reason=>({ok:false,applied:false,reason,layout,groups:[]});
 if(!enabled)return {ok:true,applied:false,layout,groups:[]};
 if(w.index!==0||w.size!==3000||!v.battleground)return hold('map drift');
 const towers=w.towers.filter(t=>t.rank===2&&t.lane===1);
 if(towers.length!==2||new Set(towers.map(t=>t.team)).size!==2)return hold('inner middle tower drift');
 const out=layout.slice(),groups=[],rows=[],seen=new Set();
 const blockers=[...(w.rocks||[]),...(w.bush||[]),...(w.camps||[]),...(w.bosses||[]),...(w.bases||[]),...(w.towers||[])];
 const safe=(p,r)=>Math.min(p.x,p.y,w.size-p.x,w.size-p.y)>r+20&&Math.abs(v.bank(p.x,p.y))>r+54&&v.land(p.x,p.y)>=0&&!w.paths.some(l=>pDist(p,l)<72+r)&&!w.cross.some(l=>pDist(p,l)<40+r)&&blockers.every(q=>dist(p,q)>r+(q.r||({camp:46,boss:70,tower:44,base:111}[q.kind]||12))+10);
 for(const t of towers){
  if(v.battleground.coverage(t.x,t.y)<.7)return hold('tower terrain drift');
  const road=w.paths[t.lane],k=road.slice(1).reduce((best,b,i)=>{const d=pDist(t,[road[i],b]);return d<best.d?{d,a:road[i],b}:best},{d:Infinity}),len=dist(k.a,k.b),co=(k.b.x-k.a.x)/len,si=(k.b.y-k.a.y)/len,dir=t.team?-1:1;
  const point=(lateral,along)=>({x:t.x+dir*(co*along-si*lateral),y:t.y+dir*(si*along+co*lateral)});
  const originals=[];
  for(let i=0;i<original.length;i++){
   const [lateral,along,asset,height]=original[i],p=point(lateral,along),r=asset==='crag'?12:9;
   const candidates=layout.map((a,k)=>({a,k})).filter(({a})=>a.asset===asset&&a.r===r&&a.height===height&&dist(a,p)<.001&&a.angle===(t.team?Math.PI:0));
   if(candidates.length!==1)return hold('missing or duplicated original tower planting '+t.team+':'+i);
   const {a,k}=candidates[0];if(seen.has(k)||a.decorative||a.shoreToken||a.gardenRole||a.integratedRole)return hold('non-tower ownership drift');seen.add(k);originals.push({a,k,i});
  }
  // Solve a complete connected bed against real clearance, not one blind relocation.
  for(const segment of [originals.slice(0,4),originals.slice(4)]){
   const side=target[segment[0].i][0]>0?1:-1,opts=[];
   for(const offset of [-12,-6,0,6,12,18,24])for(const shift of [-24,-18,-12,-6,0,6,12,18,24])for(const factor of [1,.8,.65]){
    const center=segment.reduce((s,{i})=>s+target[i][1],0)/4;
    const points=segment.map(({a,i})=>({...a,...point(target[i][0]+side*offset,center+(target[i][1]-center)*factor+shift),towerGarden:true}));
    if(points.some((q,j)=>!safe(q,q.r)||Math.abs(v.land(segment[j].a.x,segment[j].a.y)-v.land(q.x,q.y))>14))continue;
    let valid=true;for(let j=1;j<points.length;j++)for(let n=0;n<=8;n++){const u=n/8,p={x:points[j-1].x*(1-u)+points[j].x*u,y:points[j-1].y*(1-u)+points[j].y*u};if(!safe(p,15))valid=false;}
    if(!valid)continue;
    const score=Math.abs(offset)+Math.abs(shift)+(1-factor)*40;opts.push({points,score});
   }
   opts.sort((a,b)=>a.score-b.score);const best=opts[0];if(!best)return hold('no legal connected tower bed '+t.team+':'+side);
   for(let j=0;j<4;j++)rows.push({k:segment[j].k,before:segment[j].a,after:best.points[j]});
   groups.push({team:t.team,tower:{x:t.x,y:t.y},points:best.points});
  }
 }
 if(rows.length!==16)return hold('source row count drift');
 for(const {k,after} of rows){if(layout.some((q,i)=>!seen.has(i)&&['house','forge','shrine','castle','ruin','gate','sakura','maple','pine','bamboo'].includes(q.asset)&&dist(q,after)<(q.bound||q.r||0)+after.r+3))return hold('planting intersects existing architecture or tree');out[k]=after;}
 return {ok:true,applied:true,layout:out,groups,report:{changed:16,groups:4,addedObjects:0,addedGeometry:0,addedTextures:0,addedDraws:0,site:towers.map(t=>({x:t.x,y:t.y,team:t.team})),rowKeys:rows.map(r=>({asset:r.before.asset,before:[r.before.x,r.before.y],after:[r.after.x,r.after.y]}))}};
}
export function paintCentralTowerGarden(g,plan){
 if(!plan.applied)return 0;
 g.save();g.lineCap='round';g.lineJoin='round';
 for(const group of plan.groups){
  const p=group.points;
  for(const [width,color] of [[30,'rgba(78,97,53,.13)'],[23,'rgba(92,105,56,.20)'],[15,'rgba(124,116,77,.20)']]){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)g.lineTo(p[i].x,p[i].y);g.stroke();}
 }
 g.restore();return plan.groups.length;
}
