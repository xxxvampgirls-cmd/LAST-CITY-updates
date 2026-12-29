'use strict';
const fs=require('node:fs');
function summarizeFrame(f){
 const samples=f.totals.length;
 if(!samples)throw Error('No measured render frames');
 const groups=new Map(),names=new Map();
 const passKind=p=>p==='target:sun_shadowMap'?'shadowTriangles':p==='main'||p==='target:PostProcessRTT-highlights'?'colorTriangles':'otherTriangles';
 const measured=f.totals.reduce((a,v)=>a+v.indices,0)/(samples*3);
 for(const r of f.rows){
  if(r.root?.uid==null||r.meshUid==null)continue;
  const id=r.root.uid;
  if(!groups.has(id))groups.set(id,{name:r.root.name,uid:id,triangles:0,shadowTriangles:0,colorTriangles:0,otherTriangles:0,calls:0,meshUids:new Set(),rigged:false,maxInstances:0});
  const g=groups.get(id),tris=r.indices/(samples*3);g.triangles+=tris;g[passKind(r.pass)]+=tris;g.calls+=r.calls/samples;g.maxInstances=Math.max(g.maxInstances,r.maxInstances||0);g.meshUids.add(r.meshUid);g.rigged||=!!r.skeleton;
  if(!names.has(r.mesh))names.set(r.mesh,new Set());names.get(r.mesh).add(id);
 }
 const roots=[...groups.values()].sort((a,b)=>b.triangles-a.triangles).map(({meshUids,...g})=>({...g,meshes:meshUids.size}));
 const unattributedTriangles=measured-roots.reduce((a,g)=>a+g.triangles,0);
 return {label:f.label,time:f.time,rigs:f.rigs,minions:f.minions,samples,measuredTriangles:measured,unattributedTriangles,roots,ambiguousNames:[...names].filter(([,v])=>v.size>1).map(([mesh,v])=>({mesh,roots:v.size})).sort((a,b)=>b.roots-a.roots)};
}
if(require.main===module){const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));process.stdout.write(JSON.stringify({frames:data.frames.map(summarizeFrame),errors:data.errors,skipped:data.skipped||[]},null,2)+'\n');}
module.exports={summarizeFrame};
