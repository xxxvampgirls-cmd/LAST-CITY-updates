// Pure visual snowdrift model. The game still uses the original bush footprint
// and terrain. This geometry and pigment mask share one soft wind-shaped field.
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function iceSnowDriftPlan(z,S){
 const flip=z.x>S/2||(z.x===S/2&&z.y>S/2),cx=flip?S-z.x:z.x,cy=flip?S-z.y:z.y,
  rot=(cx+cy)*.006+(flip?Math.PI:0),c=Math.cos(rot),s=Math.sin(rot),r=z.r;
 const edge=a=>.96+.047*Math.sin(2*a+.55)+.025*Math.cos(3*a+1.3);
 function local(dx,dy){return [(dx*c+dy*s)/r,(-dx*s+dy*c)/(r*.87)];}
 function radius(dx,dy){const [a,b]=local(dx,dy),ang=Math.atan2(b,a);return Math.hypot(a,b)/edge(ang);}
 function height(dx,dy){const [a,b]=local(dx,dy),u=radius(dx,dy);
   if(u>=1)return 0;
   // Smooth shoulder with zero first/second derivatives at rim; subtle
   // wind-scoured asymmetry rather than jagged high polygon peaks.
   return r*(z.snowHeight??.35)*Math.pow(1-u*u,2.7)*(1+.15*a-.07*b);
 }
 function point(a,u){
  const e=edge(a),X=Math.cos(a)*e*u*r,Y=Math.sin(a)*e*u*r*.87;
  return {x:z.x+c*X-s*Y,y:z.y+s*X+c*Y};
 }
 // Soft material skirt extending a little past the visual mound, never a
 // visible hard disk and never a physics surface or new stealth region.
 const blend=(dx,dy)=>.88*(1-smooth((radius(dx,dy)-.30)/.90));
 return {edge,point,height,blend,radius};
}
// The actual ice terrain has 150×150 samples, split down a-d diagonal.
// Matching this rendered surface at the outer ring avoids polygon clipping
// against the coarser landscape even when its analytic height is different.
export function iceRenderHeight(w,x,y,subdiv=150){
 const step=w.size/subdiv,X=clamp(x/step,0,subdiv),Y=clamp(y/step,0,subdiv),
  i=Math.min(subdiv-1,Math.floor(X)),j=Math.min(subdiv-1,Math.floor(Y)),u=X-i,v=Y-j;
 const a=w.ice.land(i*step,j*step),b=w.ice.land((i+1)*step,j*step),c=w.ice.land(i*step,(j+1)*step),d=w.ice.land((i+1)*step,(j+1)*step);
 return u>=v?a*(1-u)+b*(u-v)+d*v:a*(1-v)+c*(v-u)+d*u;
}
export function iceSnowDriftMesh(w,z,n=40,rows=10){
 const p=iceSnowDriftPlan(z,w.size),P=[],N=[],U=[],I=[];
 const bump=(x,y)=>p.height(x-z.x,y-z.y);
 const shadingHeight=(x,y)=>w.ice.land(x,y)+bump(x,y);
 function vert(x,y,u){
  const h=iceRenderHeight(w,x,y)+bump(x,y)-.17*smooth((u-.76)/.24),
   nx=(shadingHeight(x-1,y)-shadingHeight(x+1,y))*.5,
   nz=(shadingHeight(x,y-1)-shadingHeight(x,y+1))*.5,L=Math.hypot(nx,1,nz);
  P.push(x,h,y);N.push(nx/L,1/L,nz/L);U.push(x/w.size,y/w.size);
 }
 vert(z.x,z.y,0);
 for(let row=1;row<=rows;row++)for(let j=0;j<n;j++){
  const q=p.point(j*TAU/n,row/rows);vert(q.x,q.y,row/rows);
 }
 for(let j=0;j<n;j++)I.push(0,1+j,1+(j+1)%n);
 for(let row=1;row<rows;row++)for(let j=0;j<n;j++){
  const a=1+(row-1)*n+j,b=1+(row-1)*n+(j+1)%n,c=a+n,d=b+n;I.push(a,c,b,b,c,d);
 }
 return {positions:P,normals:N,uvs:U,indices:I};
}

// Actual winter tree sites chosen by the existing scenery renderer. Reuse
// the same rock centers (no new obstacles), and skip imported ruin slots.
// Garden berms already have sculpted geometry; they receive only soft skirt
// material in this plan, not a second overlapping blanket.
export function iceTreeSnowSites(w){
 const out=[];
 for(const [i,z] of (w.rocks||[]).entries()){
   if(z.iceGarden){out.push({x:z.x,y:z.y,r:z.r*.82,snowHeight:.09,gardenSnow:true,siteIndex:i});continue;}
   if(z.iceCave||z.iceCrag)continue;
   const k=Math.abs(Math.round(z.x+z.y));
   if(k%11===0||k%7>=4)continue;
   out.push({x:z.x,y:z.y,r:z.r*.78,snowHeight:.13,treeSnow:true,siteIndex:i});
   if(k%4===0){
     const a=k*.618;out.push({x:z.x+Math.cos(a)*z.r*.47,y:z.y+Math.sin(a)*z.r*.47,r:z.r*.21,snowHeight:.11,treeSnow:true,siteIndex:i});
   }
 }
 return out;
}
