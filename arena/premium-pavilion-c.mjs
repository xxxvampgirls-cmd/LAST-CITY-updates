// Japanese pagoda roof crown above the existing rotating turret, not a weapon or
// gameplay change. Replaces the original 96-triangle cap inside its overall tower
// footprint (radius 29) and beneath the existing crystal. Tile and gold use
// existing materials, no new texture. 12 sectors × 4 rings = 72 + 24 caps.
export function premiumTowerCrown(h,top,bottom){
 if(!(h>0&&top>0&&bottom>0))return null;
 const N=12,R=bottom*.90,upper=top*.38;
 const rings=[[h*.25,R*.90,h*.30],[h*.48,R,h*.36],[h*1.05,R*.72,h*.10],[h*2,upper,0]];
 const positions=[],normals=[],uvs=[],roofIndices=[],trimIndices=[];
 const p=(j,i)=>{const [y,r,raise]=rings[j],a=i/N*2*Math.PI+Math.PI/4,corner=(1-Math.cos(4*a))*.5;
  const radius=r*(1-.12*(1-corner)*(1-j/(rings.length-1)));
  return [Math.cos(a)*radius,y+raise*corner,Math.sin(a)*radius];};
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const unit=a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n);};
 for(let j=0;j<rings.length;j++)for(let i=0;i<=N;i++){
  positions.push(...p(j,i));normals.push(...unit(cross(sub(p(Math.min(j+1,rings.length-1),i),p(Math.max(0,j-1),i)),sub(p(j,i+1),p(j,i-1)))));
  uvs.push(i/N,j/(rings.length-1));
  if(j&&i){const a=(j-1)*(N+1)+i-1,b=a+1,c=a+N+1,d=c+1;(j===1?trimIndices:roofIndices).push(a,c,b,b,c,d);}
 }
 for(const j of [0,rings.length-1]){
  const n=j?1:-1,center=positions.length/3;positions.push(0,rings[j][0],0);normals.push(0,n,0);uvs.push(.5,.5);
  for(let i=0;i<=N;i++){const q=p(j,i);positions.push(...q);normals.push(0,n,0);uvs.push(.5+q[0]/(2*R),.5+q[2]/(2*R));if(i){const a=center+i,b=a+1;(j?roofIndices:trimIndices).push(...(j?[center,b,a]:[center,a,b]));}}
 }
 return {positions,normals,uvs,roofIndices,trimIndices};
}
export function compactCrownPart(q,ids){
 const positions=[],normals=[],uvs=[],indices=[],map=new Map();
 for(const n of ids){let i=map.get(n);if(i===undefined){i=positions.length/3;map.set(n,i);positions.push(...q.positions.slice(n*3,n*3+3));normals.push(...q.normals.slice(n*3,n*3+3));uvs.push(...q.uvs.slice(n*2,n*2+2));}indices.push(i);}
 return {positions,normals,uvs,indices};
}
