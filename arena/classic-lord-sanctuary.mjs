// Isolated 045+ architectural landmark candidate. Preserve 020 river court,
// seal/inlays, actual curved ceramic roof, original opacity and safe placement.
import {buildLordSanctuary as baseBuild,planLordSanctuary,lordShrineOpacity,sanctuaryOn,shrineAtlasSlot} from './classic-lord-sanctuary-final.mjs';
export {planLordSanctuary,lordShrineOpacity,sanctuaryOn,shrineAtlasSlot};
export const HERITAGE_LORD_SITE=Object.freeze({home:{x:880,y:1323},anchor:{x:994.3005275947974,y:1239.289861621419},maxDetailTriangles:2276,maxDetailVertices:4452,heroHeight:48});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>a.map(x=>x/(Math.hypot(...a)||1));
const stone=['92978a','a6a18e','8f8e7d','b0a88f','949a87'],darkStone='6d786c',coping='b4b19c',wood='874e3c',cedar='a36749',woodShade='654037',bronze='b69a61',bellDark='806849',roofAccent='435c68',roofLight='59747c';
function originalRange(g,a,b,out){const off=out.positions.length/3;out.positions.push(...g.positions.slice(a*3,b*3));out.normals.push(...g.normals.slice(a*3,b*3));out.colors.push(...g.colors.slice(a*4,b*4));out.uvs.push(...g.uvs.slice(a*2,b*2));for(let i=0;i<g.indices.length;i+=3){const t=g.indices.slice(i,i+3);if(t.every(j=>j>=a&&j<b))out.indices.push(...t.map(j=>j-a+off));else if(t.some(j=>j>=a&&j<b))throw Error('source range split')}}
function pointBounds(d){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<d.positions.length;i++){let k=i%3;lo[k]=Math.min(lo[k],d.positions[i]);hi[k]=Math.max(hi[k],d.positions[i])}return [lo,hi]}
function buildHeritageMonument(plan,height,base){
 const Y=height(plan.x,plan.z),out={positions:[],normals:[],colors:[],uvs:[],indices:[]},roles={},support=[],semantic={stoneCourses:[],lanterns:[],mainPosts:[],brackets:[],bellRings:[],routeFacing:plan.side};
 const P=(p)=>{const q=plan.point(p[0],p[2]);return [q[0],Y+p[1],q[1]]},R=(p)=>{const w=plan.point(p[0],p[2]);return height(w[0],w[1])-Y};
 let role='court';
 function face(p,want,hex,slot=2,shade=1){
  let n=cross(sub(p[1],p[0]),sub(p[2],p[0]));if(Math.hypot(...n)<1e-8)return;
  if(dot(n,want)<0){p=p.slice().reverse();n=n.map(x=>-x)}
  const world=p.map(P),N=unit(cross(sub(world[1],world[0]),sub(world[2],world[0]))),i=out.positions.length/3,c=parseInt(hex,16),rgb=[c>>16,c>>8&255,c&255].map(v=>clamp(v*shade/255));
  const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),dims=axis===1?[0,2]:axis===0?[2,1]:[0,1],uv=slot>=4?p.map(()=>slot===5?[.94,.017]:[.994,.006]):(()=>{const q=p.map(x=>dims.map(j=>x[j])),lo=[0,1].map(j=>Math.min(...q.map(x=>x[j]))),hi=[0,1].map(j=>Math.max(...q.map(x=>x[j]))),pitch=slot===0?30:slot===1?36:20,den=hi.map((x,j)=>Math.max(pitch,x-lo[j])),seed=.2+.6*Math.abs(Math.sin(p[0][0]*.21+p[0][2]*.37));return q.map(x=>[slot%2*.5+.012+.476*clamp((1-(hi[0]-lo[0])/den[0])*seed+(x[0]-lo[0])/den[0],.025,.975),1-(Math.floor(slot/2)*.5+.012+.476*clamp((1-(hi[1]-lo[1])/den[1])*(1-seed)+(x[1]-lo[1])/den[1],.025,.975))])})();
  for(let j=0;j<p.length;j++){out.positions.push(...world[j]);out.normals.push(...N);out.colors.push(...rgb,1);out.uvs.push(...uv[j])}
  // Match existing Babylon-facing index convention from 020 (normals authored
  // outward, triangulation reversed just as classic-lord-sanctuary-final).
  for(let j=1;j<p.length-1;j++){out.indices.push(i,i+j+1,i+j);roles[role]=(roles[role]||0)+1}
 }
 function ring(u,d,l,w,y,oct=false){let q;if(!oct)q=[[u-l,y,d-w],[u+l,y,d-w],[u+l,y,d+w],[u-l,y,d+w]];else{const k=Math.min(l,w)*.43;q=[[u-l+k,y,d-w],[u+l-k,y,d-w],[u+l,y,d-w+k],[u+l,y,d+w-k],[u+l-k,y,d+w],[u-l+k,y,d+w],[u-l,y,d+w-k],[u-l,y,d-w+k]]}
  // Original 020 plinth outer chamfer: no rectangular corner into water envelope.
  return q.map(p=>{const limit=70.72-Math.abs(p[0]);if(Math.abs(p[2])>limit)p[2]=Math.sign(p[2])*Math.max(0,limit);return p})}
 function plinth(u,d,l,w,y,h,hex,slot=2,l2=l,w2=w,oct=false,shade=1,topVisible=true){const A=ring(u,d,l,w,y,oct),B=ring(u,d,l2,w2,y+h,oct);if(topVisible)face(B,[0,1,0],hex,slot,Math.min(1.14,shade*1.10));for(let i=0;i<A.length;i++){const j=(i+1)%A.length,n=[(A[i][0]+A[j][0])/2-u,0,(A[i][2]+A[j][2])/2-d];face([A[i],A[j],B[j],B[i]],n,hex,slot,shade*(.86+.045*(i%4)))}return {bottom:A,top:B}}
 originalRange(base.details,0,544,out);
 // Three staggered waterline masonry courses. Each actual stone has a taper
 // and individual seam; the large bottom silhouette stays within u±61,d±18.
 role='masonry';
 const pieces=[[-61,-44],[-44,-26],[-26,-8],[-8,8],[8,27],[27,44],[44,61]];
 for(let i=0;i<pieces.length;i++){const [a,b]=pieces[i],u=(a+b)/2,l=(b-a)/2-.07,d=18,y=-3;const q=plinth(u,0,l,d,y,5.5,stone[(i+2)%5],2,l-.45,16.9,false,.88);semantic.stoneCourses.push({kind:'waterline',u,l,base:q.bottom});for(let j=0;j<q.bottom.length;j++){const A=q.bottom[j],B=q.bottom[(j+1)%q.bottom.length],n=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[2]-A[2])/3));for(let k=0;k<=n;k++){const t=k/n,p=A.map((v,i)=>v+(B[i]-v)*t),terrainY=Y+R(p),q=P(p);support.push({role:'waterline-bottom',x:q[0],z:q[2],surfaceY:q[1],terrainY,gap:q[1]-terrainY})}}}
 const upper=[[-58,-40],[-40,-21],[-21,-4],[-4,14],[14,34],[34,58]];
 for(let i=0;i<upper.length;i++){const [a,b]=upper[i],u=(a+b)/2,l=(b-a)/2-.12;plinth(u,0,l,15.9,2.5,5.2,stone[i%5],2,l-.40,14.8,false,.97);semantic.stoneCourses.push({kind:'staggered-ashlar',u,l})}
 // Continuous thin dressed coping under the structure, not an oversized slab.
 plinth(0,0,52,13.9,7.7,3.1,coping,2,51,13.4,true);
 plinth(0,0,36,11.8,10.8,2.35,coping,2,35.8,11.5,true);
 // Boss-facing decorative waterside steps, entirely in blocked river. Their
 // rise terminates at the existing plinth; not a new walkable bridge.
 for(let i=0;i<3;i++){const h=2.4+i*2.6,d=plan.side*(16.6-i*1.3);plinth(0,d,9.5-i*.85,1.35,2.5,h,stone[(i+1)%5],2,9.1-i*.85,1.25,false,1.02)}
 // Paired tōrō lanterns. Tapered stone bases frame amber window volume,
 // each timber upright physically meets a ceramic lantern roof.
 role='stone-lantern';
 for(const u of [-46,46]){
  plinth(u,0,9,9.1,10.8,3.1,stone[1],2,7.8,8.0,true);
  plinth(u,0,7.4,7.6,13.9,4.2,darkStone,2,4.4,4.7,true);
  plinth(u,0,2.8,3.15,18.1,7.7,stone[0],2,2.6,2.85,false);
  plinth(u,0,5.8,6.0,25.8,2.45,coping,2,5.25,5.45,true);
  plinth(u,0,3.45,3.75,28.25,5.4,'e6cc95',5,3.45,3.75,false,.90,false);
  for(const x of [-3.85,3.85])for(const z of [-4.1,4.1])plinth(u+x,z,.55,.55,28.25,5.55,wood,1,.55,.55,false,1,false);
  plinth(u,0,6.4,6.4,33.65,1.55,woodShade,1,6.2,6.2,true);
  plinth(u,0,6.8,6.8,35.2,3.6,roofAccent,0,3.2,3.2,true);
  plinth(u,0,3.2,3.2,38.8,2.1,roofLight,0,1.0,1.0,true);
  plinth(u,0,1.20,1.20,40.9,2.65,bronze,4,.72,.72,false);
  semantic.lanterns.push({u,baseY:10.8,windowY:28.25,roofY:35.2,topY:43.55});
 }
 // The main two columns are now visibly load-bearing cedar with stone shoes,
 // shoulder collars and a true layered Japanese tokyō bracket hierarchy.
 role='main-frame';
 for(const u of [-26,26]){
  plinth(u,0,6.1,6.3,13.15,2.6,darkStone,2,5.4,5.6,true);
  plinth(u,0,5.1,5.35,15.75,3.4,stone[1],2,4.1,4.5,true);
  plinth(u,0,3.9,4.25,19.15,25.1,wood,1,3.4,3.8,true,1,false);

  plinth(u,0,4.55,4.75,44.25,3.1,woodShade,1,4.55,4.75,false);
  plinth(u,0,6.0,5.4,47.35,2.45,cedar,1,6.6,5.8,false);
  plinth(u,0,7.3,6.0,49.8,2.75,wood,1,7.7,6.3,false);
  semantic.mainPosts.push({u,base:13.15,shaft:[19.15,44.25],bracketTop:52.55});
 }
 plinth(0,0,34.8,4.5,39.1,2.8,woodShade,1,34.4,4.45,false);
 plinth(0,0,33.8,5.3,49.4,4.45,wood,1,34.0,5.3,false);
 plinth(0,0,36.5,6.5,53.85,1.35,roofAccent,0,36.4,6.4,false);
 // Visible bearing blocks directly below the existing roof mesh.
 for(const u of [-31,-26,-21,21,26,31]){plinth(u,0,2.15,6.35,55.20,1.32,cedar,1,2.1,6.2,false,1,false);semantic.brackets.push({u,base:55.20,roofSeat:56.52})}
 // Restrained central lintel plaque facing the bank. Antique bronze, not a
 // luminous rectangle; retains the original radial sun/bell icon below.
 const d=plan.side*5.32;
 face([[-11,50.1,d],[11,50.1,d],[9.5,53.3,d],[-9.5,53.3,d]],[0,0,plan.side],woodShade,1,1);
 for(const u of [-7,0,7])face([[u-1.3,51.3,d+plan.side*.025],[u,52.7,d+plan.side*.025],[u+1.3,51.3,d+plan.side*.025],[u,50.6,d+plan.side*.025]],[0,0,plan.side],bronze,4,1);
 // Preserve the expensive previously accepted 020 ceramic roof and its seams
 // exactly, byte for byte at triangle attribute level.
 originalRange(base.details,2344,4244,out);
 // Actual turned bronze bell profile: flared lip, neck and hanger. Open
 // negative space around it remains clear behind the boss silhouette.
 role='bronze-bell';
 const profile=[[22.3,8.1,7.35],[23.0,9.0,7.70],[24.2,8.65,7.4],[27.1,7.2,6.1],[31.4,5.7,4.9],[34.5,4.5,3.9],[35.1,3.0,2.9]],N=10,pt=(i,r)=>[Math.cos(i*2*Math.PI/N)*r[1],r[0],Math.sin(i*2*Math.PI/N)*r[2]];
 for(let k=0;k<profile.length-1;k++){const a=profile[k],b=profile[k+1];for(let i=0;i<N;i++){const j=(i+1)%N,n=[Math.cos((i+.5)*2*Math.PI/N),0,Math.sin((i+.5)*2*Math.PI/N)];face([pt(i,a),pt(j,a),pt(j,b),pt(i,b)],n,k===1?bronze:k===0?bellDark:'a48a52',4,.91+(i%3)*.035)}semantic.bellRings.push({y:a[0],width:a[1],depth:a[2]})}
 // Dark interior face at the mouth above lip, not a solid block silhouette.
 const mouth=Array.from({length:N},(_,i)=>pt(i,profile[0]));face(mouth,[0,-1,0],bellDark,4,.78);
 plinth(0,0,2.85,2.95,35.1,1.9,bronze,4,2.3,2.5,true);
 plinth(0,0,1.05,1.15,37,14.6,bellDark,4,1.05,1.15,false);
 // Existing radial inlaid icon recreated as shallow worked-bronze relief,
 // not glowing text; radius within original 9.3.
 for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+.46,pt=(t,r)=>[Math.cos(t)*r,42+Math.sin(t)*r,plan.side*5.5];face([pt(a,7.5),pt(a,9.3),pt(b,9.3),pt(b,7.5)],[0,0,plan.side],bronze,4,.99)}
 const maxGap=Math.max(...support.map(q=>q.gap));return {details:out,report:{roles,semantic,support:{role:'waterline-bottom',samples:support,maxGap},anchor:{x:plan.x,y:plan.z},baseBounds:pointBounds(base.details),candidateBounds:pointBounds(out),fixedRanges:{court:[0,544],roof:[2344,4244]},originalDetailTriangles:base.details.indices.length/3,originalDetailVertices:base.details.positions.length/3,detailTriangles:out.indices.length/3,detailVertices:out.positions.length/3,originalFloorTriangles:base.floor.indices.length/3,visualOnly:true}}
}
export function buildLordSanctuary(home,params){
 const base=baseBuild(home,params);
 if(!base||params?.artMode!=='C'||Math.hypot(home.x-HERITAGE_LORD_SITE.home.x,home.y-HERITAGE_LORD_SITE.home.y)>.001)return base;
 const plan=planLordSanctuary(home,params.river);if(!plan||Math.hypot(plan.x-HERITAGE_LORD_SITE.anchor.x,plan.z-HERITAGE_LORD_SITE.anchor.y)>.01||base.details.positions.length/3!==4452||base.details.indices.length/3!==2276||!base.details.uvs)return {...base,heraldicArchitecture:{ok:false,reason:'source signature/anchor drift'}};
 try{
  const g=buildHeritageMonument(plan,params.height,base),r=g.report,a=r.baseBounds,b=r.candidateBounds;
  if(r.detailTriangles>HERITAGE_LORD_SITE.maxDetailTriangles||r.detailVertices>HERITAGE_LORD_SITE.maxDetailVertices||r.support.maxGap>-.30||b.some((p,i)=>p.some((x,j)=>i===0?x<a[0][j]-1e-5:x>a[1][j]+1e-5)))return {...base,heraldicArchitecture:{ok:false,reason:'budget, contact or original bounds',report:r}};
  // New monument only, not the unchanged fight floor or decorative seal.
  const start=544,positions=g.details.positions; // vertices before start exactly preserve battle-court inlay
  for(let i=start*3;i<positions.length;i+=3)if(!params.river.blocked(positions[i],positions[i+2]))return {...base,heraldicArchitecture:{ok:false,reason:'non-walkable envelope'}};
  return {...base,details:g.details,heraldicArchitecture:{ok:true,...r}}
 }catch(e){return {...base,heraldicArchitecture:{ok:false,reason:e.message}}}
}
