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
// Entirely replace the octagonal shelf at the two existing authored
// plasma-rock anchors with three separately grounded weathered formations.
// The simulation rock, camp floor, feed lines and navigation are untouched.
function naturalPlasmaGrowth(actor,anchor,height){
 const p=home(actor),valid=anchor?.r===42&&anchor.zone==='ruins'&&
  ((actor.owner===0&&p.x===830&&p.y===712&&anchor.x===902&&anchor.y===537)||
   (actor.owner===1&&p.x===2170&&p.y===2288&&anchor.x===2098&&anchor.y===2463));
 if(!valid||typeof height!=='function')return null;
 const a=Math.atan2(p.y-anchor.y,p.x-anchor.x),c=Math.cos(a),s=Math.sin(a),k=anchor.r/35,g=buffer(),uvs=[];
 // Distinct irregular profiles, shared footprint/radius; no pedestal ring.
 const forms=actor.owner===0?[
  [-9,1,14,10,9.8,.16,30,5.2,-4,2],
  [9,5,11,9,7.3,-.72,17,3.9,3,-2],
  [4,-12,10,7,5.8,.91,21,3.4,2,4]
 ]:[
  [-8,-4,13,10,8.8,-.21,28,5.0,-5,-2],
  [9,-8,10,9,6.2,.57,20,3.8,4,-2],
  [4,11,12,7,7.0,-.84,17,3.4,1,3]
 ];
 const rgba0=.5/16,row=.25;
 const at=(u,v,h)=>{const x=anchor.x+(c*u-s*v)*k,z=anchor.y+(s*u+c*v)*k,y=height(x,z);return [x,y+h*k,z]};
 const rockColors=['625e4c','756c54','595a4b','847959','536347','687e46'];
 const oreColors=['bd8b37','efc976','a3b75d','d5be6f','797a38'];
 let groundContacts=0,oreVertices=0;
 function emit(points,center,tone,glows){
  if(points.some(v=>v.some(x=>!Number.isFinite(x))))return false;
  const [A,D,E]=points,u=D.map((x,i)=>x-A[i]),v=E.map((x,i)=>x-A[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(Math.hypot(...n)<1e-7)return false;
  // face() reverses its triangle indices. Emit inward order and invert the
  // computed normal so native winding and outward lighting agree.
  const mid=[0,1,2].map(i=>points.reduce((q,x)=>q+x[i],0)/points.length);
  const reverse=n.reduce((sum,x,i)=>sum+x*(mid[i]-center[i]),0)>0;
  const order=reverse?[...points].reverse():points,weights=reverse?[...glows].reverse():glows;
  const before=g.normals.length;face(g,order,tone,1,false);for(let i=before;i<g.normals.length;i++)g.normals[i]*=-1;
  for(const w of weights){uvs.push(rgba0+15*Math.max(0,Math.min(1,w))/16,row);if(w>0)oreVertices++;}
  return true;
 }
 for(let id=0;id<forms.length;id++){
  const [x,z,rx,rz,h,rot,tip,sr,leanX,leanZ]=forms[id],n=6,rings=[],center=at(x,z,h*.45);
  const variation=[.88,1,.76,.94,.80,1.02];
  for(let j=0;j<3;j++){
   const points=[];
   for(let i=0;i<n;i++){
    const t=rot+i*TAU/n+.11*Math.sin(i*4.1+id),f=variation[(i+id)%n]*[.89,1,.63][j],shift=j===2?.16:0;
    const hh=j===0?-.70:j===1?h*(.45+.12*Math.sin(i*2.3+id)):h*(.79+.16*Math.cos(i*1.87+id));
    points.push(at(x+Math.cos(t)*rx*f+shift*rx,z+Math.sin(t)*rz*f-shift*rz*.6,hh));
    if(j===0)groundContacts++;
   }
   rings.push(points);
  }
  const cap=at(x+rx*.12,z-rz*.08,h*.93);
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   for(let band=0;band<2;band++){
    const tone=rockColors[(i+id*2+(band?3:0))%rockColors.length];
    if(!emit([rings[band][i],rings[band][j],rings[band+1][j],rings[band+1][i]],center,tone,[0,0,0,0]))return null;
   }
   if(!emit([rings[2][i],rings[2][j],cap],center,rockColors[(i%3===0?5:4)], [0,0,0]))return null;
  }
  // Shards root inside each boulder rather than sitting on a masonry socket.
  // Offset five-sided fractures, broad faces and warm honey/olive mineral
  // coloration; the shared ramp supplies emission only inside ore faces.
  const low=[],high=[],m=5,baseH=h*.56,upper=baseH+(tip-baseH)*.64,origin=at(x,z,baseH+(tip-baseH)*.35),end=at(x+leanX,z+leanZ,tip);
  for(let i=0;i<m;i++){
   const t=rot+.73+i*TAU/m,r=sr*(.82+.18*Math.cos(i*2.15+id));
   low.push(at(x+Math.cos(t)*r*.83,z+Math.sin(t)*r*.83,baseH+.33*Math.sin(i+id)));
   high.push(at(x+Math.cos(t)*r*.72+leanX*.61,z+Math.sin(t)*r*.72+leanZ*.61,upper+1.1*Math.sin(i*2.1+id)));
  }
  for(let i=0;i<m;i++){
   const j=(i+1)%m,tone=oreColors[(i+id)%oreColors.length],ridge=.68+.25*(i%2);
   if(!emit([low[i],low[j],high[j],high[i]],origin,tone,[.06,.10,.52,ridge]))return null;
   if(!emit([high[i],high[j],end],origin,oreColors[(i+id+1)%oreColors.length],[ridge,.62,1]))return null;
  }
 }
 if(g.positions.length/3>=344||g.indices.length/3>160||uvs.length!==g.positions.length/3*2)return null;
 for(let i=0;i<g.positions.length;i+=3)if(Math.hypot(g.positions[i]-anchor.x,g.positions[i+2]-anchor.y)>anchor.r)return null;
 return {g,uvs,report:{active:true,flatPedestals:0,rockClusters:3,shards:3,groundContacts,oreVertices,vertices:g.positions.length/3,triangles:g.indices.length/3}};
}
export function buildReactor(actor,{height,entryAngle,anchor,outwardNormals=false,stoneBase=false,stoneGround=false,crystalSilhouette=false,crystalPigment=null,naturalGrowth=false}){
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

 if(naturalGrowth&&outwardNormals){
  const natural=naturalPlasmaGrowth(actor,anchor,height);
  if(natural){
   const offset=details.positions.length/3,origUvs=Array.from({length:offset*2},(_,i)=>i%2?.25:.03125);
   for(const key of ['positions','normals','colors'])details[key].push(...natural.g[key]);
   details.indices.push(...natural.g.indices.map(i=>i+offset));details.uvs=origUvs.concat(natural.uvs);
   return {floor,details,anchor,naturalGrowth:natural.report};
  }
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
  // Existing two mirrored plasma gardens only; exact terrain/actor/rock guard.
  // A stepped weathered stone socket instead of a uniform solid octagon. Its
  // original bottom octagon and upper socket contact are exact; no enlargement.
  const approvedStone=stoneBase&&outwardNormals&&anchor.r===42&&anchor.zone==='ruins'&&Number.isFinite(Y)&&
   ((actor.owner===0&&p.x===830&&p.y===712&&anchor.x===902&&anchor.y===537)||
    (actor.owner===1&&p.x===2170&&p.y===2288&&anchor.x===2098&&anchor.y===2463));
  let groundFit=false;
  if(approvedStone){
   const rings=[
    {r:[25,25,25,25,25,25,25,25],y:[-5,-5,-5,-5,-5,-5,-5,-5]},
    {r:[23.9,23.15,23.75,22.95,23.7,23.2,23.85,23.35],y:[.15,1.5,.55,1.15,.35,1.35,.70,1.7]},
    {r:[21.1,19.8,21.4,20.3,21.0,19.55,20.6,20.15],y:[4.75,5.45,4.3,5.1,4.65,5.6,5.2,4.45]},
    {r:[15,15,15,15,15,15,15,15],y:[8,8,8,8,8,8,8,8]}
   ];
   // Existing lower vertices only. The source strategic rock was replaced
   // entirely by the reactor; measured terrain under all eight outer vertices
   // is 3.8..6.8 world units lower than the old flat bottom. Fit the exposed
   // course independently to terrain, with a .72-unit buried edge overlap.
   // Sample every <=2.5 units along all eight old footprint edges, never
   // move XZ, upper courses, crystal sockets or simulation collision.
   if(stoneGround){
    const sample=(i,t=0)=>{
     const a=i*TAU/8,b=(i+1)*TAU/8,ux=(1-t)*25*Math.cos(a)+t*25*Math.cos(b),uz=(1-t)*25*Math.sin(a)+t*25*Math.sin(b);
     const [x,,z]=at(ux,0,uz),h=height(x,z);
     return Number.isFinite(h)?(h-Y-.72)/k:NaN;
    };
    const fitted=Array.from({length:8},(_,i)=>Math.min(-5,sample(i))),adjust=Array(8).fill(0),segments=Math.ceil(2*25*k*Math.sin(Math.PI/8)/2.5);
    if(fitted.every(Number.isFinite)){
     let valid=true;
     for(let i=0;i<8;i++)for(let j=0;j<=segments;j++){
      const t=j/segments,h=sample(i,t),q=i===7?0:i+1;
      if(!Number.isFinite(h)){valid=false;continue}
      const delta=fitted[i]*(1-t)+fitted[q]*t-h;
      adjust[i]=Math.max(adjust[i],delta);adjust[q]=Math.max(adjust[q],delta);
     }
     const y=fitted.map((h,i)=>h-adjust[i]);
     if(valid&&y.every(h=>Number.isFinite(h)&&h>=-13&&h<=-5)){rings[0].y=y;groundFit=true;}
    }
   }
   const tone=[['52565a','555954','505852','565752','515650','575b53','525952','505451'],
    ['75756e','6b7067','767970','6f736e','72756c','797a70','6d736b','73766e'],
    ['85847a','777d74','85877c','7c8179','818378','898a7e','7b8177','82847a']];
   const point=(ring,i)=>{const k=i%8,t=k*TAU/8;return [Math.cos(t)*ring.r[k],ring.y[k],Math.sin(t)*ring.r[k]]};
   for(let j=0;j<3;j++)for(let i=0;i<8;i++){
    const A=point(rings[j],i),B=point(rings[j],i+1),C=point(rings[j+1],i+1),D=point(rings[j+1],i);
    // Explicit triangles: individually correct normals for nonplanar stone
    // courses. Preserve original outward-normal policy and winding.
    high([A,B,C],tone[j][i],.96);high([A,C,D],tone[j][i],1.01);
   }
   // Remove duplicated centre vertices and eight degenerate cap faces.
   for(let i=0;i<8;i++)high([point(rings[3],i),point(rings[3],i+1),[0,8,0]],i%2?'585a60':'555960');
  }else{
   shelf(25,24,-5,4,'514958');shelf(24,20,4,7,'625970');
   shelf(20,15,7,8,'494452');shelf(15,0,8,8,'373044');
  }
  const palette=['397292','4993a7','71bdcc','5199b2','544c78','426682'];
  // Six-sided prisms with offset tips and a layered vein, not repeated cylinders.
  const pigmentSnapshots=[];let pigmentFailed=false;
  function shard(u,v,r,top,lean,skew,sider,id){
   const point=(i,y,k,off=0)=>[u+Math.cos(i*TAU/6+skew)*r*k+off*lean,y,v+Math.sin(i*TAU/6+skew)*r*k-off*lean*.32];
   if(approvedStone&&groundFit&&crystalSilhouette){
    // Preserve the six original lower attachment points and exact unique tip.
    // New upper vertices stay within the author's old prism/tip hull. Three
    // staggered mineral growth ridges are shared by both adjacent faces.
    const base=Array.from({length:6},(_,i)=>point(i,7,.68));
    const upper=Array.from({length:6},(_,i)=>{
     const authored=point(i,top*.69,1,.30),t=[.99,.83,.95,.88,1,.91][(i+id*2)%6];
     const P=base[i].map((q,k)=>q+(authored[k]-q)*t),center=[u+.30*lean*t,P[1],v-.30*lean*.32*t],shrink=[.93,.78,.96,.86,1,.91][(i+id)%6];
     return [center[0]+(P[0]-center[0])*shrink,P[1],center[2]+(P[2]-center[2])*shrink];
    });
    const mid=new Map();for(let i=id%2;i<6;i+=2){
     const t=[.46,.61,.52][(Math.floor(i/2)+id)%3],P=base[i].map((q,k)=>q+(upper[i][k]-q)*t),fraction=(P[1]-7)/(top*.69-7),center=[u+.30*lean*fraction,P[1],v-.30*lean*.32*fraction],retract=[.87,.94,.90][(Math.floor(i/2)+id)%3];
     mid.set(i,[center[0]+(P[0]-center[0])*retract,P[1],center[2]+(P[2]-center[2])*retract]);
    }
    const mineral=(pts,role,face,color,light=1)=>{
     const start=details.positions.length/3;high(pts,color,light);
     if(typeof crystalPigment==='function'&&!pigmentFailed){const end=details.positions.length/3;const colors=details.colors.slice(start*4,end*4);pigmentSnapshots.push({start,colors});try{const result=crystalPigment(details,{start,end,role,shard:id,face,localY:pts.map(p=>p[1]),base:7,top,hex:color,light,outwardNormals,expectedNormals:details.normals.slice(start*3,end*3)});if(!result?.ok)pigmentFailed=true;}catch{pigmentFailed=true;}}
    };
    for(let i=0;i<6;i++){
     const j=(i+1)%6,B=base[i],D=base[j],E=upper[j],F=upper[i],M=mid.get(i)||mid.get(j),col=palette[(i+sider)%6];
     const facets=mid.has(i)?[[M,B,D],[M,D,E],[M,E,F]]:[[M,E,F],[M,F,B],[M,B,D]];
     for(const pts of facets)mineral(pts,'body',i,col);
     mineral([F,E,point(0,top,0,1)],'tip',i,palette[(i+sider+1)%6],1.07);
    }
    return;
   }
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
  shard(-2,0,6.8,35,-5,.30,0,0);shard(8,6,4.5,24,4,.14,2,1);
  shard(7,-7,3.3,19,5,.6,3,2);shard(-10,-6,3.7,22,-3,.4,1,3);
  if(pigmentFailed)for(const {start,colors} of pigmentSnapshots)for(let i=0;i<colors.length;i++)details.colors[start*4+i]=colors[i];
 }
 return {floor,details,anchor};
}
