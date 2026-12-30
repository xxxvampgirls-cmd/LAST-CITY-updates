// Opt-in, coarse CPU-wall attribution only; no gameplay/RAF/GPU modifications.
const labels=['pose','kickoff','services','heroBots','player','pets','minions','towers','neutral','tail','unclassified'];
export function createSimulationPacing({clock=()=>performance.now(),maxRows=12,threshold=12}={}){
 let match=null,active=null,last=null,rows=[],samples=0,invalid=0,totalTicks=0;
 const valid=n=>Number.isFinite(n)&&n>=0;
 function begin(id,meta){if(match!==id){match=id;rows=[];samples=invalid=totalTicks=0;}const t=clock();active={meta:{...meta},start:t,last:t,ticks:0,phaseMs:Object.fromEntries(labels.map(k=>[k,0])),navStart:[meta.navSearches,meta.navExpanded]};}
 function mark(label){if(!active)return;if(!labels.includes(label)){active.invalid=true;return;}const t=clock(),d=t-active.last;if(!valid(d)){active.invalid=true;return;}active.phaseMs[label]+=d;active.last=t;}
 function tick(){if(active)active.ticks++;}
 function end(meta){
  if(!active)return;const a=active;mark('unclassified');active=null;
  const ms=a.last-a.start,navSearches=meta.navSearches-a.navStart[0],navExpanded=meta.navExpanded-a.navStart[1];
  if(a.invalid||!valid(ms)||!valid(navSearches)||!valid(navExpanded)){invalid++;return;}
  samples++;totalTicks+=a.ticks;if(ms<threshold)return;
  const row={...a.meta,...meta,navSearchesDelta:navSearches,navExpandedDelta:navExpanded,ticks:a.ticks,ms,msPerTick:a.ticks?ms/a.ticks:null,phaseMs:a.phaseMs};
  rows.push(row);rows.sort((p,q)=>q.ms-p.ms);if(rows.length>maxRows)rows.length=maxRows;last=row;
 }
 function cancel(){active=null;}
 return{begin,mark,tick,end,cancel,report:()=>({scope:'CPU wall time, fixed tick work (not GPU or source function-exclusive time); phase marks include instrumentation and wall scheduling; nav deltas are counters not measured pathfinding time',match,samples,invalid,totalTicks,thresholdMs:threshold,maxRows,rows:structuredClone(rows)})};
}
