// Original Sakura Classic art. No simulation, collision or new walkable geometry.
const home=z=>z.home??z;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const energyQuarryCamp=z=>z?.kind==='camp'&&z.name==='Энергоголем';
export const energyQuarryOn=(w,p)=>w.index===0&&!!w.river&&!p.has('legacyWorld')&&
 !['off','pilot'].includes(p.get('battleground'))&&p.get('quarry')!=='off';
export function energyQuarryAnchors(w,reserved,entrance){
 const a=w.camps?.find(z=>energyQuarryCamp(z)&&z.owner===0),b=w.camps?.find(z=>energyQuarryCamp(z)&&z.owner===1);
 const out=new Map(),rocks=w.rocks??[];
 if(!a||!b)return out;
 const eligible=(r,z)=>{
  const h=home(z),d=dist(r,h),angle=entrance(w,z);
  const along=(r.x-h.x)*Math.cos(angle)+(r.y-h.y)*Math.sin(angle);
  return !reserved.has(r)&&r.r>=28&&d>=84&&d<=270&&along<d*.42&&!w.river?.blocked?.(r.x,r.y);
 };
 const left=rocks.filter(r=>eligible(r,a)).sort((x,y)=>dist(x,home(a))-dist(y,home(a)));
 for(const r of left){
  const mate=rocks.find(q=>q!==r&&q.r===r.r&&q.zone===r.zone&&eligible(q,b)&&Math.hypot(r.x+q.x-w.size,r.y+q.y-w.size)<.1);
  if(mate){out.set(a,r);out.set(b,mate);break;}
 }
 return out;
}
function batch(){return {positions:[],normals:[],colors:[],indices:[]};}
function face(g,pts,hex,flat=true){
 const c=parseInt(hex,16),rgb=[(c>>16)/255,(c>>8&255)/255,(c&255)/255,1];
 const [a,b,d]=pts,u=b.map((x,i)=>x-a[i]),v=d.map((x,i)=>x-a[i]);
 const n=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]],len=Math.hypot(...n)||1;
 const i=g.positions.length/3;
 for(const p of pts){g.positions.push(...p);g.normals.push(...(flat?[0,1,0]:n.map(x=>x/len)));g.colors.push(...rgb);}
 for(let j=1;j<pts.length-1;j++)g.indices.push(i,i+j+1,i+j);
}
const cutSlates=[
 [[-38,-4],[-29,-21],[-12,-25],[-12,-10],[-22,0],[-38,0]],
 [[-38,1],[-22,2],[-12,11],[-12,23],[-29,20]],
 [[-29,-22],[-14,-34],[2,-38],[8,-24],[-12,-25]],
 [[-29,22],[-12,24],[8,24],[2,38],[-14,34]],
 [[-12,-24],[8,-24],[25,-22],[17,-12],[-11,-9]],
 [[-11,10],[17,12],[25,22],[8,24],[-12,24]],
 [[-21,1],[-11,-8],[0,-13],[17,-11],[29,0],[17,11],[0,13],[-11,9]],
 [[16,-13],[27,-23],[37,-13],[40,-3],[32,-3],[26,-9]],
 [[16,13],[26,9],[32,3],[40,3],[37,13],[27,23]]
];
const tones=['393742','353643','514752','484350','3f3a47','453b46','292c39','504650','4b414e'];
const natureTones=['5f6263','565b5b','777267','686a67','62635b','706861','4b5255','77716a','6f6a64'];
export function buildEnergyQuarry(actor,{height=()=>0,entryAngle=0,anchor=null,naturalPalette=false,clip=(x,z)=>[x,z]}={}){
 const p=home(actor),c=Math.cos(entryAngle),s=Math.sin(entryAngle),floor=batch(),details=batch();
 const place=(u,v,y)=>{
  const [x,z]=clip(p.x+c*u-s*v,p.y+s*u+c*v);
  return [x,height(x,z)+y,z];
 };
 const surf=(g,shape,tone,y=.38)=>face(g,shape.map(([u,v])=>place(u,v,y)),tone);
 surf(floor,[[-36,-9],[-28,-25],[-8,-34],[14,-33],[31,-22],[38,0],[31,22],[14,33],[-8,34],[-28,25],[-36,9]],naturalPalette?'4b514e':'272730',.24);
 for(const [i,polygon] of cutSlates.entries())surf(floor,polygon,(naturalPalette?natureTones:tones)[i]);
 // Split slate joints and hammered bronze line the entrance rather than covering it.
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const u=-23+i*9,v=(26+i*1.9)*side;
   surf(details,[[u,v],[u+7,v+1.8*side],[u+6,v+4.7*side],[u-2,v+2.8*side]],i===1?'786463':'65575f',.51);
  }
  surf(details,[[-29,19*side],[-35,12*side],[-34,8*side],[-27,17*side]],'a78666',.53);
  surf(details,[[-21,6*side],[-18,7*side],[-13,10*side],[-11,11*side],[-18,9*side]],'8d8075',.53);
  surf(details,[[25,10*side],[32,6*side],[37,5.8*side],[36,7.2*side],[31,8*side],[26,12.1*side]],'a88662',.54);
  surf(details,[[34,10.5*side],[37.5,9.6*side],[40,7.2*side],[36.5,7.9*side]],'b2926f',.53);
 }
 for(const [u,v] of [[-18,13],[-18,-13],[-27,-4],[-28,7],[11,19],[11,-19]])
  surf(details,[[u-2,v-1],[u+1,v-1.3],[u+2.2,v],[u,v+1.3]],'69606d',.51);
 if(anchor){
  const f=Math.atan2(p.y-anchor.y,p.x-anchor.x),cx=Math.cos(f),sy=Math.sin(f),k=anchor.r/34,land=height(anchor.x,anchor.y);
  const a=(u,y,v)=>[anchor.x+(cx*u-sy*v)*k,land+y*k*1.37,anchor.y+(sy*u+cx*v)*k];
  const box=(w,d,y,u=0,v=0)=>[a(u-w,y,v-d),a(u+w,y,v-d),a(u+w,y,v+d),a(u-w,y,v+d)];
  function tier(lo,hi,top,side){
   face(details,hi,top);
   for(let j=0;j<4;j++){const n=(j+1)%4;face(details,[lo[j],hi[j],hi[n],lo[n]],side,false);}
  }
  // Hammered retaining clamps and a tiered lantern are entirely on an existing rock.
  tier(box(16,15,4),box(15,14,10),'5c5260','38323e');
  tier(box(15,14,10),box(13,12,13),'756573','584c58');
  for(const v of [-8.4,8.4])tier(box(12,1.4,12,0,v),box(12,1.35,14.4,0,v),'b08963','715446');
  tier(box(5,4.8,13,-2),box(4.1,4,22,-2),'827470','4a434a');
  tier(box(4.2,4.1,22,-2),box(4.55,4.55,26,-2),'d1ae75','7d6150');
  tier(box(4,4,26,-2),box(4.25,4.22,31,-2),'b79268','bd884e');
  tier(box(9.1,8.4,31,-2),box(4.8,4.2,35,-2),'544a58','383440');
  tier(box(1.9,1.9,35,-2),box(.85,.85,37.5,-2),'a98768','655264');
  for(const v of [-8.4,8.4])tier(box(2.1,1.25,14.4,8,v),box(1.85,1.15,16.3,8,v),'b39d7e','655147');
 }
 return {floor,details};
}
