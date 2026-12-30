// Existing 1364-triangle Classic bridge emitter only. Render-only masks:
// every slab tile / side footing / rail beam is a complete authored group.
// Repair is driven exclusively by authoritative b.repair while blocked.
// No time source, particles, material, mesh, or collision is added.
const DECK=704,TOTAL=1364,V=2728,WEAR_ORDER=Object.freeze([13,51,18,46,14,52,19,47,12,50,17,45,11,49,16,44,8,56,23,41]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const finite=Number.isFinite;
export function prepareBridgeAssembly(data,b){
 if(data?.indices?.length!==TOTAL*3||data.positions?.length!==V*3||!b||![b.x,b.y,b.c,b.s].every(finite)||Math.abs(b.c*b.c+b.s*b.s-1)>1e-8)return null;
 const P=data.positions,I=data.indices,groups=[];
 const local=i=>[(P[i*3]-b.x)*b.c+(P[i*3+2]-b.y)*b.s,(P[i*3]-b.x)*b.s-(P[i*3+2]-b.y)*b.c];
 function group(start,count,kind,row,col,vertices){
  const ids=Array.from(I.slice(start*3,(start+count)*3)),unique=[...new Set(ids)];if(unique.length!==vertices||unique.some(i=>!Number.isInteger(i)||i<0||i>=V))return false;
  if(unique.some(i=>!finite(P[i*3+1])||local(i).some(x=>!finite(x))))return false;
  const coords=unique.map(local),ls=coords.map(x=>x[0]),rs=coords.map(x=>x[1]),lo=Math.min(...ls),hi=Math.max(...ls),near=lo<=0&&hi>=0?0:Math.min(Math.abs(lo),Math.abs(hi));
  if(Math.max(Math.abs(lo),Math.abs(hi))>84.00001||Math.max(...rs.map(Math.abs))>43.40001)return false;
  if(kind==='slab'&&Math.max(...rs.map(Math.abs))>36.00001)return false;
  // Digits are deterministic and piece-specific; variation only delays a
  // whole piece after the conservative edge threshold. It never reveals
  // a slab/beam bridging the still-closed central channel.
  const jitter=kind==='slab'?col*.021:kind==='edge'?.08+col*.018:.11+(col%5)*.017;
  const threshold=near>=44-1e-7?0:near<=12+1e-7?Infinity:clamp((44-near)/32+jitter,0,1);
  groups.push({start,count,kind,row,col,near,threshold});return true;
 }
 for(let row=0;row<16;row++){const off=row*44;for(let c=0;c<4;c++)if(!group(off+c*6,6,'slab',row,c,12))return null;for(let c=0;c<2;c++)if(!group(off+24+c*10,10,'edge',row,c,20))return null;}
 for(let c=0;c<66;c++)if(!group(DECK+c*10,10,'rail',0,c,20))return null;
 // Strong structural identity: each source vertex belongs to one group only.
 const use=new Set();for(const g of groups){for(const i of new Set(I.slice(g.start*3,(g.start+g.count)*3))){if(use.has(i))return null;use.add(i)}}if(use.size!==V)return null;
 const ranked=groups.filter(g=>finite(g.threshold)).sort((x,y)=>x.threshold-y.threshold||x.start-y.start);return {groups,ranked,I,cache:null};
}
export function bridgeAssemblyFrame(plan,b){
 if(!plan||!b||!['closed','repairing','open','immune','closing'].includes(b.phase)||![b.hp,b.max,b.repair].every(finite)||b.max<=0)return null;
 const broken=b.phase==='closed'||b.phase==='repairing';
 let count=0,missing=0,progress=clamp(b.repair,0,1);
 if(broken){
  // Keep a central >=24-wide gap visually obvious until authoritative phase
  // becomes passable. Repair pauses are exact; no local timer advances art.
  if(b.phase==='closed')progress=0;
  let lo=0,hi=plan.ranked.length;while(lo<hi){const m=(lo+hi)>>>1;if(plan.ranked[m].threshold<=progress+1e-9)lo=m+1;else hi=m}count=lo;
 }else{missing=b.phase==='immune'?0:clamp(Math.ceil((1-clamp(b.hp/b.max,0,1))*20-1e-6),0,20);}
 const key=broken?'repair:'+count:'wear:'+missing;
 if(plan.cache?.key===key)return plan.cache;
 const shown=broken?new Set(plan.ranked.slice(0,count)):null,removed=broken?null:new Set(WEAR_ORDER.slice(0,missing)),indices=[];
 for(const g of plan.groups){if(broken?!shown.has(g):g.kind==='rail'&&removed.has(g.col))continue;for(let j=g.start*3;j<(g.start+g.count)*3;j++)indices.push(plan.I[j]);}
 return plan.cache={key,indices,shownPieces:broken?count:plan.groups.length-missing,missingRailPieces:missing ,broken};
}
