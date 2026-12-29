// Original Sakura plasma gardens. The walkable socket is flush; crystals occupy
// existing rocks only, so neither tactical geometry nor spawn timing changes.
const TAU=Math.PI*2,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const home=z=>Number.isFinite(z.home?.x+z.home?.y)?z.home:z;
const plasma=z=>z.species==='plasmabeast'||z.name==='Плазмозверь';
export const reactorOn=(w,p)=>w.index===0&&!!w.river&&!p.has('legacyWorld')&&
 !['off','pilot'].includes(p.get('battleground'))&&p.get('reactor')!=='off';

export function reactorAnchors(w,reserved=new Set()){
 const a=w.camps?.find(z=>plasma(z)&&z.owner===0),b=w.camps?.find(z=>plasma(z)&&z.owner===1);
 const out=new Map(),rocks=w.rocks??[],allowed=(z,c)=>!reserved.has(z)&&z.r>=30&&
   dist(z,home(c))>105&&dist(z,home(c))<290&&!w.river?.blocked?.(z.x,z.y);
 if(!a||!b)return out;
 const options=rocks.filter(z=>allowed(z,a)).sort((x,y)=>dist(x,home(a))-dist(y,home(a)));
 for(const rock of options){
  const mirror=rocks.find(z=>z!==rock&&allowed(z,b)&&z.r===rock.r&&z.zone===rock.zone&&
   Math.hypot(z.x+rock.x-w.size,z.y+rock.y-w.size)<.1);
  if(mirror){out.set(a,rock);out.set(b,mirror);break}
 }
 return out;
}
const buffer=()=>({positions:[],normals:[],colors:[],indices:[]});
function face(g,pts,hex,light=1,flat=true){
 const p=parseInt(hex,16),clr=[p>>16,p>>8&255,p&255].map(c=>Math.min(1,c*light/255));
 const [a,b,c]=pts,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;
 const i=g.positions.length/3;
 for(const x of pts){g.positions.push(...x);g.normals.push(...(flat?[0,1,0]:n.map(y=>y/len)));g.colors.push(...clr,1)}
 for(let j=1;j+1<pts.length;j++)g.indices.push(i,i+j+1,i+j);
}
export function buildReactor(actor,{height,entryAngle,anchor,outwardNormals=false}){
 const p=home(actor),floor=buffer(),details=buffer();
 const c=Math.cos(entryAngle),s=Math.sin(entryAngle);
 const place=(u,v,h)=>{const x=p.x+c*u-s*v,z=p.y+s*u+c*v;return [x,height(x,z)+h,z]};
 const rad=(t,k,h)=>place(Math.cos(t)*k,Math.sin(t)*k,h);
 const ring=(buf,t,next,i,o,color,h,v=1)=>face(buf,[rad(t,i,h),rad(t,o,h),rad(next,o,h),rad(next,i,h)],color,v);
 const ink=['292936','302b3c','353041','2c2e3b'], rim=['5d536b','554c64','625369'];
 for(let i=0;i<36;i++){
  const t=i*TAU/36,n=(i+1)*TAU/36;
  face(floor,[place(0,0,.45),rad(t,17,.45),rad(n,17,.45)],ink[i%4],1);
  ring(floor,t,n,17,33,ink[(i+1)%4],.45);
  ring(floor,t,n,33,36,rim[i%3],.49);
  ring(floor,t,n,36,41,i%3?'38313f':'423947',.32);
  if(i%6!==0)ring(details,t+.021,n-.021,33.8,34.8,i%3?'4d8198':'78bbcb',.62);
  if(i%3===1)ring(details,t+.02,n-.02,21,25,'474557',.53);
 }
 // Three separately scribed feed lines on each side of the open entrance.
 for(let i=0;i<6;i++){
  const t=i*TAU/6;
  for(const side of [-1,1]){
   const a=t+side*.17,b=a+side*.035;
   ring(details,Math.min(a,b),Math.max(a,b),26,34,'6694a1',.64);
   ring(details,a-.07,a+.07,38,39.8,'788786',.57);
  }
  face(details,[rad(t-.09,36.3,.68),rad(t,41,.68),rad(t+.09,36.3,.68),rad(t,37.6,.68)],'8ba4aa',.86);
 }
 for(let i=0;i<9;i++){
  const u=41+i*1.55,k=2.8+i*.24,v=(i%2?-.2:.2);
  face(details,[place(u,v-k,.45),place(u+1,v-k-.55,.45),place(u+1,v+k+.55,.45),place(u,v+k,.45)],i%3?'565062':'6a7884');
 }

 if(anchor){
  const a=Math.atan2(p.y-anchor.y,p.x-anchor.x),c=Math.cos(a),s=Math.sin(a),Y=height(anchor.x,anchor.y),k=anchor.r/35;
  const at=(u,y,v)=>[anchor.x+(c*u-s*v)*k,Y+y*k,anchor.y+(s*u+c*v)*k];
  const high=(ps,color,light=1,flat=false)=>{
   const start=details.normals.length;face(details,ps.map(v=>at(...v)),color,light,flat);
   // This anchored shelf/crystal kit has inward-facing vertex order. The
   // shared two-sided material renders it, but lighting requires outward normals.
   // Leave positions, indices, colors, UVs and all gameplay untouched.
   if(outwardNormals&&!flat)for(let i=start;i<details.normals.length;i++)details.normals[i]*=-1;
  };
  function shelf(r0,r1,y0,y1,color){
   for(let i=0;i<8;i++){
    const t=i*TAU/8,n=(i+1)*TAU/8;
    const pt=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
    high([pt(t,r0,y0),pt(n,r0,y0),pt(n,r1,y1),pt(t,r1,y1)],color,.81+(i%4)*.06);
   }
  }
  shelf(25,24,-5,4,'514958');shelf(24,20,4,7,'625970');
  shelf(20,15,7,8,'494452');shelf(15,0,8,8,'373044');
  const palette=['397292','4993a7','71bdcc','5199b2','544c78','426682'];
  // Six-sided prisms with offset tips and a layered vein, not repeated cylinders.
  function shard(u,v,r,top,lean,skew,sider){
   const point=(i,y,k,off=0)=>[u+Math.cos(i*TAU/6+skew)*r*k+off*lean,y,v+Math.sin(i*TAU/6+skew)*r*k-off*lean*.32];
   for(let i=0;i<6;i++){
    const j=i+1,b=point(i,7,.68),d=point(j,7,.68),e=point(j,top*.69,1,.30),f=point(i,top*.69,1,.30);
    high([b,d,e,f],palette[(i+sider)%6]);
    high([f,e,point(0,top,0,1)],palette[(i+sider+1)%6],1.07);
    if(i%2===0){
     const across=(k,h)=>f.map((z,index)=>z+(e[index]-z)*k+(index===1?h:0));
     high([across(.35,-.7),across(.73,-.77),across(.70,-1.25),across(.32,-1.20)],'94c9d2',.86);
    }
   }
  }
  shard(-2,0,6.8,35,-5,.30,0);shard(8,6,4.5,24,4,.14,2);
  shard(7,-7,3.3,19,5,.6,3);shard(-10,-6,3.7,22,-3,.4,1);
 }
 return {floor,details,anchor};
}
