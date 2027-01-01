// Read-only QA helper for existing House1 site. Use existing native terrain probe;
// no runtime geometry write and no synthetic terrain claim.
const SITE={x:431,z:3066},UPPER=3574,TRIS=4246;
const near=(a,b,t=1e-6)=>Number.isFinite(a)&&Math.abs(a-b)<=t;
function world(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]}
export function sampleSupport(p,ix,m,height){
 if(p.length!==TRIS*9||ix.length!==TRIS*3||m.length!==16||!near(m[12],SITE.x,.01)||!near(m[14],3068.480712890625,.01)||!near(m[13],32.924842834472656,.01))throw Error('exact House1 site/geometry drift');
 const rows=[],groups=[...Array.from({length:3},(_,i)=>({kind:'stair',index:i,t:i*12})),...Array.from({length:56},(_,i)=>({kind:'foundation',index:i,t:UPPER+i*12}))];
 for(const g of groups){
  const vertices=Array.from(ix.slice(g.t*3,(g.t+12)*3),k=>[p[k*3],p[k*3+1],p[k*3+2]]);
  const low=Math.min(...vertices.map(v=>v[1])),high=Math.max(...vertices.map(v=>v[1])),samples=[],seen=new Set();
  for(let t=0;t<12;t++){
   const [a,b,c]=vertices.slice(t*3,t*3+3);
   if(![a,b,c].every(v=>near(v[1],low,1e-5)))continue;
   for(let i=0;i<=4;i++)for(let j=0;j<=4-i;j++){
    const u=i/4,v=j/4,q=world(m,a.map((x,k)=>x*(1-u-v)+b[k]*u+c[k]*v)),id=q.map(x=>x.toFixed(5)).join(':');
    if(seen.has(id))continue;seen.add(id);const ground=height(q[0],q[2]);samples.push({x:q[0],z:q[2],supportY:q[1],terrainY:ground,gap:Number.isFinite(ground)?q[1]-ground:null});
   }
  }
  if(samples.length<15)throw Error('bottom-face witness missing '+g.kind+':'+g.index);
  const vals=samples.filter(s=>Number.isFinite(s.gap)),max=vals.length?Math.max(...vals.map(s=>s.gap)):null,min=vals.length?Math.min(...vals.map(s=>s.gap)):null;
  rows.push({...g,localLow:low,localHigh:high,groundContactExpected:low<.01,samples,maxGap:max,minGap:min,missing:samples.length-vals.length});
 }
 return{scope:'actual existing support bottom surfaces only, not full silhouette/ground-contact acceptance',groups:rows,points:rows.reduce((s,r)=>s+r.samples.length,0),missing:rows.reduce((s,r)=>s+r.missing,0),groundSupportGroups:rows.filter(r=>r.groundContactExpected).length,aboveGround:rows.filter(r=>r.groundContactExpected&&r.maxGap!==null&&r.maxGap>.75).map(r=>({kind:r.kind,index:r.index,maxGap:r.maxGap}))};
}
export function nativeHouseProbe(B,scene,status,createNativeTerrainHeight){
 const r=status?.codex228House;if(!r?.applied||r.actualTriangles!==TRIS||r.instances!==1)throw Error('original exact house guard not active');
 const mesh=scene.getMeshByName('classic / house:codex228-reference');
 if(!mesh||mesh.getTotalIndices()!==TRIS*3||mesh.getTotalVertices()!==TRIS*3||mesh.thinInstanceCount!==1)throw Error('actual house not visible in source batch; use legal approach');
 const current=mesh.thinInstanceGetWorldMatrices()?.[0]?.m;
 if(!current||current.some((x,i)=>!near(x,r.actualMatrix[i],1e-4)))throw Error('actual thin matrix differs');
 const native=createNativeTerrainHeight(B,scene,{x:SITE.x,z:SITE.z,radius:130});if(!native.terrainMeshes.length)throw Error('no terrain meshes');
 const answer=sampleSupport(mesh.getVerticesData(B.VertexBuffer.PositionKind),mesh.getIndices(),current,native.height);
 return {...answer,site:SITE,matrix:Array.from(current),terrainMeshes:native.terrainMeshes};
}
