// One mirrored ceremonial ruin court, on existing world topology only.
// All generated marks are canonical raster primitives; mirrored copies are painted by caller.
import {edgeBandClear} from './nature-edge-band.mjs';
const targets=[{x:1090,y:743,asset:'shrine'},{x:1230,y:816,asset:'ruin'},{x:1322,y:915,asset:'ruin'}];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mirror=(p,S)=>({...p,x:S-p.x,y:S-p.y,angle:(p.angle||0)+Math.PI});
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const near=(p,qs)=>qs.reduce((a,b)=>Math.min(a,dist(p,b)),Infinity);
const seg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)};
const pathDist=(p,routes)=>routes.reduce((z,r)=>r.points.slice(1).reduce((m,b,i)=>Math.min(m,seg(p,r.points[i],b)),z),Infinity);
export function clearVillageGround(w,v,p,r=p.r||0){
 if(!Number.isFinite(p.x+p.y+r)||r<0||!edgeBandClear(w,v,{...p,r}))return false;
 if(v.bridges?.some(b=>dist(p,b)<r+116))return false;
 // Additional edge checks for irregular river banks/terrain steps, not just center.
 for(let i=0;i<8;i++){const a=i*Math.PI/4,x=p.x+r*Math.cos(a),y=p.y+r*Math.sin(a);
  if(Math.abs(v.bank(x,y))<65||v.land?.(x,y)<-.1||w.river?.blocked?.(x,y))return false}
 return true
}
export function planVillagePrecinct(w,v,layout,old){
 const out={decor:old.slice(),stones:[],routes:[],groups:[],focus:null,moved:0,version:'village-precinct-v1'};
 if(w.size!==3000||w.index!==undefined&&w.index!==0||old.length%2)return out;
 const S=w.size,anchors=targets.map(t=>{const model=layout.find(q=>q.asset===t.asset&&dist(q,t)<3),rock=(w.rocks||[]).find(q=>dist(q,t)<3);return model&&rock?{...rock,asset:t.asset}:null});
 if(anchors.some(a=>!a))return out;
 const blocked=layout.filter(q=>!q.decorative&&['pine','maple','maple-rich','sakura','sakura-rich','sakura-landmark','crag','vermilion','amethyst','shrine','ruin'].includes(q.asset));
 const safe=(p,r)=>clearVillageGround(w,v,p,r)&&clearVillageGround(w,v,mirror(p,S),r)&&blocked.every(q=>dist(p,q)>r+(q.r||0)+2&&dist(mirror(p,S),q)>r+(q.r||0)+2);
 // Interior pocket only. Select court center by usable footprint and total route distance.
 const step=8,grid=[],key=p=>p.x+','+p.y,node=new Map();
 for(let x=1008;x<=1400;x+=step)for(let y=664;y<=1000;y+=step){const p={x,y};if(safe(p,9)){grid.push(p);node.set(key(p),p)}}
 const hubs=grid.filter(p=>safe(p,28)).sort((a,b)=>rank(a)-rank(b));
 function rank(p){return anchors.reduce((d,a)=>d+dist(p,a),0)+dist(p,{x:1170,y:862})*.38}
 if(!hubs.length)return out;
 // Dijkstra from common center across 8-neighbor footprint-safe nodes.
 const connect=(hub)=>{
  const costs=new Map([[key(hub),0]]),prev=new Map(),todo=[hub],done=new Set();
  while(todo.length){todo.sort((a,b)=>costs.get(key(b))-costs.get(key(a)));const p=todo.pop(),k=key(p);if(done.has(k))continue;done.add(k);
   for(const dx of [-step,0,step])for(const dy of [-step,0,step]){if(!dx&&!dy)continue;const q=node.get(key({x:p.x+dx,y:p.y+dy}));if(!q||!safe({x:(p.x+q.x)/2,y:(p.y+q.y)/2},9))continue;const j=key(q),c=costs.get(k)+Math.hypot(dx,dy);if(c>=(costs.get(j)??Infinity))continue;costs.set(j,c);prev.set(j,p);todo.push(q)}
  }
  return anchors.map(a=>{const candidates=grid.filter(p=>done.has(key(p))&&dist(p,a)<a.r+37).sort((p,q)=>dist(p,a)-dist(q,a)+(costs.get(key(p))-costs.get(key(q)))*.13);
   if(!candidates.length)return null;
   let p=candidates[0],points=[p];while(key(p)!==key(hub)){p=prev.get(key(p));if(!p)return null;points.push(p)}
   // Trim redundant collinear grid nodes; exact path is retained.
   points=points.filter((p,i)=>i===0||i===points.length-1||(p.x-points[i-1].x)*(points[i+1].y-p.y)!==(p.y-points[i-1].y)*(points[i+1].x-p.x));
   return {asset:a.asset,anchor:a,threshold:points[0],points,width:10}
  })
 };
 let hub,routes;for(const candidate of hubs.slice(0,5)){const q=connect(candidate);if(q.every(Boolean)){hub=candidate;routes=q;break}}
 if(!routes)return out;
 out.focus=hub;out.routes=routes;
 const rand=rng(937126),stones=[];
 const place=(p,r,angle,kind)=>{if(!safe(p,r)||stones.some(q=>dist(q,p)<(q.r+r)*.76))return;const seed=Math.floor(rand()*1e6);stones.push({...p,r,rx:r*(.75+rand()*.23),ry:r*(.45+rand()*.33),angle,kind,moss:.16+rand()*.54,phase:seed,seed,tile:seed%6})};
 // Worn traversal tracks paved irregularly, with gaps; never paint a continuous lane.
 for(const route of routes)for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i],L=dist(a,b),angle=Math.atan2(b.y-a.y,b.x-a.x);for(let t=1;t<=L;t+=7+rand()*4){const side=(rand()-.5)*7;place({x:a.x+(b.x-a.x)*t/L-Math.sin(angle)*side,y:a.y+(b.y-a.y)*t/L+Math.cos(angle)*side},3.8+rand()*2.3,angle+(rand()-.5)*.9,'path')}}
 // Small irregular court apron and remnants of two side terraces, with asymmetrical spacing.
 for(let j=0;j<140;j++){const ang=rand()*Math.PI*2,d=Math.sqrt(rand())*27;place({x:hub.x+Math.cos(ang)*d,y:hub.y+Math.sin(ang)*d*.83},3.8+rand()*3.3,ang+rand(),'court')}
 out.stones=stones;
 if(stones.length<30)return {...out,routes:[],stones:[],focus:null};
 // Existing low foliage pairs are redistributed into 4 short linked plant beds along
 // court shoulders and ruined building foundations, leaving the tracks readable.
 const pool={grass:[],flower:[]};for(let i=0;i<old.length;i+=2){const a=old[i],b=old[i+1];if(!pool[a.asset]||a.asset!==b.asset||Math.abs(a.x+b.x-S)>1e-5||Math.abs(a.y+b.y-S)>1e-5)continue;pool[a.asset].push({i,d:Math.min(dist(a,hub),dist(b,hub))})}
 for(const q of Object.values(pool))q.sort((a,b)=>a.d-b.d||a.i-b.i);
 const used=[],groups=[],centers=[...anchors,hub];
 for(let j=0;j<centers.length;j++){
  const a=centers[j],centerR=a.r||26,opts=grid.filter(p=>dist(p,a)>centerR+26&&dist(p,a)<centerR+82&&pathDist(p,routes)>27&&safe(p,15)&&groups.every(q=>dist(p,q)>34)).sort((p,q)=>dist(p,hub)-dist(q,hub));
  let best=null;
  for(const o of opts.slice(0,25)){const r=rng(3131+j*1079+o.x*41+o.y*37),pts=[],angle=Math.atan2(o.y-a.y,o.x-a.x)+Math.PI/2;
   for(let k=0;k<12;k++){const asset=k%4===0?'flower':'grass';if(pool[asset].length<=pts.filter(p=>p.asset===asset).length)continue;
    for(let l=0;l<40;l++){const u=(r()-.5)*52,z=(r()-.5)*26,x=o.x+u*Math.cos(angle)-z*Math.sin(angle),y=o.y+u*Math.sin(angle)+z*Math.cos(angle),rr=asset==='grass'?10+r()*4:7+r()*4,p={asset,x,y,r:rr,height:asset==='grass'?13+r()*6:12+r()*6,angle:angle+(r()-.5)*2,seed:x*.4+y*.25,decorative:true,village:true,villageGroup:j,integratedHeightScale:.62+r()*.22};
     if(!safe(p,rr+2)||pathDist(p,routes)<rr+12||near(p,stones)<rr+5||[...used,...pts].some(q=>dist(p,q)<(q.r+p.r)*.47))continue;pts.push(p);break}
   }
   if(!best||pts.length>best.points.length)best={...o,angle,points:pts,anchor:a};if(pts.length===12)break
  }
  if(!best||best.points.length<3)continue;
  for(const p of best.points){const {i}=pool[p.asset].shift();out.decor[i]=p;const q=mirror(p,S);out.decor[i+1]={...q,seed:q.x*.4+q.y*.25};used.push(p)}groups.push(best);
 }
 out.groups=groups;out.moved=used.length*2;return out
}
