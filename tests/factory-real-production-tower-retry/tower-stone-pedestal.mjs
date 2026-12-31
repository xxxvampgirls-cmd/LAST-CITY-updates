// Original Q-pavilion visual adapter. Reuses authored C/P shell ideas (profiled
// architectural tiers) with carved octagonal stone plinths and a restrained
// sixteen-facet body. Only existing ordinary tower STATIC root cylinders.
// Existing Q crown, all attachments, materials, team color, transforms,
// support envelope, hitboxes/nav, weapon/animation/labels remain untouched.
const defs=Object.freeze({
 foot:{h:6,top:49,bottom:58,y:3,N:8,profile:[[0,0],[.13,0],[.26,.14],[.30,.48],[.78,.78],[1,1]]},
 plinth:{h:5,top:48,bottom:54,y:8,N:8,profile:[[0,0],[.08,0],[.20,.30],[.24,.75],[.80,.75],[1,1]]},
 body:{h:26,top:31,bottom:44,y:23,N:16,profile:[[0,0],[.48,.44],[1,1]]},
 belt:{h:5,top:43,bottom:39,y:35,N:8,profile:[[0,0],[.10,.05],[.30,.66],[.65,.78],[.90,.89],[1,1]]},
 deck:{h:6,top:47,bottom:43,y:40,N:8,profile:[[0,0],[.10,.08],[.20,.65],[.43,.96],[.66,.85],[1,1]]}
});
export const STONE_PAVILION_NAMES=Object.freeze(Object.keys(defs));
export const STONE_PAVILION_SOURCE=defs;
const finite=Number.isFinite,near=(a,b)=>finite(a)&&Math.abs(a-b)<1e-7;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function stonePavilionPart(name,h,top,bottom,y){
 const d=defs[name];if(!d||!near(h,d.h)||!near(top,d.top)||!near(bottom,d.bottom)||!near(y,d.y))return null;
 const N=d.N,rings=d.profile.map(([t,u])=>[h*(t-.5),(bottom+(top-bottom)*u)/2]),
  positions=[],normals=[],uvs=[],indices=[],point=(j,i)=>[rings[j][1]*Math.cos(i/N*Math.PI*2),rings[j][0],rings[j][1]*Math.sin(i/N*Math.PI*2)];
 const add=(p,n,uv)=>{const k=positions.length/3;positions.push(...p);normals.push(...n);uvs.push(...uv);return k;};
 function triangle(a,b,c,want){const P=[a,b,c].map(i=>positions.slice(i*3,i*3+3)),n=cross(sub(P[1],P[0]),sub(P[2],P[0]));indices.push(...(dot(n,want)>0?[a,b,c]:[a,c,b]));}
 // A face pair per sector keeps broad planar masonry side shading. Smooth
 // only vertically between carved courses; flat distinct octagonal faces.
 for(let i=0;i<N;i++){
  const a=(i+.5)/N*Math.PI*2,dir=[Math.cos(a),0,Math.sin(a)],base=positions.length/3;
  for(let j=0;j<rings.length;j++){
   const A=rings[Math.max(0,j-1)],Z=rings[Math.min(rings.length-1,j+1)],dy=Z[0]-A[0],dr=Z[1]-A[1],len=Math.hypot(dy,dr);
   const n=[dir[0]*dy/len,-dr/len,dir[2]*dy/len];
   add(point(j,i),n,[i/N,d.profile[j][0]]);add(point(j,i+1),n,[(i+1)/N,d.profile[j][0]]);
   if(j){const A=base+(j-1)*2,B=A+1,C=A+2,D=A+3;triangle(A,B,C,dir);triangle(B,D,C,dir);}
  }
 }
 for(const j of [0,rings.length-1]){
  const R=rings[j][1],n=[0,j?1:-1,0],center=add([0,rings[j][0],0],n,[.5,.5]),first=positions.length/3;
  for(let i=0;i<=N;i++){const p=point(j,i);add(p,n,[.5+.48*p[0]/R,.5+.48*p[2]/R]);if(i)triangle(center,first+i-1,first+i,n);}
 }
 // 8 sectors × 5 strips × 2 triangles + 16 caps = 96; body 16×2×2+32=96.
 if(indices.length!==288||positions.length/3>132||positions.some(x=>!finite(x))||normals.some(x=>!finite(x))||uvs.some(x=>x<0||x>1))return null;
 return {positions,normals,uvs,indices};
}
