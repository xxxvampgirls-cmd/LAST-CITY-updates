// LAST CITY own offline pose verification, no external code or assets.
// Tests named sole witnesses in original actor space, independently of render-only global-min correction.
// If stance/root travel are provided, measure planted foot drift in world coordinates; never infer it.
const num=x=>Number.isFinite(x);
const validAxis=x=>[0,1,2].includes(x);
const reject=reason=>({ok:false,reason});
const hdist=(a,b,axis)=>Math.hypot(...a.map((x,i)=>i===axis?0:x-b[i]));
export function compileSoleWitness(rest,{stride=3,axis=2,feet,soleBand=.06}={}){
 if(!Array.isArray(feet)||!feet.length||!validAxis(axis)||!Number.isInteger(stride)||stride<3||!num(soleBand)||soleBand<=0||!rest?.length||rest.length%stride)return reject('invalid witness shape');
 const count=rest.length/stride,seen=new Set(),witness=[];
 for(const f of feet){
  if(typeof f.id!=='string'||seen.has(f.id)||!Array.isArray(f.vertices)||!f.vertices.length||f.vertices.some(i=>!Number.isInteger(i)||i<0||i>=count))return reject('invalid named foot region');
  seen.add(f.id);const vals=f.vertices.map(i=>rest[i*stride+axis]);if(vals.some(x=>!num(x)))return reject('nonfinite rest sole');
  const min=Math.min(...vals),vertices=[...new Set(f.vertices.filter(i=>rest[i*stride+axis]<=min+soleBand))];
  if(vertices.length<3)return reject('insufficient sole corners');
  witness.push({id:f.id,vertices,region:[...new Set(f.vertices)],restMinimum:min});
 }
 return {ok:true,count,stride,axis,soleBand,witness};
}
export function auditPoseContacts(compiled,frames,{contactTolerance=.08,penetrationTolerance=.035}={}){
 if(!compiled?.ok||!Array.isArray(frames)||!frames.length||![contactTolerance,penetrationTolerance].every(x=>num(x)&&x>=0))return reject('invalid frames/threshold');
 const {count,stride,axis,witness}=compiled,result=[],maxDrift={};
 for(let n=0;n<frames.length;n++){
  const f=frames[n],p=f?.pose;if(p?.length!==count*stride||!num(f.time)||n&&f.time<=frames[n-1].time||!Array.from(p).every(num))return reject('invalid pose/time '+n);
  let globalMin=Infinity,lowVertex=-1;
  for(let i=0;i<count;i++)if(p[i*stride+axis]<globalMin){globalMin=p[i*stride+axis];lowVertex=i}
  const soles=witness.map(w=>{
   const points=w.vertices.map(i=>Array.from(p.slice(i*stride,i*stride+3))),min=Math.min(...points.map(x=>x[axis])),band=points.filter(x=>x[axis]<=min+Math.min(compiled.soleBand,.025)),centroid=[0,1,2].map(k=>band.reduce((s,x)=>s+x[k],0)/band.length);
   const trackedCentroid=[0,1,2].map(k=>points.reduce((sum,x)=>sum+x[k],0)/points.length);
   return {id:w.id,min,centroid,trackedCentroid,witnessCount:band.length};
  });
  const namedMinimum=Math.min(...soles.map(s=>s.min)),rootCorrection=-globalMin,renderGap=namedMinimum-globalMin;
  let drift=[];
  // Explicit authored contact state and gameplay root/yaw input are mandatory for world slip.
  if(f.stance!==undefined){
   if(!Array.isArray(f.stance)||f.stance.some(id=>!witness.some(w=>w.id===id))||!Array.isArray(f.root)||f.root.length!==3||!f.root.every(num)||!num(f.yaw))return reject('stance requires explicit root/yaw '+n);
   const flat=[0,1,2].filter(i=>i!==axis),cs=Math.cos(f.yaw),sn=Math.sin(f.yaw);
   for(const s of soles){const p=s.trackedCentroid.slice(),[a,b]=flat;const x=p[a],y=p[b];p[a]=x*cs-y*sn;p[b]=x*sn+y*cs;s.world=p.map((v,i)=>v+f.root[i]);}
   if(n&&frames[n-1].stance!==undefined){
    for(const s of soles)if(f.stance.includes(s.id)&&frames[n-1].stance.includes(s.id)){
     const old=result[n-1].soles.find(x=>x.id===s.id),distance=hdist(old.world,s.world,axis);
     drift.push({id:s.id,distance});maxDrift[s.id]=Math.max(maxDrift[s.id]||0,distance);
    }
   }
  }
  result.push({time:f.time,globalMin,lowestVertex:lowVertex,lowestVertexNamedFoot:witness.some(w=>w.region.includes(lowVertex)),soleMinimum:namedMinimum,renderGap,globalMinCorrection:rootCorrection,penetration:globalMin< -penetrationTolerance,soleGapAfterGlobalMin:renderGap>contactTolerance,soles,drift});
 }
 return {ok:true,samples:result.length,contactTolerance,penetrationTolerance,rows:result,summary:{
   worstRawPenetration:Math.max(0,...result.map(x=>-x.globalMin)),
   worstNamedSoleGap:Math.max(...result.map(x=>x.renderGap)),
   nonFootLowestFrames:result.filter(x=>!x.lowestVertexNamedFoot).length,
   soleGapFrames:result.filter(x=>x.soleGapAfterGlobalMin).length,
   rawPenetrationFrames:result.filter(x=>x.penetration).length,
   explicitStanceDrift:Object.keys(maxDrift).length?maxDrift:null,
   note:'Raw local pose measurements; not a foot skating verdict unless explicit stance/root trajectory supplied. No gameplay or pose changed.'
 }};
}
