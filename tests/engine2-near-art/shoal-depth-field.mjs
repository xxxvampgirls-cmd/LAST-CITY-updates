// Terrain-only depth misses the new real submerged rock surfaces. Static conservative
// ellipsoid approximation to their authored bounds, stored in the existing vec4.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function applyShoalDepth(positions,base,shoals){
 const out=new Float32Array(base);
 for(let j=0;j<positions.length/3;j++){
  if(base[j*4+1]<.01)continue;
  const x=positions[j*3],y=positions[j*3+1],z=positions[j*3+2];
  for(const s of shoals){const dx=x-s.x,dz=z-s.z,co=Math.cos(s.angle),si=Math.sin(s.angle),r=Math.hypot((dx*co-dz*si)/s.radius,(dx*si+dz*co)/(s.radius*s.squash));if(r>=1.0)continue;
   const h=s.y+s.height*Math.sqrt(Math.max(0,1-r*r)),d=clamp((y-h)/11.5),gain=smooth((1-r)/.50);
   out[j*4]=Math.min(out[j*4],base[j*4]+(d-base[j*4])*gain);
   out[j*4+3]=Math.max(out[j*4+3],gain);
  }
 }
 return out;
}
