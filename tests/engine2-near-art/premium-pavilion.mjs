// Visual-only Japanese eave for already-existing static tower deck.
// Fits within the combined original belt/deck bounds and existing team trim atlas.
export function premiumTowerEaves(name,h,top,bottom){
 if(!['deck','turretCap'].includes(name)||h<=0||top<=0||bottom<=0)return null;
 const N=16, R=Math.max(top,bottom)/2, neck=Math.min(top,bottom)/2*.83;
 // Lower curved edge, concave tiled roof, round load-bearing top.
 const profile=[[(name==='deck'?-.91:-.5)*h,R,.052*R],[-.10*h,R*.91,.025*R],[.5*h,neck,0]];
 const positions=[],normals=[],uvs=[],indices=[];
 const p=(j,i)=>{const [y,r,raise]=profile[j],a=i/N*2*Math.PI,corner=(1-Math.cos(a*4))*.5;
  const radial=r*(1-.062*(1-corner)*(1-j/(profile.length-1)));
  return [Math.cos(a)*radial,y+raise*corner,Math.sin(a)*radial];};
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const unit=a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n);};
 for(let j=0;j<profile.length;j++)for(let i=0;i<=N;i++){
  positions.push(...p(j,i));normals.push(...unit(cross(sub(p(Math.min(j+1,profile.length-1),i),p(Math.max(0,j-1),i)),sub(p(j,i+1),p(j,i-1)))));
  uvs.push(i/N,j/(profile.length-1));
  if(j&&i){let a=(j-1)*(N+1)+i-1,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
 }
 for(const j of [0,profile.length-1]){
  const y=profile[j][0],n=j?1:-1,center=positions.length/3;
  positions.push(0,y,0);normals.push(0,n,0);uvs.push(.5,.5);
  for(let i=0;i<=N;i++){const q=p(j,i);positions.push(...q);normals.push(0,n,0);uvs.push(.5+q[0]/(2*R),.5+q[2]/(2*R));if(i){const a=center+i,b=a+1;indices.push(...(j?[center,b,a]:[center,a,b]));}}
 }
 return {positions,normals,uvs,indices};
}
export function premiumPavilionMaterial(name,original){
 if(name==='deck'||name==='turretCap')return 'team';
 if(name==='belt')return 'trim';
 return original;
}
