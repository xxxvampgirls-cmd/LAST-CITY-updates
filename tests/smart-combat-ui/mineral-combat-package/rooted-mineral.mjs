// Existing Amethyst body, 338 vertices and 180 triangles, same indices and
// authored instance matrices. Compress the manufactured foot into earth,
// make fractured edges and a mossy base while preserving original tips.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),norm=a=>Math.hypot(...a);
export function rootAmethyst(data){
 const p=data?.positions,n=data?.normals,c=data?.colors,ix=data?.indices;
 const hold=reason=>({ok:false,reason,data});
 if(!p||!n||!c||!ix||p.length!==338*3||n.length!==p.length||c.length!==338*4||ix.length!==540||!Array.from(ix).every(i=>Number.isInteger(i)&&i>=0&&i<338)||![p,n,c].every(a=>Array.from(a).every(Number.isFinite)))return hold('exact original mineral body unavailable');
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length;i++){lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i]);}
 if(Math.abs(lo[1])>1e-5||Math.abs(hi[1]-1.6926006078720093)>1e-4||Math.abs((hi[0]-lo[0])-2.0302355885505676)>1e-4||Math.abs((hi[2]-lo[2])-1.9559652209281921)>1e-4)return hold('exact source body bounds drift');
 const positions=Float32Array.from(p),normals=new Float32Array(n.length),colors=Float32Array.from(c);
 const cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2,H=hi[1],cut=.28,rootTop=.07;
 let rootVerts=0,stoneVerts=0;
 for(let i=0;i<338;i++){
  const j=3*i,k=4*i,x=p[j],y=p[j+1],z=p[j+2],ang=Math.atan2(z-cz,x-cx),variation=.5+.5*Math.sin(ang*3+.7);
  // Preserve all bottom contacts, upper silhouette and height. Inset only
  // the middle edge of the flattened foot, eliminating the polygon podium.
  if(y===0){rootVerts++;}
  else if(y<cut){const f=y/cut,radial=1- Math.sin(f*Math.PI)*(.10+.12*variation);positions[j]=cx+(x-cx)*radial;positions[j+2]=cz+(z-cz)*radial;positions[j+1]=rootTop*f*(.8+.2*variation);rootVerts++;}
  else positions[j+1]=rootTop+(H-rootTop)*(y-cut)/(H-cut);
  const [R,G,B]=[c[k],c[k+1],c[k+2]],stone=G>R*.83&&G<R*1.18&&B<G*1.65;
  if(stone){const moss=clamp((.56-y)*1.3,0,.6)*(.45+.55*variation);colors[k]=clamp(R*(.9+.09*variation),0,1);colors[k+1]=clamp(G*(1+.15*moss),0,1);colors[k+2]=clamp(B*(.72+.20*(1-moss)),0,1);stoneVerts++;}
  else{const strength=clamp((y-.2)/.65,0,1),base=.70+.30*strength;colors[k]=R*base;colors[k+1]=G*base;colors[k+2]=B*base;}
 }
 // Recalculate normals on the existing indexed topology; duplicated hard
 // edges remain independent, preserve source-facing direction exactly.
 for(let q=0;q<ix.length;q+=3){const ids=[ix[q],ix[q+1],ix[q+2]],j=ids.map(i=>i*3),u=[0,1,2].map(k=>positions[j[1]+k]-positions[j[0]+k]),v=[0,1,2].map(k=>positions[j[2]+k]-positions[j[0]+k]),N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len=norm(N);if(len<1e-9)return hold('degenerate root triangle');
  const mean=[0,1,2].map(k=>j.reduce((a,i)=>a+n[i+k],0));
  const sign=N.reduce((a,x,k)=>a+x*mean[k],0)>=0?1:-1;
  for(const i of j)for(let k=0;k<3;k++)normals[i+k]+=N[k]*sign;
 }
 for(let i=0;i<normals.length;i+=3){const len=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(len<1e-10)return hold('root normal absent');for(let k=0;k<3;k++)normals[i+k]/=len;}
 if(!rootVerts||!stoneVerts)return hold('missing source stone/crystal classes');
 return {ok:true,data:{...data,positions,normals,colors},rootVerts,stoneVerts,triangles:ix.length/3,addedIndices:0};
}
