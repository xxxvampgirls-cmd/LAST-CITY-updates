// Reject only if transformed conservative instance bounds lie entirely outside
// the orthographic shadow map x/y clip planes, including world-unit guard band.
module.exports=function outsideLight(light,b,instance,margin=24,offset=0){
 if(!light||!instance||light[3]||light[7]||light[11]||light[15]!==1)return false;
 const a=instance,cx=b.cx*a[offset]+b.cy*a[offset+4]+b.cz*a[offset+8]+a[offset+12],
 cy=b.cx*a[offset+1]+b.cy*a[offset+5]+b.cz*a[offset+9]+a[offset+13],
 cz=b.cx*a[offset+2]+b.cy*a[offset+6]+b.cz*a[offset+10]+a[offset+14];
 const ex=b.ex*Math.abs(a[offset])+b.ey*Math.abs(a[offset+4])+b.ez*Math.abs(a[offset+8]),
 ey=b.ex*Math.abs(a[offset+1])+b.ey*Math.abs(a[offset+5])+b.ez*Math.abs(a[offset+9]),
 ez=b.ex*Math.abs(a[offset+2])+b.ey*Math.abs(a[offset+6])+b.ez*Math.abs(a[offset+10]);
 if(![cx,cy,cz,ex,ey,ez].every(Number.isFinite))return false;
 for(let i=0;i<2;i++){
  const x=light[i],y=light[i+4],z=light[i+8],w=light[i+12],c=cx*x+cy*y+cz*z+w,r=(ex+margin)*Math.abs(x)+(ey+margin)*Math.abs(y)+(ez+margin)*Math.abs(z);
  if(!Number.isFinite(c)||!Number.isFinite(r))return false;
  if(Math.abs(c)>1+r)return true;
 }
 return false;
}
