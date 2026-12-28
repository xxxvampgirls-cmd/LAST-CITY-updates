import {auditWorldArtV11} from './world-art-audit-v1.1.mjs';
// Repeated multi-object motifs are distinct from repeated individual meshes.
// Coarse bank-grid samples are a diagnostic filter, not collision authority.
export function auditWorldArtV12(s){
 const r=auditWorldArtV11(s),S=s.w.size,n=s.bank?.width,values=s.bank?.values;
 const result={...r,version:'1.2.0',compositeMotifs:[],motifCoverage:'no bank raster; not assessed'};
 if(!n||!Array.isArray(values)||values.length!==n*n)return result;
 const bank=a=>{const x=Math.max(0,Math.min(n-1,Math.round(a.x/S*(n-1)))),y=Math.max(0,Math.min(n-1,Math.round(a.y/S*(n-1))));return values[y*n+x]};
 const shore=s.items.filter(a=>a.x>=0&&a.x<=S&&a.y>=0&&a.y<=S&&Math.abs(bank(a))<48),clusters=new Map();
 for(const a of shore){
  if(!['crag','basalt','limestone'].includes(a.key)||a.h>16||a.r>16)continue;
  const near=shore.filter(b=>b.key==='grass'&&bank(a)*bank(b)>0&&Math.hypot(a.x-b.x,a.y-b.y)<=38);
  if(near.length<2||near.length>4)continue;
  const gaps=near.map(b=>Math.hypot(b.x-a.x,b.y-a.y)).sort((a,b)=>a-b);
  const signature='stone+'+near.length+'grass',shape=gaps.map(x=>Math.round(x/3)*3).join(',');
  const key=signature+':'+shape;
  if(!clusters.has(key))clusters.set(key,{signature,shape,anchors:[]});
  clusters.get(key).anchors.push({x:Math.round(a.x),y:Math.round(a.y),key:a.key,gaps:gaps.map(x=>Math.round(x*10)/10)});
 }
 result.compositeMotifs=[...clusters.values()].filter(g=>g.anchors.length>=3).map(g=>({...g,count:g.anchors.length,reason:'same local multi-object arrangement at three or more shore anchors; inspect decorative variation'})).sort((a,b)=>b.count-a.count);
 result.motifCoverage=shore.length+' near-shore rendered items in sampled bank raster';
 return result;
}
