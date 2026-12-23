// Pure presentation: no gameplay health, respawn time, damage or RNG changes.
const clamp01=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp01(x);return t*t*(3-2*t)};
export function deathVisual(age){
 const t=Number.isFinite(age)?age:0;
 return {alpha:1-smooth((t-.65)/.85),particleAlpha:smooth((t-.46)/.25)*(1-smooth((t-1.18)/.32))};
}
export function corpseLift(gap,age){
 if(!Number.isFinite(gap))return 0;
 // The body may fall naturally, but must not penetrate the ground.
 if(gap<.6)return .6-gap;
 // When the fall is well underway, gently settle a floating corpse.
 return age<=.65?0:-Math.min(12,gap-.6)*smooth((age-.65)/.5);
}
export function deathMote(id,i,age){
 const u=clamp01((age-.46)/1.04);
 const a=(id*.893+i*2.39996323)%(Math.PI*2),r=8+((i*17+id*11)%19)*.45+u*(13+(i%3)*4);
 return {x:Math.cos(a)*r,z:Math.sin(a)*r,y:2+u*(27+(i%4)*9),size:1.6+(i%3)*.55};
}
// Sample all body regions, not just soles. Dominant-bone extrema protect limbs
// while the compact spatial grid covers blended joints and clothing.
export function selectCorpseProbes(p,idx,weights,extraIdx=null,extraWeights=null){
 if(!p?.length||!idx||!weights)return [];
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],grid=new Map(),byBone=new Map(),out=new Set();
 for(let i=0;i<p.length;i++)lo[i%3]=Math.min(lo[i%3],p[i]),hi[i%3]=Math.max(hi[i%3],p[i]);
 for(let i=0;i<p.length;i+=3){
  const k=i/3*4;let bone=0,best=0;
  for(let j=0;j<4;j++){if(weights[k+j]>best){best=weights[k+j];bone=idx[k+j]}if(extraWeights&&extraWeights[k+j]>best){best=extraWeights[k+j];bone=extraIdx[k+j]}}
  let ext=byBone.get(bone);if(!ext){ext=[i,i,i,i,i,i];byBone.set(bone,ext)}
  for(let axis=0;axis<3;axis++){if(p[i+axis]<p[ext[axis*2]+axis])ext[axis*2]=i;if(p[i+axis]>p[ext[axis*2+1]+axis])ext[axis*2+1]=i}
  const cell=(axis,n)=>Math.min(n-1,Math.floor(n*(p[i+axis]-lo[axis])/Math.max(.00001,hi[axis]-lo[axis])));
  const key=cell(0,4)*24+cell(1,6)*4+cell(2,4),pair=grid.get(key)||[i,i];
  if(p[i+1]<p[pair[0]+1])pair[0]=i;if(p[i+1]>p[pair[1]+1])pair[1]=i;grid.set(key,pair);
 }
 for(const group of byBone.values())for(const i of group)out.add(i);
 for(const pair of grid.values())for(const i of pair)out.add(i);
 return [...out];
}
export function corpseGap({p,idx,weights,extraIdx,extraWeights,probes,matrices,world:w,height}){
 let gap=Infinity;
 for(const i of probes){
  let x=0,y=0,z=0;const k=i/3*4;
  for(let j=0;j<8;j++){
   const f=j<4?weights[k+j]:extraWeights?.[k+j-4];if(!f)continue;
   const n=(j<4?idx[k+j]:extraIdx[k+j-4])*16;
   x+=f*(p[i]*matrices[n]+p[i+1]*matrices[n+4]+p[i+2]*matrices[n+8]+matrices[n+12]);
   y+=f*(p[i]*matrices[n+1]+p[i+1]*matrices[n+5]+p[i+2]*matrices[n+9]+matrices[n+13]);
   z+=f*(p[i]*matrices[n+2]+p[i+1]*matrices[n+6]+p[i+2]*matrices[n+10]+matrices[n+14]);
  }
  const X=x*w[0]+y*w[4]+z*w[8]+w[12],Y=x*w[1]+y*w[5]+z*w[9]+w[13],Z=x*w[2]+y*w[6]+z*w[10]+w[14];
  gap=Math.min(gap,Y-height(X,Z));
 }
 return gap;
}
export function makeCorpseContact(meshes,root,height,audit=false){
 const records=[];
 for(const mesh of meshes){
  const p=mesh.getVerticesData('position'),idx=mesh.getVerticesData('matricesIndices'),weights=mesh.getVerticesData('matricesWeights');
  if(!p||!idx||!weights)continue;
  const extraIdx=mesh.getVerticesData('matricesIndicesExtra'),extraWeights=mesh.getVerticesData('matricesWeightsExtra');
  const probes=selectCorpseProbes(p,idx,weights,extraIdx,extraWeights);
  const all=audit?Array.from({length:p.length/3},(_,i)=>i*3):null;
  if(probes.length)records.push({mesh,p,idx,weights,extraIdx,extraWeights,probes,all});
 }
 return age=>{
  let gap=Infinity,full=Infinity,probeCount=0;
  for(const {mesh,p,idx,weights,extraIdx,extraWeights,probes,all} of records){
   const sk=mesh.skeleton;if(!sk)continue;sk.prepare(true);
   const matrices=sk.getTransformMatrices(mesh),world=mesh.computeWorldMatrix(true).m;
   const common={p,idx,weights,extraIdx,extraWeights,matrices,world,height};
   gap=Math.min(gap,corpseGap({...common,probes}));probeCount+=probes.length;
   // Full CPU skin scan is intentionally restricted to the controlled audit.
   if(all)full=Math.min(full,corpseGap({...common,probes:all}));
  }
  if(!Number.isFinite(gap))return null;
  const lift=corpseLift(gap,age);
  if(Number.isFinite(lift))root.position.y+=lift;
  return {probes:probeCount,gap,lift,corrected:gap+lift,fullGap:Number.isFinite(full)?full+lift:null};
 };
}
if(typeof window!=='undefined')window.ClassicHeroDeath=Object.freeze({deathVisual,deathMote});
