// E: physical anchor-centered stone and understory compositions, no world-state writes.
import {RECIPES,integratedHierarchy} from './integrated-nature.mjs';
import {edgeBandClear} from './nature-edge-band.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),tau=2*Math.PI;
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const mirror=(p,S)=>({...p,x:S-p.x,y:S-p.y,angle:p.angle+Math.PI,seed:(S-p.x)*.4+(S-p.y)*.25});
const nearest=(p,items)=>items.reduce((q,a)=>!q||dist(p,a)<dist(p,q)?a:q,null);
const fixed={x:1047.4931018714735,y:2279.8348831050707};
const targets=[{x:1070,y:2260},{x:1190,y:2320},{x:837.7745160303803,y:2352.358375758336},{x:1065.3334579794546,y:2137.869703748671}];
export function buildGardenV2(w,v,originalLayout,baseDecor,{refine=false}={}){
 const focus=originalLayout.find(a=>a.asset==='sakura-landmark'||a.asset==='sakura'&&dist(a,fixed)<.001);
 if(!focus||w.size!==3000||baseDecor.length%2)return {layout:originalLayout.slice(),decor:baseDecor.slice(),groups:[],focus:null,moved:0,version:'grove-garden-v2',changes:[]};
 const S=w.size,c={x:focus.x,y:focus.y},m={x:S-c.x,y:S-c.y};
 const anchors=targets.map(t=>nearest(t,w.rocks||[])).filter((a,i,l)=>a&&dist(a,targets[i])<=4&&l.indexOf(a)===i);
 if(anchors.length!==4)return {layout:originalLayout.slice(),decor:baseDecor.slice(),groups:[],focus:c,moved:0,version:'grove-garden-v2',changes:[]};
 const safe=p=>edgeBandClear(w,v,{...p,r:p.r+2})&&edgeBandClear(w,v,{...mirror(p,S),r:p.r+2});
 // Prepare each bed's legal anchor shoulder. All positions follow actual rock geometry.
 const candidates=anchors.map(a=>{
  let arr=[];for(let x=Math.ceil((a.x-145)/8)*8;x<=a.x+145;x+=8)for(let y=Math.ceil((a.y-145)/8)*8;y<=a.y+145;y+=8){const p={x,y,r:16,angle:0};if(dist(p,c)>415||dist(p,a)<a.r+30||dist(p,a)>a.r+99||!safe(p))continue;arr.push(p)}return arr;
 });
 const pool={grass:[],flower:[]};
 for(let i=0;i<baseDecor.length;i+=2){const a=baseDecor[i],b=baseDecor[i+1];if(!pool[a.asset]||a.asset!==b.asset||Math.abs(a.x+b.x-S)>1e-5||Math.abs(a.y+b.y-S)>1e-5)continue;pool[a.asset].push({i,d:Math.min(dist(a,c),dist(b,c))})}
 for(const l of Object.values(pool))l.sort((a,b)=>a.d-b.d||a.i-b.i);
 const decor=baseDecor.slice(),used=[],groups=[];
 // Three complementary recipes per anchored complex; tapered mats flank the stone's
 // shoulder, not loose independent bushes. Low mats overlap their leaf silhouettes.
 for(let j=0;j<RECIPES.length;j++){
  const R=RECIPES[j],home=Math.floor(j/3);
  const options=candidates.flatMap((l,k)=>l.map(p=>({...p,k}))).filter(p=>groups.every(g=>dist(p,g)>21));
  options.sort((p,q)=>rank(p)-rank(q));
  function rank(p){const a=anchors[p.k],near=groups.filter(g=>g.complex===p.k),neighbor=near.length?Math.min(...near.map(g=>dist(g,p))):55;
   return (p.k===home?0:120)+Math.abs(dist(p,a)-(a.r+39))*1.6+Math.abs(neighbor-36)*.45+dist(p,c)*.05}
  let best=null;
  for(const o of options.slice(0,100)){
   const a=anchors[o.k],ang=Math.atan2(o.y-a.y,o.x-a.x)+Math.PI/2,co=Math.cos(ang),si=Math.sin(ang),rand=rng(j*92917+o.x*11+o.y*17+7129),pts=[];
   for(let k=0;k<R.n+R.f;k++){
    const asset=k<R.f?'flower':'grass';if(pool[asset].length<=pts.filter(p=>p.asset===asset).length)continue;
    for(let tries=0;tries<75;tries++){
     const u=(rand()*2-1),side=rand()*2-1;
     let along=u*R.span*.47,across=side*R.depth*.31;
     if(R.shape==='crescent')across+=Math.abs(u)*R.depth*.41;
     else if(R.shape==='fan')along*=.64+.36*(side+1)/2;
     else if(R.shape==='island')along*=Math.sqrt(1-side*side);
     const x=o.x+along*co-across*si,y=o.y+along*si+across*co;
     const r=asset==='flower'?10+rand()*6:15+rand()*6,height=asset==='flower'?16+rand()*5:21+rand()*5;
     const p={asset,x,y,r,height,angle:ang+(rand()-.5)*2.1,seed:x*.4+y*.25,decorative:true,integrated:R.id,gardenRole:asset==='flower'?'low-flower-edge':'low-understory-mat',gardenComplex:o.k,integratedHeightScale:asset==='flower'?.65+rand()*.15:.54+rand()*.20};
     if(dist(p,a)>a.r+104||dist(p,c)>415||!safe(p)||[...used,...pts].some(q=>dist(q,p)<Math.max(6,(q.r+p.r)*.29)))continue;
     pts.push(p);break
    }
   }
   if(!best||pts.length>best.points.length)best={id:R.id,x:o.x,y:o.y,angle:ang,anchor:{x:a.x,y:a.y,r:a.r,asset:'crag'},complex:o.k,points:pts};
   if(pts.length===R.n+R.f)break;
  }
  if(!best||best.points.length<3)continue;
  for(const p of best.points){const donor=pool[p.asset].shift();const orig=baseDecor[donor.i],op=baseDecor[donor.i+1];const q=mirror(p,S);decor[donor.i]={...p,gardenSourceX:orig.x,gardenSourceY:orig.y,gardenSourceR:orig.r};decor[donor.i+1]={...q,gardenSourceX:op.x,gardenSourceY:op.y,gardenSourceR:op.r};used.push(p)}
  groups.push(best)
 }
 // Retain anchor circle and exact authored x/z scale; secondary ledges shrink inward
 // (never expand their old radius around the obstacle). Tall silhouettes turn into
 // one dominant high stone, lower support ledges and asymmetric subordinate groups.
 const hierarchy=integratedHierarchy(w,v,originalLayout,{focus:c},{includeInnerCanyon:true});
 const changes=[],layout=hierarchy.map((a,i)=>{
  const old=originalLayout[i];if(!a.integratedRole||a.asset!=='crag')return a;
  const anchor=nearest(old,w.rocks||[]);if(!anchor)return a;
  const main=dist(old,anchor)<2||old.r>anchor.r*.82;
  const canonical=dist(anchor,c)<dist(anchor,m)?anchor:{...anchor,x:S-anchor.x,y:S-anchor.y};
  const dominant=dist(canonical,anchors[0])<1,seed=(Math.round(Math.min(a.x,S-a.x)*53)^Math.round(Math.min(a.y,S-a.y)*109))>>>0,rand=rng(seed);
  let x=old.x,y=old.y,role=main?(dominant?'dominant-anchor-stone':'subordinate-anchor-stone'):'support-ledge';
  const factor=main?(dominant?.79+rand()*.08:.45+rand()*.17):refine?.37+rand()*.20:.24+rand()*.18;
  let contact={};
  if(refine){
   // Narrow the primary toward the ledge fan, exposing its shoulder without enlarging either axis.
   const shoulders=main?originalLayout.filter(q=>q.asset==='crag'&&q.r<old.r*.82&&dist(q,anchor)<anchor.r&&dist(q,anchor)>1):[];
   const ray=shoulders.sort((p,q)=>dist(q,anchor)-dist(p,anchor))[0];
   const bearing=ray?Math.atan2(ray.y-anchor.y,ray.x-anchor.x):old.angle;
   const xFacing=Math.abs(Math.cos(bearing+(old.angle||0)))>=Math.abs(Math.sin(bearing+(old.angle||0)));
   const narrow=dominant?.72+rand()*.06:.61+rand()*.09;
   contact=main?{gardenNarrowX:xFacing?narrow:1,gardenNarrowZ:xFacing?1:narrow,gardenSink:6+rand()*2}:{gardenNarrowX:1,gardenNarrowZ:1,gardenSink:Math.min(4,old.r*.16)};
  }
  if(!main&&old.r*1.04<anchor.r-1){
   const d=dist(old,anchor),maxDist=Math.min(refine?d:d*.70,anchor.r-old.r*1.04-(refine?.05:1));
   if(d>1&&maxDist>=0&&maxDist<=d){x=anchor.x+(old.x-anchor.x)*maxDist/d;y=anchor.y+(old.y-anchor.y)*maxDist/d;role='connected-ledge'}
  }
  const next={...a,...contact,x,y,integratedRole:role,integratedHeightScale:factor,gardenRole:role,gardenSourceX:old.x,gardenSourceY:old.y,gardenSourceR:old.r,gardenAnchorX:anchor.x,gardenAnchorY:anchor.y,gardenAnchorR:anchor.r,gardenAnchor:{x:anchor.x,y:anchor.y,r:anchor.r}};
  changes.push({role,sourceX:old.x,sourceY:old.y,x,y,r:old.r,anchorX:anchor.x,anchorY:anchor.y,anchorR:anchor.r,scale:factor,...contact});
  return next
 });
 return {layout,decor,groups,focus:c,mirror:m,moved:used.length*2,version:refine?'grove-garden-v2-F':'grove-garden-v2',changes:{count:changes.length,connectedLedges:changes.filter(x=>x.role==='connected-ledge').length,dominant:changes.filter(x=>x.role==='dominant-anchor-stone').length,details:changes}};
}
