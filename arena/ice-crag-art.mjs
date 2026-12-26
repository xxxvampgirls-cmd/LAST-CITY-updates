// Pure sculpted visual silhouettes for the existing grotto rock collider sites.
// All four variants stay within the previous visual envelope; the actual
// collider, terrain height, two entrances and monster positions never change.
export function iceCragVariant(w,z){
 const a=Math.round(Math.min(z.x,w.size-z.x)*5),b=Math.round(Math.min(z.y,w.size-z.y)*7);
 return ((Math.imul(a,73856093)^Math.imul(b,19349663))>>>0)%4;
}
export function iceCragArt(variant=0){
 const v=variant%4,N=16,levels=[-.48,-.35,-.18,.02,.19,.34,.49],
  profiles=[[.87,.93,.85,.83,.69,.54,.32],[.80,.91,.89,.75,.72,.54,.30],[.84,.93,.86,.90,.73,.51,.36],[.88,.91,.81,.73,.65,.57,.27]],
  widths=profiles[v],P=[],U=[],I=[],snow=[],S=[];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 for(let j=0;j<levels.length;j++)for(let i=0;i<=N;i++){
   const n=i%N,a=n*2*Math.PI/N,jag=.88+.095*Math.sin(n*2.34+v*1.91)+.047*Math.cos(n*5.19+j*.52+v),
    drift=(j/(levels.length-1)),lean=(v===1?.14:v===3?-.13:.056)*drift,
    r=widths[j]*jag,ry=r*(v===2?.80:v===1?.85:1),
    x=Math.cos(a)*r+lean,y=Math.sin(a)*ry+.045*Math.sin(v*1.8)*drift,
    z=clamp(levels[j]+.040*Math.sin(n*2.7+v)+.033*Math.cos(n*.9+v*1.4+j*.62)+(j===6?.062*Math.cos(a+v):0),-.49,.61);
   const L=Math.hypot(x,y),s=Math.min(1,.94/L);P.push(x*s,y*s,z);
   // continuous U seam and strata-aligned vertical scale; slight variation in V
   U.push(i/N*2.0,z*.96+.53);
 }
 for(let j=0;j<levels.length-1;j++)for(let i=0;i<N;i++){
   const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;
   const t=[a,b,c,b,d,c];I.push(...t);
   const drift=.58*Math.sin(i*.63+v*1.8)+.31*Math.sin(i*1.76+v+j*.5);
   if(j>=5||(j===4&&drift>-.32)||(j===3&&drift>.52))snow.push(...t);
 }
 const top=P.length/3;P.push((v===1?.14:v===3?-.13:.056),.045*Math.sin(v*1.8),.53);U.push(1,.99);
 for(let i=0;i<N;i++){const a=(levels.length-1)*(N+1)+i,t=[a,a+1,top];I.push(...t);snow.push(...t);}
 // Lift the identical triangles very slightly along the local outward/upward
 // surface. No separate cliff silhouette or floating snow-cap geometry.
 for(let k=0;k<P.length;k+=3){const x=P[k],y=P[k+1],z=P[k+2],l=Math.hypot(x,y)||1;S.push(x+x/l*.009,y+y/l*.009,z+.011);}
 return {rock:{positions:P,uvs:U,indices:I},snow:{positions:S,uvs:U,indices:snow}};
}
