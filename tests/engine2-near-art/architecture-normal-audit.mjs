// Read-only candidate diagnostic. Opposite to engine reference winding is a
// flag, not proof of inward normals (double-sided/custom winding is legal).
export function auditNormals({positions:p,indices:i,normals:n},sign=1){
 const empty={triangles:Math.floor((i?.length||0)/3),opposed:0,oblique:0,degenerate:0,invalid:0,missing:false,samples:[]};
 if(!p||!i||!n||n.length!==p.length)return {...empty,missing:true};
 const out=empty;
 for(let j=0;j+2<i.length;j+=3){
  const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3;
  if([a,b,c].some(k=>!Number.isInteger(k)||k<0||k+2>=p.length)){out.invalid++;continue}
  const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...cross);
  if(!Number.isFinite(len)){out.invalid++;continue}if(len<1e-8){out.degenerate++;continue}
  const dots=[a,b,c].map(k=>{const l=Math.hypot(n[k],n[k+1],n[k+2]);return l>1e-8&&Number.isFinite(l)?sign*(cross[0]*n[k]+cross[1]*n[k+1]+cross[2]*n[k+2])/(l*len):NaN});
  if(dots.some(x=>!Number.isFinite(x))){out.invalid++;continue}
  // All three oppose strongly: avoid flagging ordinary smoothed hard edges.
  if(Math.max(...dots)<-.5){out.opposed++;if(out.samples.length<5)out.samples.push({triangle:j/3,dots:dots.map(x=>Math.round(x*1000)/1000),center:[0,1,2].map(k=>(p[a+k]+p[b+k]+p[c+k])/3)});}
  else if(Math.max(...dots)<.2)out.oblique++;
 }
 return out;
}
