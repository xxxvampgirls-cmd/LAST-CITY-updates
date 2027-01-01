// Sakura only, original ordinary Lantern.glb (exact .10.2 Git blob
// 587d391c11f453c5c50ef66dc48647374235396d), never focal quarry lantern.
// Replace mesh in-place; same original ground ring, roof eaves/peak and layout.
// One existing vertex-colored material and existing extracted glow batch.
const EPS=1e-5,finite=Number.isFinite,sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u],dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),near=(a,b)=>Math.abs(a-b)<EPS;
const reject=reason=>({ok:false,reason});
function sourceSignature(d){
 if(!d||d.positions?.length!==486*3||d.normals?.length!==486*3||d.colors?.length!==486*4||d.indices?.length!==660||![d.positions,d.normals,d.colors,d.indices].every(a=>Array.from(a).every(finite)))return false;
 let sum=0,squares=0;
 for(let i=0;i<d.positions.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const x=d.positions[i+k];h=Math.imul(h^Math.round((k===1?x:Math.abs(x))*1e5),16777619)}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0}
 return sum===3293603790&&squares===483206090&&d.indices.every(k=>Number.isInteger(k)&&k>=0&&k<486);
}
function ringAt(d,Y,count){
 const map=new Map();for(let i=0;i<d.positions.length;i+=3){const p=Array.from(d.positions.slice(i,i+3));if(near(p[1],Y))map.set(p.map(x=>Math.fround(x)).join(','),p)}
 const r=[...map.values()].sort((a,b)=>Math.atan2(a[2],a[0])-Math.atan2(b[2],b[0]));return r.length===count?r:null;
}
const scaleRing=(r,k,y)=>r.map(p=>[p[0]*k,y,p[2]*k]);
// Same classifier as classic-world-09-safe lightPanels, exported for offline QA.
export function countLanternGlowTriangles(d,info={h:2.4700000286102295,minY:0}){
 const P=d.positions,N=d.normals,C=d.colors,I=d.indices;const isPanel=i=>{const y=(P[i*3+1]-info.minY)/info.h,r=C[i*4],g=C[i*4+1],b=C[i*4+2];return Math.abs(N[i*3+1])<=.62&&y>.57&&y<.88&&r>.74&&g>.34&&g<.73&&b<.38};
 let count=0;for(let j=0;j<I.length;j+=3)if(Array.from(I.slice(j,j+3)).every(isPanel))count++;return count;
}
export function buildLanternTorou(source){
 try{
 if(!sourceSignature(source))return reject('ordinary lantern source identity mismatch');
 const foot=ringAt(source,0,7),eave=ringAt(source,2.08,6),peak=ringAt(source,2.47,6);
 if(!foot||!eave||!peak)return reject('ground/eave/peak rings mismatch');
 const P=[],N=[],C=[],I=[],roles=[];
 const palette={
   plinth:[.48,.49,.42],stone:[.49,.52,.45],capital:[.61,.61,.53],roof:[.29,.36,.39],
   trim:[.38,.245,.18],frame:[.38,.25,.20],paper:[.96,.60,.225]
 };
 const vmap=new Map();
 function vertex(p,n,color){const key=[...p,...n,...color,1].map(Math.fround).join(',');if(vmap.has(key))return vmap.get(key);const i=P.length/3;P.push(...p);N.push(...n);C.push(...color,1);vmap.set(key,i);return i}
 function tri(a,b,c,want,role,mat,shade=1){
  let p=[a,b,c],n=cross(sub(b,a),sub(c,a)),len=Math.hypot(...n);if(len<1e-8)throw Error('degenerate lantern facet '+role);
  if(dot(n,want)<0){p=[a,c,b];n=n.map(x=>-x)}n=n.map(x=>x/len);
  for(const q of p)I.push(vertex(q,n,palette[mat].map(x=>x*shade)));roles.push(role);
 }
 function quad(a,b,c,d,want,role,mat,shade=1){tri(a,b,c,want,role,mat,shade);tri(a,c,d,want,role,mat,shade)}
 function wall(a,b,role,mat){
   if(a.length!==b.length)throw Error('ring count');
   for(let i=0;i<a.length;i++){const j=(i+1)%a.length,normal=[a[i][0]+a[j][0]+b[i][0]+b[j][0],0,a[i][2]+a[j][2]+b[i][2]+b[j][2]];
     quad(a[i],a[j],b[j],b[i],normal,role,mat,1+(.014*Math.sin(i*2.4)))}
 }
 function cap(a,up,role,mat){
   for(let i=1;i<a.length-1;i++)tri(a[0],a[i],a[i+1],[0,up,0],role,mat);
 }
 // Broad existing heptagonal footprint, visibly stepped stone base and
 // narrower upright shaft, wider capital supports the actual chamber.
 const base=[foot,scaleRing(foot,.95,.14),scaleRing(foot,.64,.20),scaleRing(foot,.46,.31),scaleRing(foot,.39,1.33),scaleRing(foot,.52,1.52)];
 cap(base[0],-1,'base-underside','plinth');
 for(let i=0;i<base.length-1;i++)wall(base[i],base[i+1],['foot-course','beveled-plinth','shaft-foot','shaft','capital'][i],i===4?'capital':i<2?'plinth':'stone');
 cap(base.at(-1),1,'capital-top','capital');
 // Hexagonal fire chamber uses same orientation as original roof. Six
 // recessed warm panels enclosed by broad dark cedar frame, not glowing
 // orange sphere. Glow overlay is regenerated from actual inner panels.
 const chamberBottom=scaleRing(eave,.54,1.50),lower=scaleRing(eave,.51,1.62),upper=scaleRing(eave,.51,2.00),upperCap=scaleRing(eave,.61,2.08);
 cap(chamberBottom,-1,'chamber-sill-bottom','trim');wall(chamberBottom,lower,'chamber-sill','trim');
 for(let i=0;i<6;i++){
   const j=(i+1)%6,a=lower[i],b=lower[j],c=upper[j],d=upper[i],normal=[a[0]+b[0],0,a[2]+b[2]],len=Math.hypot(normal[0],normal[2]),out=normal.map(x=>x/len);
   // inner reveal lies behind original frame silhouette, no z-fighting.
   const inset=(p,q,y)=>{const v=mix(p,q,.14);return [v[0]-out[0]*.018,y,v[2]-out[2]*.018]};
   const q=[inset(a,b,1.674),inset(b,a,1.674),inset(c,d,1.946),inset(d,c,1.946)],outer=[a,b,c,d];
   for(let k=0;k<4;k++)quad(outer[k],outer[(k+1)%4],q[(k+1)%4],q[k],out,'window-bevel','frame',k===2?1.1:.94);
   quad(q[0],q[1],q[2],q[3],out,'paper-window','paper');
 }
 wall(upper,upperCap,'chamber-crown','trim');
 // Existing roof boundary/peak exact, angled intermediate eave tiers give
 // recognizable Japanese garden lantern profile without new footprint.
 const roof=[eave,scaleRing(eave,.92,2.15),scaleRing(eave,.44,2.33),peak];
 cap(eave,-1,'roof-underside','roof');for(let i=0;i<roof.length-1;i++)wall(roof[i],roof[i+1],['eave-lip','sloped-roof','stepped-crest'][i],'roof');cap(peak,1,'roof-peak','roof');
 const data={positions:Float32Array.from(P),normals:Float32Array.from(N),colors:Float32Array.from(C),indices:Uint16Array.from(I)};
 const old=source.indices.length/3,triangles=I.length/3;
 const extrema=p=>[0,1,2].map(k=>[Math.min(...Array.from(p).filter((_,i)=>i%3===k)),Math.max(...Array.from(p).filter((_,i)=>i%3===k))]);
 const oldBounds=extrema(source.positions),newBounds=extrema(data.positions),ground=ringAt(data,0,7);
 if(triangles>old||!ground||!ground.every((p,i)=>p.every((x,k)=>near(x,foot[i][k])))||newBounds.some((q,i)=>q.some((x,j)=>!near(x,oldBounds[i][j]))))return reject('geometry/ground envelope budget');
 const glow=countLanternGlowTriangles(data),oldGlow=countLanternGlowTriangles(source);
 if(glow!==12||glow>oldGlow||roles.filter(x=>x==='paper-window').length!==glow)return reject('glow panel budget');
 return {ok:true,data,report:{sourceBlob:'587d391c11f453c5c50ef66dc48647374235396d',oldTriangles:old,newTriangles:triangles,triangleDelta:triangles-old,oldVertices:486,newVertices:data.positions.length/3,oldGlowTriangles:oldGlow,newGlowTriangles:glow,oldBounds,newBounds,groundRingExact:true,roofEaveExact:true,peakExact:true,materialReuse:'existing ordinary lantern vertex color + legacy glow extraction',newObjects:0,newMaterials:0,newTextures:0,newDrawsByDesign:0,roles}};
 }catch(e){return reject(String(e.message||e))}
}
