// LIVING NATURE composition v2: relocate EXISTING F030 plant donor pairs
// inside their existing paired grove districts. No geometry/count changes,
// no artificial mirrored tree: each member belongs to an actual tree site.
import {edgeBandClear} from './nature-edge-band.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rOf=p=>p.authoredRadius??p.r,assetOf=p=>p.asset??p.key,seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const sourceGroups=[{gardenComplex:0,sites:['sakura','pine'],flowers:2,grasses:11},{gardenComplex:1,sites:['bamboo','maple'],flowers:3,grasses:10}];
const marked=p=>Number.isInteger(p.gardenComplex)&&p.integrated&&p.gardenRole&&!p.villagePremium&&!p.landmarkPremium&&!p.treeComposition;
const rootDist=(site,p)=>Math.min(...site.roots.map(q=>dist(q,p)));
const ratioRange={sakura:[.55,.68,.83],pine:[.52,.72,.87],bamboo:[.56,.77,.9],maple:[.57,.71,.83]};
export function planTreeRootComposition(w,v,treePlan,decor){
 const out={version:'tree-root-composition-v2',decor:decor.slice(),sites:[],groups:[],changes:[],moved:0};
 if(w.size!==3000||w.index!==undefined&&w.index!==0||treePlan?.sites?.length!==4)return out;
 const bySpecies=Object.fromEntries(treePlan.sites.map(a=>[a.species,a])),S=w.size,used=new Set(),donorPairs=[];
 for(let i=0;i<decor.length;i++){const a=decor[i];if(used.has(i)||!marked(a)||!['grass','flower'].includes(assetOf(a)))continue;
  const j=decor.findIndex((b,j)=>j>i&&!used.has(j)&&marked(b)&&a.gardenComplex===b.gardenComplex&&a.integrated===b.integrated&&assetOf(a)===assetOf(b)&&Math.abs(a.x+b.x-S)<.001&&Math.abs(a.y+b.y-S)<.001);
  if(j<0)continue;used.add(i);used.add(j);donorPairs.push({i,j,asset:assetOf(a),complex:a.gardenComplex})
 }
 // Assign actual member nearest each actual tree, not an artificial mirror.
 const placements=[],selected=new Set();
 for(const spec of sourceGroups){
  const [A,B]=spec.sites.map(k=>bySpecies[k]);if(!A||!B)continue;
  const pairs=donorPairs.filter(p=>p.complex===spec.gardenComplex).map(p=>{let i=p.i,j=p.j;if(dist(decor[i],A)+dist(decor[j],B)>dist(decor[j],A)+dist(decor[i],B))[i,j]=[j,i];return {...p,i,j,rank:dist(decor[i],A)+dist(decor[j],B)}}).filter(p=>dist(decor[p.i],A)<106&&dist(decor[p.j],B)<106).sort((a,b)=>a.rank-b.rank||a.i-b.i);
  const picks=[...pairs.filter(p=>p.asset==='flower').slice(0,spec.flowers),...pairs.filter(p=>p.asset==='grass').slice(0,spec.grasses)];
  for(const p of picks){selected.add(p.i);selected.add(p.j)}placements.push({spec,A,B,picks})
 }
 const fixed=decor.map((p,i)=>({...p,index:i})).filter(q=>!selected.has(q.index)),allPlaced=[];
 // Every plant uses strict original terrain/collision guard, even own rock.
 function safe(p,r,site){return dist(p,site)<83&&edgeBandClear(w,v,{...p,r:r+2})}
 function placeSite(site,picks,side){
  const origin=picks.map(p=>({pair:p,index:p[side],source:decor[p[side]]})),random=seeded(site.seed^0x1702e),grid=[];
  const root=site.roots,anchor=site.anchor,axis=anchor?Math.atan2(site.y-anchor.y,site.x-anchor.x):root[0].angle;
  for(let x=Math.ceil((site.x-82)/4)*4;x<=site.x+82;x+=4)for(let y=Math.ceil((site.y-82)/4)*4;y<=site.y+82;y+=4){
   const p={x,y},d=dist(p,site),rd=rootDist(site,p),theta=Math.atan2(y-site.y,x-site.x);
   if(d<site.radius*.55||d>79||rd>61||!safe(p,8.5,site))continue;
   const facing=Math.cos(theta-axis),rank=rd*.9+d*.13+(1-facing)*7;grid.push({...p,rank,rd,facing})
  }
  grid.sort((a,b)=>a.rank-b.rank||a.x-b.x||a.y-b.y);
  const pts=[],selectedAtSite=[];
  // One dense irregular cluster; begin with smaller rooted flower/grass toes,
  // then medium and tall shoulder mats. Species changes palette/cohort shape.
  const ordered=origin.slice().sort((a,b)=>{const f=q=>assetOf(q.source)==='flower'?0:1;return f(a)-f(b)||rOf(a.source)-rOf(b.source)||a.index-b.index});
  for(let k=0;k<ordered.length;k++){
   const item=ordered[k],src=item.source,flower=assetOf(src)==='flower',origR=rOf(src),f=k/(Math.max(1,ordered.length-1)),layer=flower?0:k<5?0:k<9?1:2;
   let want=flower?Math.min(origR,9.0+random()*2.5):Math.min(origR,[9.5,12.5,15.8][layer]+random()*2);
   // Larger perimeter leaf mats retain more of their existing size; root toes
   // are intentionally small to meet strategic clearance beside the outcrop.
   if(site.species==='pine'&&layer>0)want=Math.min(origR,want+1.5);
   if(site.species==='bamboo'&&layer===0)want=Math.min(origR,want+.8);
   let best=null,score=Infinity;
   for(let rr=want;rr>=Math.max(7,Math.min(want,8));rr-=.75){
    for(const q of grid){if(!safe(q,rr,site)||fixed.some(p=>dist(p,q)<(rOf(p)+rr)*.36)||allPlaced.some(p=>dist(p,q)<(p.r+rr)*.45)||pts.some(p=>dist(p,q)<(p.r+rr)*.50))continue;
     if(pts.length&&!pts.some(p=>dist(p,q)<(p.r+rr)*.98+5))continue;
     const rd=q.rd,base=pts[0],centerDist=base?dist(base,q):0,near=pts.length?Math.min(...pts.map(p=>dist(q,p))):15;
     // Species-distinct irregular composition: Sakura compact petal toe,
     // bamboo elongated tangent, pine taller mossy fan, maple tight asymmetry.
     let shape=centerDist*.26;
     if(site.species==='bamboo'&&base){const tangent=axis+Math.PI/2,xx=q.x-base.x,yy=q.y-base.y;shape=Math.abs(-xx*Math.sin(tangent)+yy*Math.cos(tangent))*.65+Math.abs(xx*Math.cos(tangent)+yy*Math.sin(tangent))*.12}
     if(site.species==='pine')shape=centerDist*.18;
     const y=v.land(q.x,q.y),rootY=Math.min(...root.map(a=>a.terrainY)),slope=Number.isFinite(y)?Math.abs(y-rootY)*.14:99;
     const aim=flower?8:layer===0?12:layer===1?20:26;
     const z=q.rank+shape+slope+Math.abs(near-aim)*.36+(want-rr)*2.8+Math.abs(centerDist-f*24)*.08;
     if(z<score){score=z;best={...q,r:rr}}
    }
    if(best&&best.r>=want-.01)break;
   }
   if(!best)continue;
   const r=best.r,angle=Math.atan2(best.y-site.y,best.x-site.x)+(random()-.5)*1.35,hs=ratioRange[site.species][layer]*(.96+random()*.08);
   // Snapshot has authoredRadius but runtime layout stores authored r directly.
   // Keep forward compatibility by exposing authored radius explicitly.
   const next={...src,x:best.x,y:best.y,r,angle,seed:best.x*.4+best.y*.25,integratedHeightScale:Math.min(.92,hs),treeComposition:true,treeCompositionSpecies:site.species,treeCompositionLayer:layer,treeCompositionRole:flower?'root-flower-clump':layer===0?'root-understory':layer===1?'linked-mossy-leaf-mat':'outer-shoulder-mat',treeCompositionSourceX:src.x,treeCompositionSourceY:src.y,treeCompositionSourceR:origR,treeCompositionPairId:Math.min(item.pair.i,item.pair.j)};
   if(src.authoredRadius!==undefined)next.authoredRadius=r;
   pts.push(next);selectedAtSite.push({...item,next});
  }
  return {site,items:selectedAtSite,points:pts}
 }
 for(const {spec,A,B,picks} of placements){
  // Place each member in its real site, then commit ONLY pairs successfully
  // placed on both sides. Roll back the remainder, preserving species totals
  // and no stranded mirrored donor without a partner.
  const a=placeSite(A,picks,'i'),b=placeSite(B,picks,'j');
  const ok=new Set(a.items.filter(q=>b.items.some(t=>t.pair===q.pair)).map(q=>q.pair));
  for(const q of [...a.items,...b.items])if(ok.has(q.pair)){out.decor[q.index]=q.next;allPlaced.push(q.next);out.changes.push({index:q.index,pairId:q.next.treeCompositionPairId,species:q.next.treeCompositionSpecies,asset:assetOf(q.next),from:{x:q.source.x,y:q.source.y,r:rOf(q.source)},to:{x:q.next.x,y:q.next.y,r:q.next.r},rootDistanceBefore:rootDist(q.next.treeCompositionSpecies===A.species?A:B,q.source),rootDistanceAfter:rootDist(q.next.treeCompositionSpecies===A.species?A:B,q.next)})}
  for(const q of [a,b]){
   const points=q.items.filter(t=>ok.has(t.pair)).map(t=>t.next),site=q.site;
   out.sites.push({...site,compositionPoints:points,compositionCount:points.length});
   if(points.length)out.groups.push({species:site.species,site:{x:site.x,y:site.y},anchor:site.anchor,roots:site.roots,points,angle:Math.atan2(points[0].y-site.y,points[0].x-site.x)})
  }
  // Failed pair donors become fixed blockers for subsequent groups.
  for(const p of picks)if(!ok.has(p))for(const i of [p.i,p.j])fixed.push({...decor[i],index:i});
 }
 out.moved=out.changes.length;return out
}
