// Third-person-only narrow phase for existing tree ghost batches.
// Prepare once from actual tree geometry, bounded local grid per LOD.
// No new scene resources, no per-frame mesh traversal, no GPU pass.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const eps=1e-8;
export function buildTreeCoverage(positions,lods,{cells=9,maxReferences=120000,maxTriangles=10000}={}){
 if(!positions||positions.length%3||positions.length<9||!Array.isArray(lods)||!lods.length)return null;
 const count=positions.length/3,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<positions.length;i++){const p=positions[i],a=i%3;if(!Number.isFinite(p))return null;lo[a]=Math.min(lo[a],p);hi[a]=Math.max(hi[a],p)}
 const span=hi.map((v,i)=>v-lo[i]);if(span.some(v=>v<eps))return null;
 const largest=Math.max(...span),N=clamp(Math.trunc(cells),4,12),dims=span.map(v=>clamp(Math.ceil(v/largest*N),3,N)),step=span.map((v,i)=>v/dims[i]),total=dims[0]*dims[1]*dims[2];
 const cell=(x,a)=>clamp(Math.floor((x-lo[a])/step[a]),0,dims[a]-1);
 const grids=[];let bytes=0,refs=0;
 for(const indices of lods){
  if(!indices||indices.length%3||!indices.length||indices.length/3>maxTriangles)return null;
  const tri=indices.length/3,bins=Array.from({length:total},()=>[]);
  let nr=0;
  for(let t=0;t<tri;t++){
   const a=indices[t*3],b=indices[t*3+1],c=indices[t*3+2];if(Math.max(a,b,c)>=count||Math.min(a,b,c)<0)return null;
   const mn=[],mx=[];
   for(let axis=0;axis<3;axis++){
    const p=positions[a*3+axis],q=positions[b*3+axis],r=positions[c*3+axis],pad=step[axis]*1e-6;
    mn.push(cell(Math.min(p,q,r)-pad,axis));mx.push(cell(Math.max(p,q,r)+pad,axis));
   }
   for(let z=mn[2];z<=mx[2];z++)for(let y=mn[1];y<=mx[1];y++)for(let x=mn[0];x<=mx[0];x++){
    if(++nr>maxReferences)return null;bins[x+dims[0]*(y+dims[1]*z)].push(t);
   }
  }
  const offsets=new Uint32Array(total+1),ids=new Uint16Array(nr);let p=0;
  for(let i=0;i<total;i++){offsets[i]=p;ids.set(bins[i],p);p+=bins[i].length}offsets[total]=p;
  const visited=new Uint32Array(tri);bytes+=offsets.byteLength+ids.byteLength+visited.byteLength;refs+=nr;
  grids.push({indices,offsets,ids,visited,epoch:0,triangles:tri});
 }
 return {positions,lo,hi,dims,step,grids,report:{levels:grids.length,cells:total,references:refs,bytes,vertices:count}};
}
// Babylon instance matrix is column-major. Convert game coordinates (x,y=map,z=elevation) to local.
// Handles rotation, nonuniform scale, and shear; reject singular/nonaffine matrices.
function invertPoint(M,p){
 const a=M[0],b=M[4],c=M[8],d=M[1],e=M[5],f=M[9],g=M[2],h=M[6],i=M[10],det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);
 if(!Number.isFinite(det)||Math.abs(det)<eps)return null;
 const x=p.x-M[12],y=p.z-M[13],z=p.y-M[14],r=1/det;
 return [(x*(e*i-f*h)+y*(c*h-b*i)+z*(b*f-c*e))*r,(x*(f*g-d*i)+y*(a*i-c*g)+z*(c*d-a*f))*r,(x*(d*h-e*g)+y*(b*g-a*h)+z*(a*e-b*d))*r];
}
function hitTri(p,ix,t,o,d,tStart,tEnd){
 const ai=ix[t*3]*3,bi=ix[t*3+1]*3,ci=ix[t*3+2]*3;
 const ax=p[ai],ay=p[ai+1],az=p[ai+2],e1x=p[bi]-ax,e1y=p[bi+1]-ay,e1z=p[bi+2]-az,e2x=p[ci]-ax,e2y=p[ci+1]-ay,e2z=p[ci+2]-az;
 const hx=d[1]*e2z-d[2]*e2y,hy=d[2]*e2x-d[0]*e2z,hz=d[0]*e2y-d[1]*e2x;
 const det=e1x*hx+e1y*hy+e1z*hz;if(Math.abs(det)<eps)return false;
 const f=1/det,sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az,u=f*(sx*hx+sy*hy+sz*hz);if(u<-eps||u>1+eps)return false;
 const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x;
 const v=f*(d[0]*qx+d[1]*qy+d[2]*qz);if(v<-eps||u+v>1+eps)return false;
 const r=f*(e2x*qx+e2y*qy+e2z*qz);return r>=tStart-eps&&r<=tEnd+eps;
}
// Bounded DDA over occupied cells. Return miss on budget exhaustion; never fade based on broad bounds alone.
// The result is exact triangle intersection (not alpha-texture coverage).
export function rayTreeCoverage(coverage,level,matrix,eye,endpoint,{maxTests=144,maxCells=42}={}){
 const result={hit:false,tests:0,cells:0,capped:false};const g=coverage?.grids?.[level];if(!g||!matrix||matrix.length!==16)return result;
 if(matrix[3]!==0||matrix[7]!==0||matrix[11]!==0||matrix[15]!==1)return result;
 const o=invertPoint(matrix,eye),p=invertPoint(matrix,endpoint);if(!o||!p||[...o,...p].some(v=>!Number.isFinite(v)))return result;
 const d=p.map((v,i)=>v-o[i]),{lo,hi,dims,step}=coverage;let enter=.035,exit=.985;
 // Clip sightline to exact local geometry AABB before traversing.
 for(let a=0;a<3;a++){
  if(Math.abs(d[a])<eps){if(o[a]<lo[a]||o[a]>hi[a])return result;continue}
  let t0=(lo[a]-o[a])/d[a],t1=(hi[a]-o[a])/d[a];if(t0>t1)[t0,t1]=[t1,t0];enter=Math.max(enter,t0);exit=Math.min(exit,t1);if(enter>exit)return result;
 }
 const t=enter+Math.min(1e-7,(exit-enter)*.25),q=o.map((v,i)=>v+d[i]*t),C=q.map((v,i)=>clamp(Math.floor((v-lo[i])/step[i]),0,dims[i]-1));
 const dir=d.map(v=>Math.abs(v)<eps?0:v>0?1:-1),delta=d.map((v,i)=>dir[i]?Math.abs(step[i]/v):Infinity),next=C.map((v,i)=>dir[i]?(lo[i]+step[i]*(v+(dir[i]>0?1:0))-o[i])/d[i]:Infinity);
 g.epoch=(g.epoch+1)>>>0;if(g.epoch===0){g.visited.fill(0);g.epoch=1}
 for(let j=0;j<maxCells;j++){
  if(C.some((v,i)=>v<0||v>=dims[i]))return result;
  result.cells++;
  const cell=C[0]+dims[0]*(C[1]+dims[1]*C[2]);
  for(let k=g.offsets[cell];k<g.offsets[cell+1];k++){
   const id=g.ids[k];if(g.visited[id]===g.epoch)continue;
   if(result.tests>=maxTests){result.capped=true;return result}
   g.visited[id]=g.epoch;result.tests++;
   if(hitTri(coverage.positions,g.indices,id,o,d,enter,exit)){result.hit=true;return result}
  }
  const tm=Math.min(...next);if(!Number.isFinite(tm)||tm>=exit-eps)return result;
  for(let i=0;i<3;i++)if(next[i]<=tm+eps){C[i]+=dir[i];next[i]+=delta[i]}
 }
 result.capped=true;return result;
}
// Only invoke after existing cheap cylinder test. Use selected LOD + coarser fallback
// through caller's actual b.level; on LOD change invalidate next visibility update.
// 2 centre rays + 2 lateral head rays, budget shared across all rays.
export function thirdTreeCoverageOccludes(coverage,level,matrix,hero,eye,heroGround,{maxTests=192,maxCells=72,lateral=8}={}){
 let tests=0,cells=0,capped=false;const dx=hero.x-eye.x,dy=hero.y-eye.y,dist=Math.hypot(dx,dy);
 if(!(dist>5)||!Number.isFinite(heroGround))return {hit:false,tests,cells,capped};
 for(const [height,side] of [[35,0],[20,0],[35,-lateral],[35,lateral]]){
  const q={x:hero.x-dy/dist*side,y:hero.y+dx/dist*side,z:heroGround+height};
  const r=rayTreeCoverage(coverage,level,matrix,eye,q,{maxTests:maxTests-tests,maxCells:maxCells-cells});
  tests+=r.tests;cells+=r.cells;capped||=r.capped;
  if(r.hit)return {hit:true,tests,cells,capped};
  if(tests>=maxTests||cells>=maxCells)break;
 }
 return {hit:false,tests,cells,capped};
}

// Safe across same-frame LOD changes: require triangle hit in every existing LOD.
// Active LOD first; if any LOD misses or budget expires the tree stays opaque.
// This deliberately favors no false-positive fade over fading a sparse silhouette.
export function thirdTreeCoverageStable(coverage,activeLevel,matrix,hero,eye,heroGround,{maxTests=192,maxCells=128,lateral=8}={}){
 const levels=coverage?.grids?.length||0;if(!levels||activeLevel<0||activeLevel>=levels)return {hit:false,tests:0,cells:0,capped:false,levelsChecked:0};
 let tests=0,cells=0,capped=false,levelsChecked=0;
 const order=[activeLevel];for(let i=0;i<levels;i++)if(i!==activeLevel)order.push(i);
 for(const l of order){
  if(tests>=maxTests||cells>=maxCells)return {hit:false,tests,cells,capped:true,levelsChecked};
  const r=thirdTreeCoverageOccludes(coverage,l,matrix,hero,eye,heroGround,{maxTests:maxTests-tests,maxCells:maxCells-cells,lateral});
  tests+=r.tests;cells+=r.cells;capped||=r.capped;levelsChecked++;
  if(!r.hit)return {hit:false,tests,cells,capped,levelsChecked};
 }
 return {hit:true,tests,cells,capped,levelsChecked};
}
