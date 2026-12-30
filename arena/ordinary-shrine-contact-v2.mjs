// One-shot read-only guard for two ordinary Temple1 shrine instances, not
// west shrine portal or other buildings. Native terrain triangle sampler only.
export const SHRINE_CONTACT_SITES=Object.freeze([
 {id:'ordinary-shrine-west',x:724.1256185494964,z:551.4446459656789,r:28.48,matrix:[-8.346546743901408,0,2.8144140197440595,0,0,8.808278425587098,0,0,-2.8144140197440595,0,-8.346546743901408,0,724.7156192933631,28.4364851522496,553.1943774384025,1]},
 {id:'ordinary-shrine-east',x:2275.8743814505037,z:2448.555354034321,r:28.48,matrix:[8.346546743901408,0,-2.8144140197440586,0,0,8.808278425587098,0,0,2.8144140197440586,0,8.346546743901408,0,2275.284380706637,28.436485152249528,2446.805622561598,1]}
]);
export const SHRINE_FOUNDATION_GROUPS=Object.freeze([
 ['slab',0,[-2.225,0,-1.975],[2.225,.44,1.975]],
 ['stair-1',12,[-.85,0,1.74],[.85,.42,2.08]],
 ['stair-2',24,[-.85,0,2.04],[.85,.28,2.38]],
 ['stair-3',36,[-.85,0,2.34],[.85,.14,2.68]],
 ['post-left',6452,[-2.44,0,2.26],[-2.16,3.24,2.54]],
 ['post-right',6652,[2.16,0,2.26],[2.44,3.24,2.54]],
]);
const finite=Number.isFinite,near=(a,b,t=1e-5)=>finite(a)&&Math.abs(a-b)<=t,reject=reason=>({ok:false,reason}),world=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
export function verifyShrineContactSource(P,I){
 if(P?.length!==13673*3||I?.length!==6676*3)return false;
 let sum=0,squares=0;for(let i=0;i<P.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const x=P[i+k];if(!finite(x))return false;h=Math.imul(h^Math.round((k===1?x:Math.abs(x))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}if(sum!==278406493||squares!==2697266437)return false;
 for(const [name,start,lo,hi] of SHRINE_FOUNDATION_GROUPS){const corners=new Set(),planes=new Map();for(let j=start*3;j<(start+12)*3;j+=3){const v=Array.from(I.slice(j,j+3),i=>Array.from(P.slice(i*3,i*3+3)));if(v.some(p=>p.length!==3||p.some((x,k)=>!near(x,lo[k])&&!near(x,hi[k]))))return false;for(const p of v)corners.add(p.map((x,k)=>near(x,lo[k])?0:1).join(','));const axis=[0,1,2].filter(k=>v.every(p=>near(p[k],v[0][k])));if(axis.length!==1)return false;const k=axis[0],key=k+':'+(near(v[0][k],lo[k])?0:1);planes.set(key,(planes.get(key)||0)+1)}if(corners.size!==8||planes.size!==6||[...planes.values()].some(n=>n!==2))return false;}
 return true;
}
export function captureOrdinaryShrineContact(B,scene,{siteId,createTerrain}={}){
 const S=SHRINE_CONTACT_SITES.find(q=>q.id===siteId);if(!S||typeof createTerrain!=='function')return reject('unsupported site or missing native terrain helper');
 const ms=scene.meshes.filter(m=>m.name==='classic / shrine');if(ms.length!==1)return reject('ordinary shrine source mesh absent/ambiguous');const mesh=ms[0],active=scene.getActiveMeshes();if(!mesh.isEnabled()||!mesh.isVisible||mesh.visibility!==1||!active?.data?.slice(0,active.length).includes(mesh))return reject('ordinary shrine not actually active opaque');
 if(Array.from(mesh.getWorldMatrix().m).some((v,i)=>!near(v,i%5===0?1:0)))return reject('parent transform drift');
 const P=mesh.getVerticesData(B.VertexBuffer.PositionKind),I=mesh.getIndices();if(!verifyShrineContactSource(P,I))return reject('ordinary Temple1 exact geometry/role guard');
 const count=mesh.thinInstanceCount,storage=mesh._thinInstanceDataStorage?.matrixData;if(!count||!(storage instanceof Float32Array)||storage.length<count*16)return reject('active thin instance storage missing');
 const matches=[];for(let i=0;i<count;i++){const m=Array.from(storage.subarray(i*16,(i+1)*16));if(m.every((v,j)=>near(v,Math.fround(S.matrix[j]),.003)))matches.push({matrix:m,index:i})}
 if(matches.length!==1)return reject('visible target matrix absent/ambiguous');
 const {matrix,index}=matches[0],native=createTerrain(B,scene,{x:S.x,z:S.z,radius:130});if(!native?.terrainMeshes?.length||typeof native.height!=='function')return reject('actual native rendered triangle terrain unavailable');
 const sx=Math.hypot(matrix[0],matrix[2]),sz=Math.hypot(matrix[8],matrix[10]),roles=[];
 for(const [name,start,lo,hi] of SHRINE_FOUNDATION_GROUPS){const nx=Math.ceil((hi[0]-lo[0])*sx/2.5),nz=Math.ceil((hi[2]-lo[2])*sz/2.5),samples=[];
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=lo[0]+(hi[0]-lo[0])*i/nx,z=lo[2]+(hi[2]-lo[2])*j/nz,[wx,wy,wz]=world(matrix,x,0,z),h=native.height(wx,wz);if(!finite(h))return reject('native role terrain unavailable '+name);samples.push({local:[x,0,z],position:[wx,wy,wz],terrainY:h,gap:wy-h,edge:i===0||j===0||i===nx||j===nz});}
  const maxGap=Math.max(...samples.map(s=>s.gap)),minGap=Math.min(...samples.map(s=>s.gap)),floorY=matrix[13]+hi[1]*matrix[5];roles.push({name,startTriangle:start,sourceTriangles:12,footprint:lo.map((v,i)=>[v,hi[i]]),maxGap,minGap,maxEdgeGap:Math.max(...samples.filter(s=>s.edge).map(s=>s.gap)),topClearance:floorY-Math.max(...samples.map(s=>s.terrainY)),samples});}
 return {ok:true,siteId,source:'ordinary Temple1_body',scope:'read-only actual active thin matrix and rendered triangle terrain',mesh:mesh.name,vertices:P.length/3,triangles:I.length/3,matrix,thinIndex:index,thinCount:count,terrainMeshes:native.terrainMeshes,roles,frameId:scene.getFrameId?.()};
}
