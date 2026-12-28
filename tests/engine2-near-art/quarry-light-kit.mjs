// Reuse the already existing warm panel atlas/mat/instanced batch and existing
// night light-pool mesh. This module creates no physics, no point light.
export function lampPanelMatrix(info,a){
 const sx=a.radius/info.radius,sz=sx*a.squash,sy=a.height/info.h,c=Math.cos(a.angle),s=Math.sin(a.angle),cx=info.cx*sx,cz=info.cz*sz;
 return [sx*c,0,-sx*s,0,0,sy,0,0,sz*s,0,sz*c,0,a.x-cx*c-cz*s,a.y-info.minY*sy,a.z+cx*s-cz*c,1];
}
export function appendVisibleLampMatrices(out,shown,extra,view){
 let n=0;
 for(const a of shown){if(!a.matrix)continue;out.set(a.matrix,n++*16);}
 for(const a of extra){
  const x=a.x-view.cx,z=a.z-view.cy,margin=Math.max(a.radius*1.6,62)+58;
  if(Math.abs(x*view.ca+z*view.sa)>view.width*.5+margin)continue;
  if(Math.abs((x*view.sa-z*view.ca)*view.s)>view.height*.57+margin+a.height*view.c)continue;
  out.set(a.matrix,n++*16);
 }
 return n;
}
export function quarryPoolEntries(plans){return plans.filter(p=>p.kind==='lamp').map(p=>({asset:'lantern',x:p.x,y:p.z,...(p.poolRadius?{lightRadius:Math.max(39,Math.min(64,p.poolRadius))}:{})}))}
