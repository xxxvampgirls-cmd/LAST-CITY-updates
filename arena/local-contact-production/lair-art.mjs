// LAIR ART R7: replace exact validated two-recess mesh (218 triangles), not
// terrain or collision. Natural stratified stone arch, shorter rocky overhang,
// symmetrically full clear opening. One source material and mesh, no textures.
const N=12,SITE_VERTICES=206,SITE_TRIANGLES=109,PI=Math.PI;
const finite=Number.isFinite,pt=(p,i)=>Array.from(p.slice(i*3,i*3+3)),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const same=(a,b,eps=.001)=>a.every((v,i)=>Math.abs(v-b[i])<eps);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hsh=(i,j)=>{let k=Math.imul(i+17,374761393)^Math.imul(j+37,668265263);k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/4294967295};
function oldRing(i,outer,front,edge,dir,z0,h0){
 const theta=i*PI/N,h=Math.sin(theta),c=Math.cos(theta),r=(outer?86:59)*(1+.045*Math.sin(i*2.7+(outer?1:0)));
 return [front?edge+dir*(6+61*Math.pow(Math.max(0,(h-.78)/.22),1.4)):edge-dir*(56+7*Math.sin(i*1.6)),h0+(outer?96:76)*h*(1+.035*Math.sin(i*2.13)),z0+c*r];
}
function oldQuads(edge,dir,z0,h0){
 const a=[],r=(i,o,f)=>oldRing(i,o,f,edge,dir,z0,h0);
 for(let i=0;i<N;i++){a.push([r(i,1,1),r(i,0,1),r(i+1,0,1),r(i+1,1,1)]);a.push([r(i,1,0),r(i+1,1,0),r(i+1,0,0),r(i,0,0)]);a.push([r(i,0,1),r(i,0,0),r(i+1,0,0),r(i+1,0,1)]);a.push([r(i,1,1),r(i+1,1,1),r(i+1,1,0),r(i,1,0)]);}
 return a;
}
function convexContains(poly,p){let a=0,b=0;for(let i=0;i<poly.length;i++){const u=poly[i],v=poly[(i+1)%poly.length],c=(v[0]-u[0])*(p[1]-u[1])-(v[1]-u[1])*(p[0]-u[0]);a=Math.max(a,c);b=Math.min(b,c)}return a<1e-6||b>-1e-6}
function area(poly){return Math.abs(poly.reduce((s,q,i)=>s+q[0]*poly[(i+1)%poly.length][1]-q[1]*poly[(i+1)%poly.length][0],0))*.5}
function readSite(src,s){
 const off=s*SITE_VERTICES,ib=s*SITE_TRIANGLES*3,p=src.positions,ix=src.indices;
 const cap=Array.from({length:14},(_,i)=>pt(p,off+192+i)),edge=cap[13][0]>1500?3000:0,dir=edge===3000?-1:1,z0=edge===3000?2480:520,h0=cap[0][1];
 if(!same(cap[13],[edge-dir*85,h0+26,z0+2.5]))throw Error('recess center drift');
 const q=oldQuads(edge,dir,z0,h0);
 for(let j=0;j<48;j++){
  const a=Array.from({length:4},(_,i)=>pt(p,off+j*4+i));if(!q[j].every(x=>a.some(y=>same(x,y))))throw Error('original ring signature drift '+s+':'+j);
  let k=off+j*4;const x=[k,k+1,k+2,k,k+2,k+3];if(!x.every((v,i)=>ix[ib+j*6+i]===v))throw Error('source quad triangle drift');
 }
 for(let i=0;i<13;i++)if(!same(cap[i],oldRing(i,0,0,edge,dir,z0,h0)))throw Error('recess ring drift');
 for(let i=0;i<13;i++){const ids=Array.from(ix.slice(ib+288+i*3,ib+288+i*3+3)).sort((a,b)=>a-b),expected=[off+192+i,off+192+((i+1)%13),off+205].sort((a,b)=>a-b);if(!ids.every((v,j)=>v===expected[j]))throw Error('recess cap indices drift');}
 const local=p=>[(p[0]-edge)*dir,p[1]-h0,(p[2]-z0)*dir];
 const all=Array.from({length:SITE_VERTICES},(_,i)=>local(pt(src.positions,off+i)));
 const bounds=[0,1,2].map(i=>[Math.min(...all.map(p=>p[i])),Math.max(...all.map(p=>p[i]))]);
 // Original body/cap color families; reject radically different vertex source.
 const colors=Array.from(src.colors.slice(off*4,(off+SITE_VERTICES)*4));for(let i=0;i<colors.length;i+=4){if(Math.abs(colors[i+3]-1)>1e-5||colors.slice(i,i+3).some(x=>x<.06||x>.65))throw Error('unexpected source pigments')}
 return {edge,dir,z0,h0,off,cap,local,bounds,oldArc:cap.slice(0,13).map(p=>[p[2]-z0,p[1]-h0])};
}
export function buildLairArt(src){
 const reject=reason=>({ok:false,reason});
 try{
 if(!src||src.positions?.length!==2*SITE_VERTICES*3||src.indices?.length!==2*SITE_TRIANGLES*3||src.normals?.length!==src.positions.length||src.colors?.length!==2*SITE_VERTICES*4||![src.positions,src.indices,src.normals,src.colors].every(a=>Array.from(a).every(finite)))return reject('source shape mismatch');
 const sites=[readSite(src,0),readSite(src,1)];if(sites[0].edge===sites[1].edge||Math.abs(sites[0].h0-sites[1].h0)>.001)return reject('mirrored site mismatch');
 // Symmetric envelope contains the source inner opening from BOTH independently
 // decoded sites, and both reflections. The extra margin is <= ~3 units.
 // Opening shape at every depth is the same, no intruding rocks/cap panel.
 const opening=Array.from({length:N+1},(_,i)=>{
   const q=sites.flatMap(s=>[s.oldArc[i],s.oldArc[N-i]]),t=i*PI/N,h=Math.sin(t),c=Math.cos(t);
   const Z=Math.abs(c)<1e-8?0:Math.sign(c)*(Math.max(...q.map(v=>Math.abs(v[0])))+.22*Math.abs(c));
   const Y=h<1e-8?0:Math.max(...q.map(v=>v[1]))+.22*h;
   return [Z,Y];
 });
 if(sites.some(s=>s.oldArc.some(q=>!convexContains(opening,q)||!convexContains(opening,[-q[0],q[1]]))))return reject('clearance polygon failed');
 const out={positions:[],indices:[],normals:[],colors:[]},reports=[],localMeshes=[];
 const oldDepth=Array.from({length:N+1},(_,i)=>6+61*Math.pow(Math.max(0,(Math.sin(i*PI/N)-.78)/.22),1.4));
 // Symmetric front depth cap: no source footprint intrudes further into play
 // than original ring at corresponding angle. Crown protrusion 67 -> 27.
 const frontDepth=opening.map((q,i)=>Math.min(oldDepth[i],6+21*Math.pow(Math.sin(i*PI/N),2.1)));
 for(const s of sites){
  const {edge,dir,z0,h0}=s,fromLocal=(p)=>[edge+dir*p[0],h0+p[1],z0+dir*p[2]];
  // Use same local canonical shape transformed 180 degrees at the opposite site.
  // Inward opening unchanged except tiny clearance expansion, facade stepped.
  const inner=opening.map(([z,y],i)=>[Math.min(frontDepth[i],6+16*Math.pow(Math.sin(i*PI/N),2.2)),y,z]);
  const rear=opening.map(([z,y],i)=>[-Math.max(56+7*Math.sin(i*1.6),56+7*Math.sin((N-i)*1.6)),y,z]);
  const exteriorLimit=Math.min(...sites.map(q=>Math.min(q.bounds[2][1],-q.bounds[2][0]))),heightLimit=Math.min(...sites.map(q=>q.bounds[1][1]));
  const outerFront=[],outerRidge=[],outerRear=[],strata=[];
  for(let i=0;i<=N;i++){
    const a=i*PI/N,h=Math.sin(a),c=Math.cos(a),[z,y]=opening[i];
    // Stone mass kept low and wide with asymmetrical cross-section, depth
    // staggered: no flat cantilever top. Outer coordinates always stay outside
    // the preserved YZ opening and within original per-site bounds.
    let rz=(82.5+5.4*hsh(i,3))*c;
    if(Math.abs(rz)<Math.abs(z)+8*Math.abs(c))rz=Math.sign(c)*(Math.abs(z)+8*Math.abs(c));
    rz=clamp(rz,-exteriorLimit+.08,exteriorLimit-.08);
    const top=Math.min(heightLimit-.16,Math.max(y+11*h,(92+4.2*hsh(i,5))*h));
    const P=[frontDepth[i],top,rz];
    // Uneven ridge along depth; exposed face is broken into angular layers
    // and broad rear mass follows existing shoulder rather than a rectangular slab.
    const R=[-22+6*(hsh(i,11)-.5),Math.min(heightLimit-.04,Math.max(y+13*h,(95.1+3.8*hsh(i,7))*h)),clamp(rz*(.99+.04*(hsh(i,9)-.5)),-exteriorLimit+.04,exteriorLimit-.04)];
    const A=[-56-5*hsh(i,13),Math.min(heightLimit-.2,Math.max(y+10*h,(90.5+5*hsh(i,15))*h)),clamp(rz*(.96+.05*hsh(i,17)),-exteriorLimit+.10,exteriorLimit-.10)];
    outerFront.push(P);outerRidge.push(R);outerRear.push(A);
    const t=.30+.23*hsh(i,19),M=mix(inner[i],P,t);
    const bump=(hsh(i,21)-.4)*4;
    M[0]=clamp(M[0]+bump,Math.min(inner[i][0],P[0])-2,frontDepth[i]);
    strata.push(M);
  }
  let triCount=0,localPositions=[],localNormals=[],localColors=[],localIndices=[];
  const color=(type,i,P,N,part)=>{
    const y=P[1],d=P[0],g=hsh(i,25),variation=(g-.5)*.085,l=(hsh(i,27)-.5)*.045,streak=Math.sin(y*.14+P[2]*.028+d*.09);
    let stone=[.51+variation,.485+variation,.405+variation*.82];
    if(type==='inner'){const f=clamp((d+65)/93,0,1);stone=[.19+.13*f,.225+.13*f,.235+.11*f];}
    else if(type==='cap'){let t=clamp((d+85)/35,0,1);stone=[.115+.075*t,.145+.075*t,.155+.075*t];}
    else if(type==='ridge'||type==='rear'){const moss=clamp((N[1]+.1)*.28+(.14+.19*g)+(y>72?.09:0),0,.52);stone=stone.map((v,k)=>v*(1-moss)+[.32,.415,.24][k]*moss);}
    else {const moss=(y<20?.24:0)+(type==='strata-outer'&&y>70?.12:0);stone=stone.map((v,k)=>v*(1-moss)+[.34,.42,.255][k]*moss);}
    const edge=(type==='strata-inner'?.92:type==='strata-outer'?1.045:1),grain=type==='cap'||type==='inner'?0:.018*streak+l;
    return stone.map(x=>clamp(x*edge+grain,.09,.64));
  };
  function tri(a,b,c,want,type,i,part){
    let pts=[a,b,c],nn=cross(sub(b,a),sub(c,a)),len=Math.hypot(...nn);if(len<1e-6)return false;
    if(dot(nn,want)<0){pts=[a,c,b];nn=nn.map(x=>-x)}const normal=nn.map(x=>x/len),start=localPositions.length/3;
    for(const P of pts){localPositions.push(...P);localNormals.push(...normal);localColors.push(...color(type,i,P,normal,part),1)}
    localIndices.push(start,start+1,start+2);triCount++;return true;
  }
  function quad(a,b,c,d,want,type,i){
    // Alternating diagonal creates non-uniform fractured faces; all adjoining
    // positions are shared by coordinate so no crack exposes the rear shoulder.
    if((i+type.length)%2)return tri(a,b,d,want,type,i,0)&&tri(b,c,d,want,type,i,1);
    return tri(a,b,c,want,type,i,0)&&tri(a,c,d,want,type,i,1);
  }
  for(let i=0;i<N;i++){
   const j=i+1,theta=(i+.5)*PI/N,radial=[0,Math.sin(theta),Math.cos(theta)],inside=radial.map(x=>-x);
   if(!quad(inner[i],strata[i],strata[j],inner[j],[1,0,0],'strata-inner',i)||
      !quad(strata[i],outerFront[i],outerFront[j],strata[j],[1,0,0],'strata-outer',i)||
      !quad(outerFront[i],outerRidge[i],outerRidge[j],outerFront[j],radial,'ridge',i)||
      !quad(outerRidge[i],outerRear[i],outerRear[j],outerRidge[j],radial,'rear',i)||
      !quad(outerRear[i],rear[i],rear[j],outerRear[j],[-1,0,0],'rear',i)||
      !quad(inner[i],inner[j],rear[j],rear[i],inside,'inner',i))return reject('degenerate stone facet');
  }
  // Recess fan is made from the actual new rear ring; no extended rectangle.
  // A centered deep bowl closes every ring edge (including floor).
  const center=[-85,26,0];
  for(let i=0;i<=N;i++)if(!tri(rear[i],rear[(i+1)%(N+1)],center,[1,0,0],'cap',i,0))return reject('degenerate cap');
  // Close each side foot below arch opening. All vertices at old foot datum.
  for(const i of [0,N]){const foot=[inner[i],strata[i],outerFront[i],outerRidge[i],outerRear[i],rear[i]];
   // Canonical i=0/N annulus at Y=0, triangulate using robust existing rings.
   // A collinear intermediate point can be omitted without changing contour.
   let ring=foot.filter((p,j)=>{const a=foot[(j+foot.length-1)%foot.length],b=foot[(j+1)%foot.length];return Math.hypot(...cross(sub(p,a),sub(b,p)))>1e-5});
   for(let j=1;j<ring.length-1;j++){if(Math.hypot(...cross(sub(ring[j],ring[0]),sub(ring[j+1],ring[0])))<1e-6)continue;if(!tri(ring[0],ring[j],ring[j+1],[0,-1,0],'rear',i+j,0))return reject('foot facet');}
  }
  // Hard world-envelope gate in each original source pose. No new playable
  // footprint along original portal front, no higher or wider mountain.
  const bounds=[0,1,2].map(k=>[Math.min(...localPositions.filter((_,i)=>i%3===k)),Math.max(...localPositions.filter((_,i)=>i%3===k))]);
  if(bounds.some((b,k)=>b[0]<s.bounds[k][0]-.001||b[1]>s.bounds[k][1]+.001)||triCount>SITE_TRIANGLES+56)return reject('source world or triangle budget');
  const start=out.positions.length/3;
  for(let i=0;i<localPositions.length;i+=3){out.positions.push(...fromLocal(localPositions.slice(i,i+3)));const n=localNormals.slice(i,i+3);out.normals.push(n[0]*dir,n[1],n[2]*dir);}
  out.colors.push(...localColors);out.indices.push(...localIndices.map(i=>start+i));
  localMeshes.push({positions:localPositions,normals:localNormals,colors:localColors,indices:localIndices});
  reports.push({edge,z0,h0,oldTriangles:SITE_TRIANGLES,newTriangles:triCount,oldBounds:s.bounds,newBounds:bounds,oldOpeningArea:area(s.oldArc),newOpeningArea:area(opening),openingContainsOriginal:true,frontCrownBefore:67,frontCrownAfter:Math.max(...frontDepth),frontRingEdges:12,recessAttachedEdges:13,capDepth:85,stoneLayers:3,rearPlaneRemoved:true,oldSitePosePreserved:true});
 }
 const mirrored=JSON.stringify(localMeshes[0])===JSON.stringify(localMeshes[1]);
 if(!mirrored)return reject('local mirrored mesh diverged');
 return {ok:true,...out,report:{oldTriangles:218,newTriangles:out.indices.length/3,newSceneObjects:0,newMaterials:0,newTextures:0,mirroredLocalGeometry:true,sites:reports}};
 }catch(e){return reject(String(e?.message??e))}
}
