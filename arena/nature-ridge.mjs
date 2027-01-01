// Exterior only: filter the existing 90 x 11 ridge field, no new faces or XY.
export function softenRidges(p,c,steps,rows){
 const width=rows+1,stride=(steps+1)*width;const P=p.slice(),C=c.slice();
 if(p.length!==4*stride*3||c.length!==4*stride*4)throw Error('ridge grid mismatch');
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),weights=[1,3,5,3,1];
 for(let side=0;side<4;side++)for(let i=0;i<=steps;i++)for(let j=0;j<=rows;j++){
  const index=side*stride+i*width+j;
  if(j===0||j===rows)continue;
  let h=0,total=0,colors=[0,0,0];
  for(let u=-2;u<=2;u++)for(let v=-1;v<=1;v++){
   const ni=clamp(i+u,0,steps),nj=clamp(j+v,1,rows-1),k=side*stride+ni*width+nj,w=weights[u+2]*(v===0?3:1);
   h+=p[k*3+1]*w;for(let q=0;q<3;q++)colors[q]+=c[k*4+q]*w;total+=w;
  }
  // Keep broad mountain shape but damp jagged random succession.
  P[index*3+1]=p[index*3+1]*.23+h/total*.77;
  const depth=j/rows;
  const target=[.26+depth*.19,.39+depth*.15,.37+depth*.17];
  for(let q=0;q<3;q++)C[index*4+q]=colors[q]/total*.62+target[q]*.38;
 }return {positions:P,colors:C};
}
// The 24 out-of-bounds scenery chunks are represented by their original
// centers/radii as continuous mountain relief, not isolated floating boulders.
// The two lair peaks near the boundary remain native individual meshes.
export function isExteriorRidgePeak(a,S){return a.asset==='peak'&&Math.max(-a.x,a.x-S,-a.y,a.y-S)>220}
export function embedExteriorPeaks(p,c,layout,S){
 const P=p.slice(),C=c.slice(),peaks=layout.filter(a=>isExteriorRidgePeak(a,S));
 for(let n=0;n<P.length/3;n++){
  const x=P[n*3],y=P[n*3+1],z=P[n*3+2],outside=Math.max(-x,x-S,-z,z-S);
  if(outside<=100)continue;
  let target=y,winner=0;
  for(const a of peaks){const d=Math.hypot(x-a.x,z-a.y)/Math.max(1,a.r*1.40);if(d>=1)continue;const w=(1-d*d)**2;const v=y+Math.max(0,a.height*.87-y)*w;if(v>target){target=v;winner=w}}
  if(winner){P[n*3+1]=target;for(let q=0;q<3;q++)C[n*4+q]=C[n*4+q]*(1-.20*winner)+[.34,.45,.47][q]*.20*winner}
 }
 return {positions:P,colors:C,embedded:peaks.length};
}
