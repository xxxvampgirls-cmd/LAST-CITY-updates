// Premium precinct: one connected topological courtyard and worn apron, not a new lane.
// All patches canonical; render mirrored copies around map center, exactly within r.
import {planVillagePrecinct,clearVillageGround} from './village-precinct.mjs';
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reflect=(p,S)=>({...p,x:S-p.x,y:S-p.y,angle:(p.angle||0)+Math.PI});
const randFrom=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const grove={x:1047.4931018714735,y:2279.8348831050707};
const mark=a=>a.gardenRole||a.integrated||a.gardenComplex!=null||a.gardenSourceX!=null;
export function planVillagePrecinctPremium(w,v,layout,old){
 const out={decor:old.slice(),stones:[],routes:[],groups:[],groundPatches:[],focus:null,moved:0,version:'village-precinct-premium-v1'};
 if(w.size!==3000||old.length%2)return out;
 const S=w.size,s=planVillagePrecinct(w,v,layout,[]);
 if(!s.focus||s.routes.length!==3)return out;
 const protectedF=old.filter(mark),blocked=layout.filter(q=>!q.decorative&&['pine','maple','maple-rich','sakura','sakura-rich','sakura-landmark','crag','vermilion','amethyst','shrine','ruin'].includes(q.asset));
 const opaque=[...blocked,...protectedF];
 const local=(p,r)=>d(p,grove)>415+r&&d(p,reflect(grove,S))>415+r;
 const safe=(p,r)=>local(p,r)&&clearVillageGround(w,v,p,r)&&clearVillageGround(w,v,reflect(p,S),r)&&opaque.every(a=>d(p,a)>r+(a.r||0)+2&&d(reflect(p,S),a)>r+(a.r||0)+2);
 const maxR=(p,hi,lo=9)=>{for(let r=hi;r>=lo;r-=1)if(safe(p,r))return r;return 0};
 const rng=randFrom(818231),patch=(p,r,kind,angle=0)=>({...p,r,rx:r,ry:r*(kind==='bed'?.76:1),angle,kind,seed:Math.floor(rng()*1e6)});
 const ground=[],walk=[],routes=[];
 // Interpolate the previously validated legal route tree; per-sample radius bounded
 // by local obstacle geometry so widened organic rims never overrun strategic paths.
 for(const route of s.routes){
  const samples=[];
  for(let i=1;i<route.points.length;i++){
   const a=route.points[i-1],b=route.points[i],len=d(a,b),n=Math.ceil(len/7),angle=Math.atan2(b.y-a.y,b.x-a.x);
   for(let j=i===1?0:1;j<=n;j++){const t=j/n,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},r=maxR(p,26,8);if(!r)return out;const q=patch(p,r,'walk',angle);samples.push(q);walk.push(q)}
  }
  if(samples.some((a,i)=>i&&d(a,samples[i-1])>=a.r+samples[i-1].r))return out;
  routes.push({...route,width:Math.max(...samples.map(q=>q.r*2)),samples})
 }
 // One broad, tapered main apron; satellite discs fill natural shoulders only
 // when every footprint is safe and actually connected to the main apron.
 const hub=s.focus,hr=maxR(hub,42,27);
 if(!hr)return out;
 const court=[patch(hub,hr,'court',-.35)],candidates=[];
 for(let x=hub.x-55;x<=hub.x+55;x+=11)for(let y=hub.y-55;y<=hub.y+55;y+=11){
  const p={x,y};if(d(p,hub)>55||d(p,hub)<8)continue;
  const r=maxR(p,34,16);if(r)candidates.push({...p,r})
 }
 candidates.sort((a,b)=>d(a,hub)-d(b,hub));
 for(const p of candidates){if(court.some(q=>d(p,q)<(p.r+q.r)*.38)||!court.some(q=>d(p,q)<(p.r+q.r)*.68))continue;court.push(patch(p,p.r,'court',Math.atan2(p.y-hub.y,p.x-hub.x)))}
 out.focus=hub;out.routes=routes;ground.push(...walk,...court);
 const hardClear=(p,r)=>ground.filter(a=>a.kind==='court'||a.kind==='walk').every(a=>d(p,a)>a.r+r+1);
 // Existing paired grass/flower pool; immutable F marks AND all previous grove region
 // donors are excluded. Replacements are mirrored; no new batches or geometry.
 const pool={grass:[],flower:[]};
 for(let i=0;i<old.length;i+=2){const a=old[i],b=old[i+1];if(mark(a)||mark(b)||!local(a,a.r||0)||!local(b,b.r||0)||!pool[a.asset]||a.asset!==b.asset||Math.abs(a.x+b.x-S)>1e-5||Math.abs(a.y+b.y-S)>1e-5)continue;pool[a.asset].push({i,rank:Math.min(d(a,hub),d(b,hub))})}
 for(const q of Object.values(pool))q.sort((a,b)=>a.rank-b.rank||a.i-b.i);
 // Planting pockets attached to architectural roots and broad court edges; use
 // contiguous matte bed patches to connect silhouettes instead of bush dots.
 const groups=[],used=[],anchors=s.routes.map(r=>r.anchor),origin=[...anchors,hub,hub,hub],beds=[];
 for(let j=0;j<origin.length;j++){
  const a=origin[j],rad=a.r||hr,opts=[];
  for(let x=Math.ceil((a.x-122)/8)*8;x<a.x+122;x+=8)for(let y=Math.ceil((a.y-122)/8)*8;y<a.y+122;y+=8){
   const p={x,y};if(d(p,a)<rad+19||d(p,a)>rad+91||d(p,hub)>187||!hardClear(p,15)||!safe(p,15)||groups.some(q=>d(p,q)<49))continue;
   const r=maxR(p,29,15);if(!r)continue;let rr=r;while(rr>=15&&!hardClear(p,rr))rr--;if(rr<15)continue;
   const bridge=Math.min(...ground.map(q=>d(p,q)-q.r));opts.push({...p,r:rr,rank:bridge*.57+Math.abs(d(p,a)-(rad+40))*.35+d(p,hub)*.12-rr*.4})
  }
  opts.sort((a,b)=>a.rank-b.rank);
  let best=null;
  for(const o of opts.slice(0,32)){
   const r=randFrom(1783+j*573+o.x*13+o.y*19),pts=[],angle=Math.atan2(o.y-a.y,o.x-a.x)+Math.PI/2;
   for(let k=0;k<17;k++){const asset=k%5===0?'flower':'grass';if(pool[asset].length<=pts.filter(q=>q.asset===asset).length)continue;
    for(let t=0;t<55;t++){const u=(r()-.5)*o.r*2.6,z=(r()-.5)*o.r*1.35,x=o.x+u*Math.cos(angle)-z*Math.sin(angle),y=o.y+u*Math.sin(angle)+z*Math.cos(angle),rr=asset==='grass'?10+r()*4:7+r()*4,p={asset,x,y,r:rr,height:asset==='grass'?12+r()*6:12+r()*5,angle:angle+(r()-.5)*2.5,seed:x*.4+y*.25,decorative:true,village:true,villagePremium:true,villageGroup:j,integratedHeightScale:.51+r()*.22};
     if(!safe(p,rr+2)||!hardClear(p,rr+2)||[...used,...pts].some(q=>d(p,q)<(q.r+p.r)*.38))continue;pts.push(p);break}
   }
   if(!best||pts.length>best.points.length)best={...o,angle,points:pts,anchor:a};if(pts.length===17)break
  }
  if(!best||best.points.length<6)continue;
  const bed=patch(best,best.r,'bed',best.angle);delete bed.points;delete bed.anchor;delete bed.rank;beds.push(bed);
  // Smaller rooted moss/pigment patches beneath individual connected silhouettes.
  for(let i=0;i<best.points.length;i+=2){const p=best.points[i],r=maxR(p,Math.min(18,Math.floor(p.r*1.35)),8);if(r&&hardClear(p,r))beds.push(patch({x:p.x,y:p.y},r,'moss',p.angle))}
  for(const p of best.points){const {i}=pool[p.asset].shift();out.decor[i]=p;const q=reflect(p,S);out.decor[i+1]={...q,seed:q.x*.4+q.y*.25};used.push(p)}
  groups.push(best)
 }
 out.groups=groups;out.moved=used.length*2;out.groundPatches=[...ground,...beds];
 // Paver paving should read as coherent large irregular slabs. All within approved
 // hard ground, never additional mesh. Random broken edges/tiles handled by painter.
 const stones=[];
 const place=(p,r,angle,kind)=>{if(!safe(p,r)||!ground.some(q=>d(p,q)+r<=q.r)||stones.some(q=>d(p,q)<(q.r+r)*.87))return;const seed=Math.floor(rng()*1e6);stones.push({...p,r,rx:r*(.87+rng()*.13),ry:r*(.6+rng()*.25),angle,kind,moss:.10+rng()*.48,phase:seed,seed,tile:seed%6})};
 for(const q of court)for(let j=0;j<32;j++){const a=rng()*2*Math.PI,r=Math.sqrt(rng())*q.r*.82;place({x:q.x+Math.cos(a)*r,y:q.y+Math.sin(a)*r},6.8+rng()*6.8,-.35+(rng()-.5)*.62,'court')}
 for(const q of walk){for(let j=0;j<4;j++){const side=(rng()-.5)*q.r*.8,along=(rng()-.5)*8;place({x:q.x+Math.cos(q.angle)*along-Math.sin(q.angle)*side,y:q.y+Math.sin(q.angle)*along+Math.cos(q.angle)*side},5+rng()*5.5,q.angle+(rng()-.5)*.48,'path')}}
 out.stones=stones;return out
}
