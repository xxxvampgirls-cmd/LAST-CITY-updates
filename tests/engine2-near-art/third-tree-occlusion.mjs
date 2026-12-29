const treeKeys=new Set(['sakura','sakura-rich','sakura-landmark','maple','maple-rich','pine','bamboo']);
export function isFadeTree(key){return treeKeys.has(key)}
export function thirdEyeChanged(previous,next,threshold=4){return !!previous!==!!next||!!next&&Math.hypot(next.x-previous.x,next.y-previous.y,next.z-previous.z)>=threshold}
export function thirdTreeOccludes(a,hero,eye,heroGround){
 const H=a.renderHeight??a.height,R=(a.renderRadius??a.r)*.83+3,base=a.renderGround;
 if(![H,R,base,heroGround,a.x,a.y,hero.x,hero.y,eye?.x,eye?.y,eye?.z].every(Number.isFinite)||H<=32||R<=0)return false;
 const dx=hero.x-eye.x,dy=hero.y-eye.y,L2=dx*dx+dy*dy;if(L2<25)return false;
 const ox=eye.x-a.x,oy=eye.y-a.y,b=ox*dx+oy*dy,c=ox*ox+oy*oy-R*R,disc=b*b-L2*c;if(disc<0)return false;
 const root=Math.sqrt(disc),t0=Math.max(.035,(-b-root)/L2),t1=Math.min(.985,(-b+root)/L2);if(t0>t1)return false;
 const y0=base+H*.12,y1=base+H;
 for(const offset of [20,35]){const dz=heroGround+offset-eye.z,z0=eye.z+t0*dz,z1=eye.z+t1*dz;if(Math.max(z0,z1)>=y0&&Math.min(z0,z1)<=y1)return true}
 return false;
}
