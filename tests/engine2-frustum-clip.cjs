// Conservative world AABB enclosing actual transformed object; fail open.
// Test all clip planes to drop only geometry wholly outside the main camera.
module.exports=function outsideFrustum(planes,b,a,margin=8,offset=0){
 const k=offset,cx=b.cx*a[k]+b.cy*a[k+4]+b.cz*a[k+8]+a[k+12],
 cy=b.cx*a[k+1]+b.cy*a[k+5]+b.cz*a[k+9]+a[k+13],
 cz=b.cx*a[k+2]+b.cy*a[k+6]+b.cz*a[k+10]+a[k+14];
 const ex=b.ex*Math.abs(a[k])+b.ey*Math.abs(a[k+4])+b.ez*Math.abs(a[k+8])+margin,
 ey=b.ex*Math.abs(a[k+1])+b.ey*Math.abs(a[k+5])+b.ez*Math.abs(a[k+9])+margin,
 ez=b.ex*Math.abs(a[k+2])+b.ey*Math.abs(a[k+6])+b.ez*Math.abs(a[k+10])+margin;
 if(!Number.isFinite(cx+cy+cz+ex+ey+ez))return false;
 for(const p of planes){const d=p[0]*cx+p[1]*cy+p[2]*cz+p[3],r=Math.abs(p[0])*ex+Math.abs(p[1])*ey+Math.abs(p[2])*ez;if(Number.isFinite(d+r)&&d < -r)return true;}
 return false;
}
