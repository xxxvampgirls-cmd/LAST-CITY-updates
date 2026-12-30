// Existing paired Temple1 foundations only. Fit six exact original bottom
// boxes (slab, three stairs, two posts); no added geometry/props or XZ changes.
import {SHRINE_CONTACT_SITES,SHRINE_FOUNDATION_GROUPS,verifyShrineContactSource} from './ordinary-shrine-contact-v2.mjs';
const finite=Number.isFinite,near=(a,b,t=1e-5)=>finite(a)&&Math.abs(a-b)<=t,reject=reason=>({ok:false,reason}),world=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]],sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const ordinaryShrineSite=a=>a?.asset==='shrine'?SHRINE_CONTACT_SITES.find(s=>Math.hypot(a.x-s.x,(a.z??a.y)-s.z)<.001&&near(a.r,s.r)):null;
export function ordinaryShrineMatrix(v,a,info){
 if(!ordinaryShrineSite(a)||!v?.land||!info||!(info.h>0&&info.span>0))return null;
 const scale=Math.min(a.height/info.h,a.r*2.08/info.span),sx=(a.sx||scale)*(a.gardenNarrowX||1),sy=(a.sy||Math.min(a.height/info.h,scale*1.34))*(a.integratedHeightScale||1),sz=(a.sz||scale)*(a.gardenNarrowZ||1),co=Math.cos(a.angle),si=Math.sin(a.angle),cx=info.cx*sx,cz=info.cz*sz,ground=(a.base??v.land(a.x,a.y))-(a.gardenSink||0);
 return [sx*co,0,-sx*si,0,0,sy,0,0,sz*si,0,sz*co,0,a.x-cx*co-cz*si,ground-info.minY*sy-(a.base==null?.45:0),a.y+cx*si-cz*co,1];
}
const corner=(x,z,lo,hi)=> (near(x,hi[0])?1:0)+(near(z,hi[2])?2:0);
function roleData(src,group){
 const [name,start,lo,hi]=group,P=src.positions,I=src.indices,ids=new Set(),bottomFaces=[],bottomIds=new Set(),triIds=[];
 for(let t=start;t<start+12;t++){const v=Array.from(I.slice(t*3,t*3+3)),pts=v.map(i=>Array.from(P.slice(i*3,i*3+3)));triIds.push(...v);for(let j=0;j<3;j++)if(near(pts[j][1],0))ids.add(v[j]);if(pts.every(p=>near(p[1],0))){bottomFaces.push(v.map(i=>corner(P[i*3],P[i*3+2],lo,hi)));v.forEach(i=>bottomIds.add(i));}}
 if(bottomFaces.length!==2||ids.size<4||new Set(bottomFaces.flat()).size!==4)return null;
 return {name,start,lo,hi,ids,bottomIds,bottomFaces,triIds};
}
const corners=g=>[[g.lo[0],g.lo[2]],[g.hi[0],g.lo[2]],[g.lo[0],g.hi[2]],[g.hi[0],g.hi[2]]];
function weights(g,x,z){
 const u=(x-g.lo[0])/(g.hi[0]-g.lo[0]),v=(z-g.lo[2])/(g.hi[2]-g.lo[2]),P=[[0,0],[1,0],[0,1],[1,1]];
 for(const ids of g.bottomFaces){const [a,b,c]=ids.map(i=>P[i]),den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),t=((b[1]-c[1])*(u-c[0])+(c[0]-b[0])*(v-c[1]))/den,s=((c[1]-a[1])*(u-c[0])+(a[0]-c[0])*(v-c[1]))/den,q=1-t-s;if(Math.min(t,s,q)>=-1e-6)return {ids,w:[t,s,q]}}
 return null;
}
function sampleRole(g,m,height){
 const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]),nx=Math.ceil((g.hi[0]-g.lo[0])*sx/2.5),nz=Math.ceil((g.hi[2]-g.lo[2])*sz/2.5),samples=[];
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=g.lo[0]+(g.hi[0]-g.lo[0])*i/nx,z=g.lo[2]+(g.hi[2]-g.lo[2])*j/nz,[wx,,wz]=world(m,x,0,z),h=height(wx,wz),w=weights(g,x,z);if(!finite(h)||!w)return null;samples.push({local:[x,z],x:wx,z:wz,terrainY:h,...w,edge:i===0||j===0||i===nx||j===nz});}
 return samples;
}
function fitRole(g,m,height){
 const samples=sampleRole(g,m,height);if(!samples)return null;const sy=m[5],base=m[13];
 const y=corners(g).map(([x,z])=>{const [wx,,wz]=world(m,x,0,z),h=height(wx,wz);return finite(h)?Math.min(0,(h-base-.72)/sy):NaN});
 if(y.some(x=>!finite(x)))return null;
 const adjustment=[0,0,0,0],evaluate=(s,Y)=>s.ids.reduce((n,i,j)=>n+Y[i]*s.w[j],0);
 for(const s of samples){const d=evaluate(s,y)-(s.terrainY-base-.72)/sy;if(d>0)for(const i of s.ids)adjustment[i]=Math.max(adjustment[i],d);}
 const result=y.map((q,i)=>q-adjustment[i]);
 return {result,samples,eval:evaluate,supportTopClearance:base+g.hi[1]*sy-Math.max(...samples.map(s=>s.terrainY))};
}
function oldNormalForTriangle(src,I,t){const pts=Array.from(I.slice(t*3,t*3+3),i=>Array.from(src.positions.slice(i*3,i*3+3))),N=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])),len=Math.hypot(...N);if(len<1e-8)return null;return N.map(x=>x/len);}
export function buildOrdinaryShrinePair({source,sites}){
 try{
 const P=source?.positions,I=source?.indices,N=source?.normals;if(!verifyShrineContactSource(P,I)||N?.length!==P.length||source.colors?.length!==P.length/3*4)return reject('exact Temple1 source/attribute guard');
 if(!Array.isArray(sites)||sites.length!==2||new Set(sites.map(q=>ordinaryShrineSite(q.site)?.id)).size!==2)return reject('exact pair missing');
 for(const q of sites){const S=ordinaryShrineSite(q.site);if(!S||q.matrix?.length!==16||q.matrix.some((v,i)=>!near(v,S.matrix[i],.003))||typeof q.height!=='function'||!q.nativeTerrainMeshes?.length)return reject('exact source site/matrix/native sampler');}
 const g=SHRINE_FOUNDATION_GROUPS.map(x=>roleData(source,x));if(g.some(x=>!x))return reject('foundation role guard');
 const data={positions:Float32Array.from(P),normals:Float32Array.from(N),colors:Float32Array.from(source.colors),indices:ArrayBuffer.isView(I)?I.slice():Array.from(I),...(source.uvs?{uvs:Float32Array.from(source.uvs)}:{})};
 const reports=[],allIds=new Set(),allRoleTriangleIds=new Set(g.flatMap(x=>Array.from({length:12},(_,i)=>x.start+i)));
 for(const role of g){
  const fits=sites.map(q=>fitRole(role,q.matrix.map(Math.fround),q.height));if(fits.some(f=>!f||f.supportTopClearance<.30))return reject('insufficient role terrain/top clearance '+role.name);
  // Common mesh, independently fitted at both actual sites. Round below the
  // tighter local datum, then verify all native samples on both footprints.
  const y=Array.from({length:4},(_,i)=>Math.floor(Math.min(...fits.map(f=>f.result[i]))*1000)/1000);
  if(y.some(v=>!finite(v)||v>0||v< -1.65))return reject('lower extension bound '+role.name);
  for(const i of role.ids){if(allIds.has(i))return reject('shared foundation role vertex');allIds.add(i);data.positions[i*3+1]=y[corner(P[i*3],P[i*3+2],role.lo,role.hi)];}
  const bySite=fits.map((f,j)=>{const q=sites[j],m=q.matrix.map(Math.fround),samples=f.samples.map(s=>({...s,surfaceY:m[13]+m[5]*f.eval(s,y),gap:m[13]+m[5]*f.eval(s,y)-s.terrainY}));return {site:ordinaryShrineSite(q.site).id,maxGap:Math.max(...samples.map(s=>s.gap)),sampleCount:samples.length,topClearance:f.supportTopClearance,samples};});
  if(bySite.some(q=>q.maxGap>-.30))return reject('actual lower footprint gap '+role.name);
  // Side faces remain in their original vertical planes; preserve those
  // normals exactly. Bottom faces are hidden/terrain-conforming, recalculate
  // their shared vertex normals only, retaining source winding sign.
  const sums=new Map();for(let t=role.start;t<role.start+12;t++){
   const ids=Array.from(I.slice(t*3,t*3+3)),pts=ids.map(i=>Array.from(data.positions.slice(i*3,i*3+3))),C=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])),len=Math.hypot(...C),old=oldNormalForTriangle(source,I,t);if(len<1e-8||!old)return reject('degenerate foundation face '+role.name);
   if(ids.every(i=>role.bottomIds.has(i))){const oldN=Array.from(N.slice(ids[0]*3,ids[0]*3+3)),sign=dot(old,oldN)<0?-1:1;for(const i of ids){const q=sums.get(i)||[0,0,0];sums.set(i,q.map((v,k)=>v+sign*C[k]));}}
   else if(dot(C.map(x=>x/len),old)<.9999)return reject('side or top normal changed '+role.name);
  }
  for(const [i,n] of sums){const len=Math.hypot(...n);if(len<1e-8)return reject('bottom normal degenerate');data.normals.set(n.map(x=>x/len),i*3);}
  reports.push({name:role.name,sourceTriangles:12,oldFootprint:role.lo.map((v,i)=>[v,role.hi[i]]),localLowerY:y,bySite});
 }
 // No changed vertex may be referenced outside the exact six source boxes.
 for(let t=0;t<I.length/3;t++)if(!allRoleTriangleIds.has(t)&&Array.from(I.slice(t*3,t*3+3)).some(i=>allIds.has(i)))return reject('lower vertex referenced by protected upper');
 let changed=0;for(let i=0;i<P.length;i++){if(i%3!==1&&data.positions[i]!==P[i])return reject('unexpected XZ mutation');if(data.positions[i]!==P[i])changed++}
 if(!changed)return reject('no foundation correction needed');
 return {ok:true,data,sites:new Map(sites.map(q=>[ordinaryShrineSite(q.site).id,Array.from(q.matrix)])),report:{scope:'two exact ordinary shrines, shared lower-fit geometry',roles:reports,changedPositionComponents:changed,triangles:I.length/3,vertices:P.length/3,newProps:0,newMaterials:0,newTextures:0,addedOpaqueBatches:1,potentialGhostBatches:1,potentialLightPanelBatches:1,sourceUpperExact:true,strategicMatricesUnchanged:true}};
 }catch(e){return reject(String(e.message||e))}
}

// Actual visible candidate proof after existing camera frame; never changes scene.
export function captureOrdinaryShrineGround({B,scene,batches,siteId,createTerrain}){
 const list=(batches||[]).filter(b=>b.ordinaryShrineGround?.sites.has(siteId));if(list.length!==1)return reject('paired candidate absent or ambiguous');
 const b=list[0],q=b.ordinaryShrineGround,m=b.mesh,a=b.items.find(a=>ordinaryShrineSite(a)?.id===siteId),index=b.shown?.indexOf(a),storage=m._thinInstanceDataStorage?.matrixData;
 if(index<0||index>=m.thinInstanceCount||!m.isEnabled()||!m.isVisible||!(storage instanceof Float32Array))return reject('target candidate not visible opaque');
 const matrix=Array.from(storage.subarray(index*16,(index+1)*16)),expected=q.sites.get(siteId);if(matrix.some((v,i)=>!near(v,Math.fround(expected[i]),1e-6)))return reject('candidate native transform drift');
 if(Array.from(m.getWorldMatrix().m).some((v,i)=>!near(v,i%5===0?1:0)))return reject('parent transform drift');
 const kinds={positions:B.VertexBuffer.PositionKind,normals:B.VertexBuffer.NormalKind,colors:B.VertexBuffer.ColorKind,uvs:B.VertexBuffer.UVKind};
 for(const [k,data] of Object.entries(q.data)){const actual=k==='indices'?m.getIndices():m.getVerticesData(kinds[k]);if(actual?.length!==data.length||Array.from(actual).some((v,i)=>!near(v,data[i],1e-6)))return reject('actual native geometry mismatch '+k);}
 const native=createTerrain(B,scene,{x:a.x,z:a.y,radius:130});if(!native?.terrainMeshes?.length)return reject('actual native terrain missing');
 const roles=[];for(const role of q.report.roles){const S=role.bySite.find(s=>s.site===siteId);if(!S)return reject('role proof missing');let gap=-Infinity;for(const sample of S.samples){const h=native.height(sample.x,sample.z);if(!finite(h))return reject('actual terrain witness missing');gap=Math.max(gap,sample.surfaceY-h);}
 roles.push({name:role.name,maxGap:gap,samples:S.samples.length,topClearance:S.topClearance});}
 return {ok:roles.every(r=>r.maxGap<-.30),siteId,matrix,thinIndex:index,triangles:q.data.indices.length/3,vertices:q.data.positions.length/3,roles,terrainMeshes:native.terrainMeshes,frameId:scene.getFrameId?.()};
}
