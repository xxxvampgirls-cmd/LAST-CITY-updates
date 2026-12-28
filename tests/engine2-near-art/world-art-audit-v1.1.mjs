import {auditWorldArt} from './world-art-audit.mjs';
// Additive minor version, existing v1 results retained. Reserving an authored
// margin is not equivalent to the actual rendered footprint. Never call either
// a collision; this is a strict cosmetic exclusion predicate.
export function auditWorldArtV11(snapshot){
 const result=auditWorldArt(snapshot),decor=snapshot.items.filter(a=>a.decorative);
 const encode=a=>({key:a.key,x:Math.round(a.x*10)/10,y:Math.round(a.y*10)/10,actualRadius:a.r,authoredRadius:a.authoredRadius??null});
 const actualViolations=decor.filter(a=>a.actualClear===false).map(encode);
 const reserveOnlyWarnings=decor.filter(a=>a.clear===false&&a.actualClear===true).map(encode);
 const reserveUnknown=decor.filter(a=>a.clear===false&&typeof a.actualClear!=='boolean').map(encode);
 const nature=snapshot.items.filter(a=>!a.decorative&&a.x>=0&&a.y>=0&&a.x<=snapshot.w.size&&a.y<=snapshot.w.size&&/^(sakura|maple|pine|bamboo|crag|basalt|limestone|peak)/.test(a.key)&&!/landmark|peak/.test(a.key));
 const family=a=>a.key.replace(/-rich$/,'').replace(/^(crag|basalt|limestone)$/,'rock');
 const arrangementCandidates=[],monotonyCandidates=[],seen=new Set();
 for(const a of nature){
  const group=nature.filter(b=>family(a)===family(b)&&Math.hypot(a.x-b.x,a.y-b.y)<=180&&Math.abs(Math.log(a.h/b.h))<.26);
  if(group.length<5)continue;
  const id=group.map(x=>nature.indexOf(x)).sort((a,b)=>a-b).join(',');if(seen.has(id))continue;seen.add(id);
  const n=group.length,x=group.reduce((v,b)=>v+b.x,0)/n,y=group.reduce((v,b)=>v+b.y,0)/n;
  const xx=group.reduce((v,b)=>v+(b.x-x)**2,0)/n,yy=group.reduce((v,b)=>v+(b.y-y)**2,0)/n,xy=group.reduce((v,b)=>v+(b.x-x)*(b.y-y),0)/n;
  const angle=.5*Math.atan2(2*xy,xx-yy),delta=Math.hypot(xx-yy,2*xy),major=(xx+yy+delta)/2,minor=(xx+yy-delta)/2;
  const points=group.map(b=>(b.x-x)*Math.cos(angle)+(b.y-y)*Math.sin(angle)).sort((a,b)=>a-b),gaps=points.slice(1).map((v,i)=>v-points[i]),mean=gaps.reduce((a,b)=>a+b,0)/gaps.length;
  const cv=mean>0?Math.sqrt(gaps.reduce((v,b)=>v+(b-mean)**2,0)/gaps.length)/mean:Infinity;
  const keys=[...new Set(group.map(b=>b.key))].sort(),row={family:family(a),x:Math.round(x),y:Math.round(y),count:n,keys};
  if(major>0&&minor/major<.055&&mean>=12&&cv<.18)arrangementCandidates.push({...row,spacingCV:Math.round(cv*1000)/1000,linearity:Math.round(minor/major*1000)/1000,reason:'near-linear evenly spaced natural group; check if deliberate garden design'});
  if(keys.length<=2)monotonyCandidates.push({...row,reason:'local same-family similar-height group with at most two silhouettes/material keys; check visual variety'});
 }
 const prioritize=rows=>{const out=[];for(const r of rows.sort((a,b)=>b.count-a.count||a.x-b.x||a.y-b.y)){if(!out.some(q=>q.family===r.family&&Math.hypot(q.x-r.x,q.y-r.y)<170))out.push(r)}return out};
 const priorityEmptyCandidates=result.emptyCandidates.filter(c=>c.ix>0&&c.iy>0&&c.ix<11&&c.iy<11);
 return {...result,priorityEmptyCandidates,perimeterEmptyCount:result.emptyCandidates.length-priorityEmptyCandidates.length,arrangementCandidates:prioritize(arrangementCandidates),monotonyCandidates:prioritize(monotonyCandidates),version:'1.1.0',decorSafety:{...result.decorSafety,actualChecked:decor.filter(a=>typeof a.actualClear==='boolean').length,actualUnknown:decor.filter(a=>typeof a.actualClear!=='boolean').length,actualViolations,reserveOnlyWarnings,reserveUnknown},limitations:result.limitations+' v1.1: exact current rendered radius and authored reserved margin are distinguished; actual footprint checks use conservative existing art clearance, not game collisions.'};
}
