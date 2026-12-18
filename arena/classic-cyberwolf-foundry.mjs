// The Frost Foundry, authored Classic scenery. Raised art only replaces an
// existing, mirrored obstruction. Floors don't alter terrain or monster state.
const TAU=2*Math.PI, dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const home=z=>Number.isFinite(z.home?.x+z.home?.y)?z.home:z;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const foundryOn=(w,p)=>w.index===0&&!!w.river&&!p.has('legacyWorld')&&
  !['off','pilot'].includes(p.get('battleground'))&&p.get('foundry')!=='off';

export function foundryAnchors(w,reserved=new Set()){
 const wolves=(w.camps??[]).filter(z=>z.name==='Киберволк'||z.species==='cyberwolf');
 const a=wolves.find(z=>z.owner===0),b=wolves.find(z=>z.owner===1), result=new Map(),rocks=w.rocks??[];
 if(!a||!b)return result;
 const choices=rocks.filter(z=>!reserved.has(z)&&z.r>=31&&dist(z,home(a))>135&&dist(z,home(a))<335)
  .sort((z,k)=>dist(z,home(a))-dist(k,home(a)));
 for(const z of choices){
  const mate=rocks.find(q=>!reserved.has(q)&&q.r===z.r&&q.zone===z.zone&&
     Math.hypot(q.x+z.x-w.size,q.y+z.y-w.size)<.1&&dist(q,home(b))<335);
  if(mate){result.set(a,z);result.set(b,mate);break}
 }
 return result;
}
const buffer=()=>({positions:[],normals:[],colors:[],indices:[]});
const steel=['6a7887','768798','8b9ca5','566b7e','a2aca7'];
const core=['4a384c','503b51','543e52','453848'];
const oxide=['56434c','624452','765549','80574d'];
const trim='538d9a',silver='9ebbc0',ice='87babf',bronze='af826c';
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
function face(g,pts,hex,light=1,up=false) {
 const val=parseInt(hex,16), clr=[val>>16,val>>8&255,val&255].map(x=>clamp(x*light/255,0,1));
 const [a,b,c]=pts,u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const d=Math.hypot(...n)||1,before=g.positions.length/3;
 for(const p of pts){g.positions.push(...p);g.colors.push(...clr,1);g.normals.push(...(up?[0,1,0]:n.map(t=>t/d)))}
 for(let i=1;i+1<pts.length;i++)g.indices.push(before,before+i+1,before+i);
}
export function buildFoundry(actor,{height,entryAngle,anchor}){
 const p=home(actor),floor=buffer(),details=buffer();
 const ax=Math.cos(entryAngle),az=Math.sin(entryAngle);
 const on=(u,v,h)=>{
  const x=p.x+u*ax-v*az,z=p.y+u*az+v*ax;
  return [x,height(x,z)+h,z];
 };
 // Riveted polygonal repair deck. Small tiles conform to the original height
 // interpolation, and the center remains muted to frame cyan eyes and armor.
 const usable=(u,v)=>Math.abs(u)<44&&Math.abs(v)<33&&(Math.abs(u)+.84*Math.abs(v)<55);
 const step=(i,r,h)=>on(Math.cos(i*TAU/24)*r,Math.sin(i*TAU/24)*r,h);
 for(let i=0;i<24;i++){
  const n=i+1;
  face(floor,[on(0,0,.51),step(i,17,.54),step(n,17,.54)],pick(core,i),1,true);
  face(floor,[step(i,17,.53),step(i,25.5,.55),step(n,25.5,.55),step(n,17,.53)],pick(core,i+1),.95,true);
  face(details,[step(i,24,.66),step(i,25,.66),step(n,25,.66),step(n,24,.66)],i%4===0?bronze:'785b73',.90,true);
  if(i%3===0)face(details,[step(i-.21,18,.64),step(i+.2,18,.64),step(i+.24,23,.64),step(i-.15,23,.64)],'927b7a',.86,true);
 }

 for(let i=-6;i<6;i++)for(let j=-5;j<5;j++){
  const u=i*7.8+((j+8)%2?2.6:0),v=j*7.5,midX=u+3.9,midY=v+3.75;
  if(!usable(midX,midY)||Math.hypot(midX,midY)<22)continue;
  const border=Math.abs(midX)+.75*Math.abs(midY)>39.5||Math.abs(midY)>25.5;
  const slab=(inset,h)=>[on(u+inset,v+inset,h),on(u+7.8-inset,v+inset,h),
    on(u+7.8-inset,v+7.5-inset,h),on(u+inset,v+7.5-inset,h)];
  face(floor,slab(0,.35),border?'4b5260':'454451',1,true);
  face(floor,slab(.27,.49),border?pick(steel,i+j*3):pick(core,i+j*3),1,true);
  if(border&&(i+2*j)%4===0){
   const r=.61,x=midX-.6,z=midY+.8;
   face(details,[on(x-r,z,.61),on(x,z-r,.61),on(x+r,z,.61),on(x,z+r,.61)],silver,.96,true);
  }
 }
 const panel=(pts,c,h=.60)=>face(details,pts.map(([u,v])=>on(u,v,h)),c,1,true);
 // Signal chevrons and maintenance rails face the actual approach.
 for(const s of [-1,1]){
  panel([[-29,s*17],[-26,s*17],[5,s*19],[8,s*20],[-28,s*18.7]],trim);
  for(const z of [-1,0,1])panel([[29+z*5,s*5],[34+z*5,s*8],[37+z*5,s*8],[32+z*5,s*4]],ice);
  for(let i=0;i<6;i++){
   const u=-27+i*8.0,v=s*(26+.45*(i%2));
   panel([[u,v],[u+4.5,v],[u+5.2,v+s*1.15],[u-.3,v+s*1.15]],bronze,.63);
  }
 }
 // One broken path of flush copper inlays to connect the machine, not a wall.
 if(anchor){
  const a=Math.atan2(anchor.y-p.y,anchor.x-p.x),co=Math.cos(a),si=Math.sin(a), length=dist(p,anchor);
  const ground=(u,v,h)=>{
    const x=p.x+u*co-v*si,z=p.y+u*si+v*co;
    return [x,height(x,z)+h,z];
  };
  for(let i=0;i<13;i++){
   const u=47+i*(length-80)/13,t=7*Math.sin(i*.27),s=i%3===0?5.6:3.7;
   if(i===7)continue;
   for(const j of [-1,1]){
    const v=t+j*(s+2),p1=ground(u-2.3,v-1.35,.42),p2=ground(u+3.5,v-1.25,.42),
     p3=ground(u+4.1,v+1.1,.42),p4=ground(u-2.5,v+1.2,.42);
    face(floor,[p1,p2,p3,p4],i%4===0?bronze:trim,.84,true);
   }
   if(i%3===0)face(floor,[ground(u-1,t-s,.36),ground(u+1,t-s,.36),ground(u+2,t+s,.36),ground(u-1.6,t+s,.36)],steel[1],.92,true);
  }

  // The copper generator lives on the existing collision rock. Cross-section
  // is a beveled plinth with excavated chamber, flywheel, teeth, vents and piping.
  const across=a+1.11,dx=Math.cos(across),dz=Math.sin(across),Y=height(anchor.x,anchor.y), size=anchor.r/35;
  const point=(u,y,v)=>[anchor.x+(u*dx-v*dz)*size,Y+y*size,anchor.y+(u*dz+v*dx)*size];
  const paint=(pts,c,s=1,up=false)=>face(details,pts.map(p=>point(...p)),c,s,up);
  const ctrl=(u,v,l,w,y,k=.22)=>{const d=Math.min(l,w)*k;
    return [[u-l+d,y,v-w],[u+l-d,y,v-w],[u+l,y,v-w+d],[u+l,y,v+w-d],
      [u+l-d,y,v+w],[u-l+d,y,v+w],[u-l,y,v+w-d],[u-l,y,v-w+d]];};
  const box=(u,v,l,w,base,h,color,shrink=0)=>{
   const A=ctrl(u,v,l,w,base),B=ctrl(u,v,l-shrink,w-shrink,base+h);
   paint([...B].reverse(),color,1.02,true);
   for(let i=0;i<8;i++){const j=(i+1)%8;paint([A[i],A[j],B[j],B[i]],color,.74+(i%4)*.071);}
  };
  box(0,0,23,17,-2.6,5.4,'4f555e',.8);
  box(0,0,21,15.6,2.7,3.4,steel[1],.6);
  box(0,0,19.2,14.1,6.1,2.3,steel[0]);
  box(0,0,16.4,12.3,8.4,5.1,oxide[0],1.5);
  box(0,0,13.6,10.7,13.5,1.6,steel[2]);
  for(const s of [-1,1]){
   box(s*14,0,4.6,5.8,12.3,6.8,oxide[1],.7);
   box(s*14,0,4.3,5.45,19.1,1.5,bronze,.7);
   box(s*10,-.8,3.5,5.2,14.5,12.2,steel[3],.56);
  }
  const N=24,Cy=30;
  const arc=(a,r,dep)=>[Math.cos(a)*r,Cy+Math.sin(a)*r,dep];
  for(let i=0;i<N;i++){
   const t=i*TAU/N, k=(i+1)*TAU/N;
   for(const side of [-1,1])paint([arc(t,9.75,side*4.1),arc(t,16.0,side*4.1),
     arc(k,16.0,side*4.1),arc(k,9.75,side*4.1)],pick(oxide,i),1);
   paint([arc(t,16,-4.1),arc(t,16,4.1),arc(k,16,4.1),arc(k,16,-4.1)],pick(steel,i),.83);
   paint([arc(t,9.75,4.1),arc(t,9.75,-4.1),arc(k,9.75,-4.1),arc(k,9.75,4.1)],'333748');
   for(const side of [-1,1])paint([arc(t,12.8,side*4.20),arc(t,14.05,side*4.20),
      arc(k,14.05,side*4.20),arc(k,12.8,side*4.20)],i%4===0?'cee0cc':trim,.97);
   if(i%3===0){
    const at=t+.11, u=Math.cos(at)*16.75,y=Cy+Math.sin(at)*16.75;
    box(u,0,1.9,3.61,y-1.15,2.6,pick(steel,i),.53);
   }
  }
  function disc(r,depth,color){
   for(let i=0;i<16;i++){const t=i*TAU/16,k=(i+1)*TAU/16;
    paint([[0,Cy,depth],arc(t,r,depth),arc(k,r,depth)],color,i%2?.94:1);
   }
  }
  disc(4.1,5,steel[4]);disc(4.1,-5,steel[4]);
  disc(2.15,5.15,ice);disc(2.15,-5.15,ice);
  for(const s of [-1,1])for(const t of [0,TAU/3,2*TAU/3]){
   const dt=.18;
   paint([arc(t-.52,2.85,s*4.42),arc(t+dt,9.7,s*4.27),
    arc(t+dt+.21,9.7,s*4.27),arc(t+.21,3.4,s*4.42)],'81939b',1.04);
  }
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const u=-8+i*4;
   paint([[u,10.2,s*12.35],[u+.95,10.2,s*12.35],[u+.95,12.1,s*12.1],[u,12.1,s*12.1]],'303b49');
  }
 }
 return {floor,details,anchor};
}
