// Exact south border ornament identified from native day-third frame. Same
// fully exterior source cap, rooted in the existing continuous south ridge.
// Reuse the published north cap algorithm's source identity and design.
import {ridgeFingerprint,modelFingerprint} from './cap-integration.mjs';
const SITE=Object.freeze({asset:'crag',x:2537,y:3171.961683066562,r:124.55205085035414,height:80.40624442789704,angle:.9038858483251239,seed:1807.7904207666406,base:-4});
const MATRIX=[22.5216121673584,0,-28.608402252197266,0,0,36.409664154052734,0,0,28.608402252197266,0,22.5216121673584,0,2540.0400390625,-4,3178.894775390625,1];
const fp=v=>{const s=JSON.stringify(v);let a=2166136261,b=0x9e3779b9;for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
const norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)},sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=x=>Math.max(0,Math.min(1,x));
const point=(p,i)=>Array.from(p.slice(i*3,i*3+3));
const transform=(p,m)=>[m[0]*p[0]+m[8]*p[2]+m[12],m[5]*p[1]+m[13],m[2]*p[0]+m[10]*p[2]+m[14]];
export const southHorizonSite=SITE;
const isSite=a=>a&&Object.keys(SITE).every(k=>a[k]===SITE[k]);
const exact=(a,b,integer=false)=>a?.length===b.length&&Array.from(a).every((v,i)=>integer?v===b[i]:Math.fround(v)===Math.fround(b[i]));
function southSurface(r,x,z){let hit=null;for(let i=2*5940;i<3*5940;i+=3){const ids=[r.indices[i],r.indices[i+1],r.indices[i+2]],[A,B,C]=ids.map(k=>point(r.positions,k));if(x<Math.min(A[0],B[0],C[0])||x>Math.max(A[0],B[0],C[0])||z<Math.min(A[2],B[2],C[2])||z>Math.max(A[2],B[2],C[2]))continue;const d=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(d)<1e-9)continue;const a=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/d,b=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/d,g=1-a-b;if(Math.min(a,b,g)<-1e-7)continue;let n=norm(cross(sub(B,A),sub(C,A)));if(n[1]<0)n=n.map(v=>-v);const y=a*A[1]+b*B[1]+g*C[1],rgb=[0,1,2].map(k=>a*r.colors[ids[0]*4+k]+b*r.colors[ids[1]*4+k]+g*r.colors[ids[2]*4+k]);if(!hit||y>hit.y)hit={y,normal:n,rgb};}return hit;}
export function planSouthHorizonCap(ridge,layout,raw,actual,{enabled=false}={}){
 const no=reason=>({ok:false,applied:false,reason});if(!enabled)return {ok:true,applied:false,reason:'default-off'};
 const prefix={positions:ridge.positions.slice(0,13104),colors:ridge.colors.slice(0,17472),indices:ridge.indices.slice(0,23760)};
 if(ridgeFingerprint(prefix)!=='13104:17472:23760:d7831100:9af571ae'||ridge.positions.length%3||ridge.colors.length!==ridge.positions.length/3*4||ridge.normals.length!==ridge.positions.length||![23760,24696].includes(ridge.indices.length))return no('exact original ridge prefix or existing north cap drift');
 if(!raw||modelFingerprint(raw)!=='63281:19163dfc:458a221d'||fp(Array.from(raw.normals))!=='54093:8fedb4d9:f19951d0'||raw.levels[2].length!==312)return no('exact limestone source drift');
 const rows=layout.filter(a=>a.asset==='crag'&&a.x===SITE.x&&a.y===SITE.y);if(rows.length!==1||!isSite(rows[0])||!isSite(actual)||actual.renderGround!==-4||!exact(actual.matrix,MATRIX))return no('exact exterior source row or native matrix drift');
 const P=Array.from(ridge.positions),C=Array.from(ridge.colors),N=Array.from(ridge.normals),I=Array.from(ridge.indices),src=Array.from(raw.levels[2]),unique=[...new Set(src)],map=new Map(),start=P.length/3,gaps=[];let minZ=Infinity;
 for(const k of unique){const [X,Y,Z]=transform(point(raw.positions,k),MATRIX),q=southSurface(prefix,X,Z);if(!q||Z<3010)return no('support exterior projection absent');minZ=Math.min(minZ,Z);const gap=Y-q.y;gaps.push(gap);map.set(k,P.length/3);P.push(X,Y,Z);const w=clamp((gap+1)/24),shade=.035*w;C.push(...q.rgb.map(v=>clamp(v-shade)),1);const local=point(raw.normals,k),a=norm([MATRIX[0]*local[0]+MATRIX[8]*local[2],MATRIX[5]*local[1],MATRIX[2]*local[0]+MATRIX[10]*local[2]]),blend=.66-.36*w;N.push(...norm(a.map((v,i)=>v*(1-blend)+q.normal[i]*blend)));}
 const crossCount=src.reduce((n,_,i)=>{if(i%3)return n;const gs=src.slice(i,i+3).map(k=>gaps[map.get(k)-start]);return n+Number(Math.min(...gs)<0&&Math.max(...gs)>0)},0);
 if(!crossCount||!gaps.some(g=>g<-1)||!gaps.some(g=>g>1))return no('not a genuine intersecting exterior cap');
 I.push(...src.map(k=>map.get(k)));
 return {ok:true,applied:true,positions:P,colors:C,normals:N,indices:I,report:{site:SITE,matrix:MATRIX,vertices:P.length/3-start,triangles:104,minZ,gapRange:[Math.min(...gaps),Math.max(...gaps)],submergedVertices:gaps.filter(g=>g<0).length,exposedVertices:gaps.filter(g=>g>0).length,crossingTriangles:crossCount,unchangedRidgePrefix:true,removedLimestoneInstances:1,removedCoarseTriangles:104,addedObjects:0,addedMaterials:0,addedDraws:0}};
}
function kinds(m){const g=m.geometry,a=typeof g?.getVertexBuffers==='function'?Object.keys(g.getVertexBuffers()).sort():null,b=typeof g?.getVerticesDataKinds==='function'?g.getVerticesDataKinds().slice().sort():null;if(a&&b&&a.join(',')!==b.join(','))throw Error('geometry owner API disagreement');const q=a??b;if(q?.join(',')!=='color,normal,position'||!q.every(k=>g.isVerticesDataPresent(k)))throw Error('unexpected ridge streams');}
export function applySouthHorizonCap(B,scene,batches,layout,raw,{enabled=false,localContactRequested=false,localContactStatus=null}={}){
 const hold=reason=>({ok:false,applied:false,reason});if(!enabled)return {ok:true,applied:false,reason:'default-off'};
 // Exact published R6 prepareLocalContactBundle returns this specific guard
 // before constructing apply records; no mutation has occurred. Its independent
 // failure remains HOLD; never treat it as an R6/north success.
 const q=localContactStatus,details=q?.details;
 const prewrite=!!(q?.ok===false&&q.reason==='local contact source guard rejected'&&details?.perimeter==='native contact fingerprint mismatch'&&details?.wings==='native fixture identity mismatch'&&details.arch===undefined&&!q.records&&!q.restorationErrors&&!q.report&&!q.applied);
 const r6={requested:!!localContactRequested,ok:q?.ok===true,reason:q?.reason??null,provenPrewriteRejection:prewrite};
 if(localContactRequested&&q?.ok!==true&&!prewrite)return {...hold('unrecognized or possibly mutated localContact state'),r6};
 const rs=scene.meshes.filter(m=>m.name==='cedar ridges'),bs=batches.filter(b=>b.key==='limestone'&&b.mesh.name==='classic / limestone');if(rs.length!==1||bs.length!==1)return hold('exclusive south ridge / limestone owner not found');
 const ridge=rs[0],b=bs[0],mesh=b.mesh,material=ridge.material,stone=mesh.material;let old,plan,priorItems,priorMatrices,priorCount,newItems,nextMatrices,sourceTriangles;
 try{const q=b.ghost;if(!material||ridge.thinInstanceCount||ridge.geometry?.meshes?.length!==1||!q||q.name!=='canopy fade limestone'||q.isEnabled()!==false||!(b.faded instanceof Float32Array)||b.faded.length!==16*b.items.length||b.faded.some(x=>x!==0)||b.far||b.light||b.shown.length||mesh.thinInstanceCount!==b.items.length||b.matrices.length!==16*b.items.length)throw Error('unexpected native limestone setup ownership');kinds(ridge);
  // Verify actual geometry and all four published source LODs; the 104
  // retained cap is never more than the source's visible active LOD.
  if(!raw||!Array.isArray(b.lods)||b.lods.length!==4||!b.lods.every((l,i)=>exact(l,raw.levels[i],true)&&l.length>=312)||!Number.isInteger(b.level)||!b.lods[b.level]||!exact(mesh.getIndices(),b.lods[b.level],true)||mesh.getTotalIndices()!==b.lods[b.level].length||!exact(mesh.getVerticesData(B.VertexBuffer.PositionKind),raw.positions))throw Error('native limestone LOD or vertex source drift');
  sourceTriangles=mesh.getTotalIndices()/3;
  const candidates=b.items.filter(isSite);if(candidates.length!==1)throw Error('one exact authored exterior limestone row required');
  old={positions:Array.from(ridge.getVerticesData(B.VertexBuffer.PositionKind)),colors:Array.from(ridge.getVerticesData(B.VertexBuffer.ColorKind)),normals:Array.from(ridge.getVerticesData(B.VertexBuffer.NormalKind)),indices:Array.from(ridge.getIndices())};plan=planSouthHorizonCap(old,layout,raw,candidates[0],{enabled:true});if(!plan.ok)return {...plan,r6};
  priorItems=b.items.slice();priorMatrices=b.matrices.slice();priorCount=mesh.thinInstanceCount;newItems=priorItems.filter(a=>a!==candidates[0]);nextMatrices=new Float32Array(priorMatrices.length);newItems.forEach((a,i)=>nextMatrices.set(a.matrix,i*16));
 }catch(e){return {...hold(String(e.message||e)),r6};}
 const verify=g=>exact(ridge.getVerticesData(B.VertexBuffer.PositionKind),g.positions)&&exact(ridge.getVerticesData(B.VertexBuffer.ColorKind),g.colors)&&exact(ridge.getVerticesData(B.VertexBuffer.NormalKind),g.normals)&&exact(ridge.getIndices(),g.indices,true);
 const write=g=>{const d=new B.VertexData();Object.assign(d,{positions:g.positions,colors:g.colors,normals:g.normals,indices:g.indices});d.applyToMesh(ridge);ridge.refreshBoundingInfo(true);};let rid=false,bat=false;
 try{rid=true;write(plan);if(!verify(plan)||ridge.material!==material||ridge.getTotalIndices()!==old.indices.length+312)throw Error('ridge cap apply identity/count');bat=true;b.items.splice(0,b.items.length,...newItems);b.matrices.set(nextMatrices);mesh.thinInstanceCount=newItems.length;mesh.thinInstanceBufferUpdated('matrix');mesh.thinInstanceRefreshBoundingInfo(true);if(mesh.thinInstanceCount!==priorCount-1||mesh.material!==stone)throw Error('source limestone suppression mismatch');return {ok:true,applied:true,r6,report:{...plan.report,setupSourceTriangles:sourceTriangles,submittedCostWhenTargetVisible:'104 added ridge triangles minus active limestone level (104–416)',worstCaseWhenTargetCulled:104},beforeCount:priorCount,afterCount:newItems.length};
 }catch(e){const errors=[];if(bat)try{b.items.splice(0,b.items.length,...priorItems);b.matrices.set(priorMatrices);mesh.thinInstanceCount=priorCount;mesh.thinInstanceBufferUpdated('matrix');mesh.thinInstanceRefreshBoundingInfo(true);if(mesh.thinInstanceCount!==priorCount)throw Error('count restore');}catch(x){errors.push(String(x.message||x));}if(rid)try{write(old);ridge.material=material;if(!verify(old))throw Error('ridge restore');}catch(x){errors.push(String(x.message||x));}if(errors.length)throw Error('south cap rollback failed '+errors.join('; '));return {...hold(String(e.message||e)),r6};}
}
