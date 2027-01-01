// Opt-in integration of three exact native confirmed north basalt outcrops.
// Preserve actual world silhouette and intersection; no terrain raise, no other
// object moves. One existing vertex-color ridge mesh, original ridge untouched.
export const CAP_SITES=[[463,-182.5041320528835],[669,-196.1094162836671],[875,-170.76869186200202]];
const MATRIX=[
[-21.31584358215332,0,-44.35679626464844,0,0,49.21270751953125,0,0,44.35679626464844,0,-21.31584358215332,0,473.22283935546875,-4,-182.06752014160156,1],
[36.6516227722168,0,-40.342132568359375,0,0,54.505313873291016,0,0,40.342132568359375,0,36.6516227722168,0,672.8074951171875,-4,-185.43557739257812,1],
[-6.068228721618652,0,25.469532012939453,0,0,26.18244743347168,0,0,-25.469532012939453,0,-6.068228721618652,0,870.9237060546875,-4,-174.37681579589844,1]];
const expectedNormal="54099:8fa2315b:532350da";
const expectedRidge='13104:17472:23760:d7831100:9af571ae',expectedBasalt='62953:a7da7314:e0adc211';
const norm=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d)},sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=x=>Math.max(0,Math.min(1,x));
const fp=v=>{const s=JSON.stringify(v);let a=2166136261,b=0x9e3779b9;for(const q of new TextEncoder().encode(s)){a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}return [s.length,a.toString(16),b.toString(16)].join(':')};
export function ridgeFingerprint({positions,colors,indices}){
 let a=2166136261,b=0x9e3779b9;const dv=new DataView(new ArrayBuffer(4));for(const [arr,isIndex] of [[[90,11],true],[positions,false],[colors,false],[indices,true]])for(const v of arr){if(!Number.isFinite(v))return '';isIndex?dv.setUint32(0,v,true):dv.setFloat32(0,v,true);for(let k=0;k<4;k++){const q=dv.getUint8(k);a=Math.imul(a^q,16777619)>>>0;b=Math.imul((b+q)^0x9e3779b9,2246822519)>>>0;}}return [positions.length,colors.length,indices.length,a.toString(16),b.toString(16)].join(':');
}
export const modelFingerprint=m=>fp([m.bounds,Array.from(m.positions),m.levels.map(x=>Array.from(x))]);
function matrix(a,m){const [[lx,ly,lz],[hx,hy,hz]]=m.bounds,h=hy-ly,span=Math.max(hx-lx,hz-lz),s=Math.min(a.height/h,a.r*2.08/span),sy=Math.min(a.height/h,s*1.34),co=Math.cos(a.angle),si=Math.sin(a.angle),cx=(lx+hx)*.5*s,cz=(lz+hz)*.5*s;return Array.from(Float32Array.from([s*co,0,-s*si,0,0,sy,0,0,s*si,0,s*co,0,a.x-cx*co-cz*si,a.base-ly*sy,a.y+cx*si-cz*co,1]))}
function point(p,i){return Array.from(p.slice(i*3,i*3+3))}
function transform(p,M){return [M[0]*p[0]+M[8]*p[2]+M[12],M[5]*p[1]+M[13],M[2]*p[0]+M[10]*p[2]+M[14]]}
function surface(p,c,ix,x,z){
 // only exact north ridge 1980 triangles; projected barycentric surface.
 let hit=null;
 for(let i=0;i<5940;i+=3){const k0=ix[i]*3,k1=ix[i+1]*3,k2=ix[i+2]*3;if(x<Math.min(p[k0],p[k1],p[k2])||x>Math.max(p[k0],p[k1],p[k2])||z<Math.min(p[k0+2],p[k1+2],p[k2+2])||z>Math.max(p[k0+2],p[k1+2],p[k2+2]))continue;const ids=[ix[i],ix[i+1],ix[i+2]],[A,B,C]=ids.map(k=>point(p,k)),den=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(den)<1e-9)continue;
 const a=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/den,b=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/den,g=1-a-b;if(Math.min(a,b,g)<-1e-7)continue;
 let normal=norm(cross(sub(B,A),sub(C,A)));if(normal[1]<0)normal=normal.map(v=>-v);
 const h=a*A[1]+b*B[1]+g*C[1],rgb=[0,1,2].map(k=>a*c[ids[0]*4+k]+b*c[ids[1]*4+k]+g*c[ids[2]*4+k]);
 if(!hit||h>hit.y)hit={y:h,normal,rgb};
 }
 return hit;
}
export function mergeHorizonCaps(ridge,layout,basalt,{enabled=false}={}){
 const hold=reason=>({ok:false,applied:false,reason});
 if(!enabled)return {ok:true,applied:false,reason:'default-off'};
 if(ridgeFingerprint(ridge)!==expectedRidge||modelFingerprint(basalt)!==expectedBasalt||fp(Array.from(basalt.normals))!==expectedNormal)return hold('exact ridge or basalt source mismatch');
 const sites=CAP_SITES.map(([x,z])=>layout.filter(a=>a.asset==='crag'&&a.x===x&&a.y===z));if(sites.some(a=>a.length!==1)||fp(sites.map(([a])=>Object.fromEntries(Object.keys(a).sort().map(k=>[k,a[k]]))))!=='484:e07332b8:b6c9ba8')return hold('exact authored exterior cap rows drift');
 const P=Array.from(ridge.positions),C=Array.from(ridge.colors),I=Array.from(ridge.indices),capNormals=[],report=[],skip=[];
 if(basalt.levels[2].length!==312)return hold('source cap LOD mismatch');
 for(let s=0;s<CAP_SITES.length;s++){
 const [x,z]=CAP_SITES[s],rows=layout.filter(a=>a.asset==='crag'&&a.x===x&&a.y===z);
 if(rows.length!==1||rows[0].base!==-4)return hold('exact cap source absent');
 const m=matrix(rows[0],basalt);if(m.some((q,i)=>q!==MATRIX[s][i]))return hold('native matrix drift');
 const src=Array.from(basalt.levels[2]),unique=[...new Set(src)],remap=new Map(),start=P.length/3,gaps=[];let near=0;
 for(const k of unique){const [X,Y,Z]=transform(point(basalt.positions,k),m);let q=surface(ridge.positions,ridge.colors,ridge.indices,X,Z);
 if(!q)return hold('ridge terrain projection missing');
 const gap=Y-q.y;gaps.push(gap);remap.set(k,P.length/3);P.push(X,Y,Z);
 // Same vertex-color geological strata at the true rock/soil junction.
 // Let rock faces retain restrained contour contrast only above the surface.
 const w=clamp((gap+1)/24),shade=.035*w;
 C.push(...q.rgb.map(v=>clamp(v-shade)),1);
 const local=point(basalt.normals,k),a=norm([m[0]*local[0]+m[8]*local[2],m[5]*local[1],m[2]*local[0]+m[10]*local[2]]);
 // The upper rock keeps some faceting, but the intersection normal approaches
 // the actual ridge slope: removing abrupt dark-material silhouette without
 // moving the cap or changing the original ridge normals.
 const blend=.66-.36*w;
 capNormals.push(...norm(a.map((v,i)=>v*(1-blend)+q.normal[i]*blend)));
 if(Math.abs(gap)<8)near++;
 }
 I.push(...src.map(k=>remap.get(k)));
 const crossing=src.reduce((n,_,i)=>{if(i%3)return n;const gs=src.slice(i,i+3).map(k=>gaps[remap.get(k)-start]);return n+Number(Math.min(...gs)<0&&Math.max(...gs)>0)},0);
 if(!crossing||!gaps.some(g=>g<-1)||!gaps.some(g=>g>1))return hold('no real intersecting cap '+x);
 report.push({site:[x,z],matrix:m,vertices:P.length/3-start,triangles:src.length/3,submergedVertices:gaps.filter(g=>g<0).length,exposedVertices:gaps.filter(g=>g>0).length,nearContactVertices:near,crossingTriangles:crossing,gapRange:[Math.min(...gaps),Math.max(...gaps)]});
 skip.push({x,z});
 }
 return {ok:true,applied:true,positions:P,colors:C,indices:I,capNormals,skip,report,addedRidgeTriangles:312,removedVisibleBasaltTriangles:312,addedRidgeVertices:P.length/3-ridge.positions.length/3,addedObjects:0,addedMaterials:0,addedDraws:0,unchangedRidgePrefix:true};
}
