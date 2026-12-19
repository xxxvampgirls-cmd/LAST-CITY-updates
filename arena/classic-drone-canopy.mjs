/* Visual-only camera clearance; no mutations to actors, fog or collision state. */
export const DRONE_CANOPY_ASSETS=new Set(['maple']);
const drone=z=>z.kind==='camp'&&z.species==='hunterdrone';
const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function chooseDroneFocus(camps,player,free,inspected){
 if(free)return inspected?.hp>0&&drone(inspected)&&camps.includes(inspected)?inspected:null;
 if(!player?.hp)return null;
 let best=null,near=175**2;
 for(const z of camps)if(z.hp>0&&drone(z)){
  const d=d2(z,player);if(d<near){near=d;best=z;}
 }
 return best;
}
export function chooseDroneCanopy(items,z,view,ground){
 const {ca,sa}=view,s=view.sin||.65,c=view.cos||.74;
 let best=null,rank=Infinity;
 for(const a of items){
  const dx=a.x-z.x,dy=a.y-z.y,front=dy*ca-dx*sa,h=a.renderHeight;
  if(front<5||front>142||h<25)continue;
  const width=Math.min(a.r*1.14,a.renderRadius??a.r*.91)+13;
  const side=Math.abs(dx*ca+dy*sa);
  if(side>=width)continue;
  const bottom=(a.renderGround-ground)*c-front*s,top=bottom+h*c;
  // Hunter Drone's original fitted height is 39. Test the body and lower wings.
  // Small lower-edge guard for the fitted, bobbing GLB and wind-leaning canopy.
  if(top< -6||bottom>36*c)continue;
  const score=side/width+Math.abs(bottom+(h*.86-16)*c)/115;
  if(score<rank){rank=score;best=a;}
 }
 return best;
}
