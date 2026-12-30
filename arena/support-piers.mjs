// RUIN CONTACT 046: existing old Temple1_Ruin plinth ONLY. Runtime uses actual
// rendered terrain ray-height plus original matrix, art 044 masonry helper.
// No new scenery instance / navigation / collision / strategic/XZ or datum change.
// Source remains intact on any mismatch; caller owns texture bind and one-site batching.
const PRIMARY=Object.freeze({
 id:'static:ruin:2421.272637012179:2252.8411716541873',
 mirrorId:'static:ruin:578.7273629878212:747.1588283458128',
 x:2421.272637012179,z:2252.8411716541873,
 matrix:[14.981583728625768,0,5.044307128226477,0,0,21.18272090792885,0,0,-5.044307128226477,0,14.981583728625768,0,2421.272637012179,33.56691021210628,2252.8411716541873,1],
 sourceVertices:4572,sourceTriangles:1572,halfX:2.225,halfZ:1.975,floor:.42,
 maxExposed:31,maxTriangleDelta:240,maxMatrixDelta:.003
});
export const RUIN_CONTACT_SITE=PRIMARY;
export const RUIN_CONTACT_SITES=Object.freeze([PRIMARY,Object.freeze({...PRIMARY,id:PRIMARY.mirrorId,mirrorId:PRIMARY.id,x:578.7273629878212,z:747.1588283458128,
 matrix:[-14.981583728625768,0,-5.0443071282264755,0,0,21.18272090792885,0,0,5.0443071282264755,0,-14.981583728625768,0,578.7273629878212,33.5669102121064,747.1588283458128,1]})]);
const finite=(x)=>Number.isFinite(x),near=(a,b,t=1e-5)=>Math.abs(a-b)<=t;
const world=(m,x,y,z)=>[m[0]*x+m[8]*z+m[12],m[5]*y+m[13],m[2]*x+m[10]*z+m[14]];
const rejected=(reason,data,matrix)=>({ok:false,reason,data,matrix});
export function ruinContactSite(a){return a&&(a.asset??a.kind??'ruin')==='ruin'?RUIN_CONTACT_SITES.find(S=>Math.hypot(a.x-S.x,(a.z??a.y)-S.z)<.001):null}
export const isRuinContactSite=a=>!!ruinContactSite(a);
export function ruinContactMatrix(v,a,info){
 if(!isRuinContactSite(a)||!v?.land||!info||!finite(info.h)||!finite(info.span)||info.h<=0||info.span<=0)return null;
 const scale=Math.min(a.height/info.h,a.r*2.08/info.span),sx=(a.sx||scale)*(a.gardenNarrowX||1),sy=(a.sy||Math.min(a.height/info.h,scale*1.34))*(a.integratedHeightScale||1),sz=(a.sz||scale)*(a.gardenNarrowZ||1);
 const co=Math.cos(a.angle),si=Math.sin(a.angle),cx=info.cx*sx,cz=info.cz*sz,ground=(a.base??v.land(a.x,a.y))-(a.gardenSink||0);
 return [sx*co,0,-sx*si,0,0,sy,0,0,sz*si,0,sz*co,0,a.x-cx*co-cz*si,ground-info.minY*sy-(a.base==null?.45:0),a.y+cx*si-cz*co,1];
}
function signature(data,S){
 if(!data||data.positions?.length!==S.sourceVertices*3||data.indices?.length!==S.sourceTriangles*3||data.normals?.length!==data.positions.length||data.colors?.length!==S.sourceVertices*4)return false;
 // Quantized source-position multiset guard, invariant to native loader
 // handedness/order but not another authored shape. Exact original GLB raw
 // SHA checked independently in fixture. X/Z sign ignored deliberately.
 let sum=0,squares=0;
 for(let i=0;i<data.positions.length;i+=3){let h=2166136261;for(let k=0;k<3;k++){const x=data.positions[i+k];if(!finite(x))return false;h=Math.imul(h^Math.round((k===1?x:Math.abs(x))*1e5),16777619);}sum=(sum+h)>>>0;squares=(squares+Math.imul(h,h))>>>0;}
 if(sum!==3378673721||squares!==1574164409)return false;
 // Actual original first 12 triangles are exactly the rectangular body: eight
 // coordinates and 6 planar faces, not roof/beam/collapse triangles. Fail on a
 // different source layout instead of selecting every low vertex globally.
 const corners=new Set(),planes=new Map();
 for(let i=0;i<12;i++){
   const ids=Array.from(data.indices.slice(i*3,i*3+3)),v=ids.map(k=>Array.from(data.positions.slice(k*3,k*3+3)));
   if(v.some(p=>!near(Math.abs(p[0]),S.halfX)||!near(Math.abs(p[2]),S.halfZ)||!(near(p[1],0)||near(p[1],S.floor))))return false;
   for(const p of v)corners.add([Math.sign(p[0]),near(p[1],0)?0:1,Math.sign(p[2])].join(','));
   const axis=[0,1,2].filter(k=>v.every(p=>near(p[k],v[0][k])));
   if(axis.length!==1)return false;const k=axis[0],key=k+':'+(k===1?Math.round(v[0][k]*100):Math.sign(v[0][k]));planes.set(key,(planes.get(key)||0)+1);
 }
 return corners.size===8&&planes.size===6&&[...planes.values()].every(n=>n===2);
}
export function createRuinContactR6(v,site,source,matrix,uvHelper){
 const S=ruinContactSite(site);
 if(!S||!v||typeof v.land!=='function'||typeof uvHelper!=='function')return rejected('scope/native sample/helper',source,matrix);
 if(!matrix||matrix.length!==16||matrix.some((x,i)=>!finite(x)||Math.abs(x-S.matrix[i])>S.maxMatrixDelta))return rejected('native matrix mismatch',source,matrix);
 if(!signature(source,S))return rejected('native source plinth signature mismatch',source,matrix);
 const m=Array.from(matrix),height=(x,z)=>{const [wx,,wz]=world(m,x,0,z),h=v.land(wx,wz);return finite(h)?h:NaN};
 // Full old footprint samples including floor and perimeter. Native terrain
 // must be valid throughout. No blind extrapolation from a centre ray.
 const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]),nx=Math.ceil(2*S.halfX*sx/2.5),nz=Math.ceil(2*S.halfZ*sz/2.5);
 let min=Infinity,max=-Infinity,samples=0,before=0;
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const x=-S.halfX+2*S.halfX*i/nx,z=-S.halfZ+2*S.halfZ*j/nz,h=height(x,z);if(!finite(h))return rejected('missing actual footprint terrain sample',source,matrix);
   min=Math.min(min,h);max=Math.max(max,h);before=Math.max(before,m[13]-h);samples++;
 }
 const floorWorld=m[13]+S.floor*m[5],clearance=floorWorld-max;
 if(clearance<.35||floorWorld-min>S.maxExposed)return rejected('floor or support height budget',source,matrix);
 const f=supportPiers(v,m,S,source,uvHelper);
 if(!f?.ok||!f.data||!f.report?.support?.['masonry-bottom'])return rejected('masonry helper rejected '+(f?.reason||''),source,matrix);
 if(!Number.isFinite(f.report.support['masonry-bottom'].maxGap)||f.report.support['masonry-bottom'].maxGap>-.30)return rejected('masonry actual support',source,matrix);
 // Keep 1560 original upper triangles and preserve their position, normals
 // and pigments. For bare source GLB, assign plain neutral shared trim UVs
 // deterministically, not another roof redesign. New masonry already uses
 // the stone quadrant in existing native fortress atlas.
 const p=[],n=[],c=[],u=[],indices=[],map=new Map(),a=source.positions;
 for(let i=36;i<source.indices.length;i++){
   const j=source.indices[i];if(!map.has(j)){
      map.set(j,p.length/3);
      const P=Array.from(a.slice(j*3,j*3+3)),N=Array.from(source.normals.slice(j*3,j*3+3)),C=Array.from(source.colors.slice(j*4,j*4+4));
      p.push(...P);n.push(...N);c.push(...C);
      if(source.uvs?.length===S.sourceVertices*2)u.push(...source.uvs.slice(j*2,j*2+2));
      else {const ax=N.map(Math.abs).indexOf(Math.max(...N.map(Math.abs))),U=ax===0?P[2]:P[0],V=ax===1?P[2]:P[1];const clamp=(q)=>Math.max(0,Math.min(1,q));u.push(.52+.46*clamp((U+2.225)/4.45),.02+.46*clamp(ax===1?(V+1.975)/3.95:V/2.4454));}
   }
   indices.push(map.get(j));
 }
 const base=p.length/3,upperCount=indices.length/3,fd=f.data;
 p.push(...fd.positions);n.push(...fd.normals);c.push(...fd.colors);u.push(...fd.uvs);for(const i of fd.indices)indices.push(base+i);
 const total=indices.length/3,delta=total-S.sourceTriangles;
 if(!finite(delta)||delta>S.maxTriangleDelta||[...p,...n,...c,...u].some(q=>!finite(q))||u.some(q=>q<0||q>1)||indices.some(q=>q<0||q>=p.length/3))return rejected('geometry/triangle budget',source,matrix);
 // Source upper XZ bounds retained; each replacement vertex must be inside
 // actual old plinth envelope, and may only extend down into sampled terrain.
 for(let i=base*3;i<p.length;i+=3){if(Math.abs(p[i])>S.halfX+1e-5||Math.abs(p[i+2])>S.halfZ+1e-5||p[i+1]>S.floor+1e-5)return rejected('retaining wall outside footprint',source,matrix);}
 // verify all actual lower edge samples including interpolation. Upper/top
 // remain at exact original floor datum; no alteration to hitbox.
 const out={positions:Float32Array.from(p),normals:Float32Array.from(n),colors:Float32Array.from(c),uvs:Float32Array.from(u),indices:Uint32Array.from(indices)};
 return {ok:true,data:out,matrix:m,report:{site:S.id,scope:'paired visual ruin stepped piers',retainedUpper:upperCount,removedPlinth:12,foundationTriangles:fd.indices.length/3,triangles:total,deltaTriangles:delta,footprintSamples:samples,terrainMin:min,terrainMax:max,floorWorld,clearanceBeforeAndAfter:clearance,maxOriginalGap:before,maxBottomGap:f.report.support['masonry-bottom'].maxGap,maxFoundationHeight:f.report.maxHeight,bottomEdgeSamples:f.report.support['masonry-bottom'].samples,datumShift:0,textureReuse:'existing fortress trim only',newTextureCount:0,newObjects:0,visualOnly:true,foundation:f.report}}
}
// R6 replaces the enclosing slab skirt with independent load-bearing stone
// footings and an irregular low coping. Native terrain is evaluated for each
// pier separately. No source upper triangle or authoritative matrix moves.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const hash=(i,k)=>{let x=Math.imul(i+19,374761393)^Math.imul(k+31,668265263);x=Math.imul(x^(x>>>13),1274126177);return ((x^(x>>>16))>>>0)/4294967295};
const cross=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);return [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]};
const cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const dot=(a,b)=>a.reduce((t,x,i)=>t+x*b[i],0);
function hull(q){
 const pts=[...new Map(q.map(p=>[p.map(x=>x.toFixed(7)).join(','),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(pts.length<3)return null;
 const half=pts=>{const h=[];for(const p of pts){while(h.length>=2&&cross2(h[h.length-2],h[h.length-1],p)<=1e-9)h.pop();h.push(p)}return h};
 return [...half(pts).slice(0,-1),...half([...pts].reverse()).slice(0,-1)];
}
function inside(poly,p,eps=1e-6){return poly.every((a,i)=>cross2(a,poly[(i+1)%poly.length],p)>=-eps)}
function area(poly){return Math.abs(poly.reduce((sum,p,i)=>{const q=poly[(i+1)%poly.length];return sum+p[0]*q[1]-p[1]*q[0]},0))*.5}
export function supportPiers(v,m,S,source,uvHelper,{fitDonor=false}={}){
 const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]),sy=m[5],floor=S.floor,bottomFloor=.245;
 const localLand=(x,z)=>{const [X,,Z]=world(m,x,0,z),h=v.land(X,Z);return finite(h)?(h-m[13])/sy:NaN};
 // Actual retained load/contact envelope. A ragged stone coping is the hull of
 // all original low material supports (including collapsed stone debris)
 // expanded only 0.06 local units. It no longer covers outer empty slab margin.
 const supports=[];
 for(let j=36;j<source.indices.length;j++){const i=source.indices[j]*3,p=source.positions;if(p[i+1]<=floor+1e-5)supports.push([p[i],p[i+2]])}
 let rim=hull(supports);
 if(!rim||rim.length<4||rim.length>20)return {ok:false,reason:'source support hull'};
 const ctr=rim.reduce((s,p)=>s.map((x,i)=>x+p[i]/rim.length),[0,0]);
 rim=rim.map(p=>{const a=p.map((x,i)=>x-ctr[i]),l=Math.hypot(...a);return [clamp(p[0]+a[0]*.065/l,-S.halfX,S.halfX),clamp(p[1]+a[1]*.065/l,-S.halfZ,S.halfZ)]});
 if(!supports.every(p=>inside(rim,p)))return {ok:false,reason:'coping misses authored supports'};
 const underside=rim.map(p=>p.map((x,i)=>ctr[i]+(x-ctr[i])*.94));
 const copingArea=area(rim),originalArea=4*S.halfX*S.halfZ;
 if(copingArea/originalArea>.91)return {ok:false,reason:'old rectangular coping'};
 const positions=[],normals=[],colors=[],uvs=[],indices=[],roles=[],edgeWitness=[],piers=[];
 function face(P,want,palette,role,seed){
  const normal=cross(P[0],P[1],P[2]);if(Math.hypot(...normal)<1e-8)return false;
  const tex=uvHelper(P,normal,'stone',{worldScaleX:sx,worldScaleY:sy,worldScaleZ:sz,seed,period:14,pad:.015});
  if(tex.length!==2*P.length||tex.some(x=>!finite(x)||x<=0||x>=.5))return false;
  for(let j=1;j<P.length-1;j++){
   let order=[0,j,j+1],N=cross(...order.map(k=>P[k])),len=Math.hypot(...N);if(len<1e-8)return false;
   if(dot(N,want)<0){order=[0,j+1,j];N=N.map(x=>-x)}
   // Nonplanar quad triangulated with each normal recomputed, no flipped facet.
   const start=positions.length/3;
   for(const k of order){positions.push(...P[k]);normals.push(...N.map(x=>x/len));colors.push(...(typeof palette==='function'?palette(P[k],k):palette),1);uvs.push(...tex.slice(2*k,2*k+2))}
   indices.push(start,start+1,start+2);roles.push(role);
  }return true;
 }
 // Low chipped stone floor coping: exact top Y .42, narrower underside. Top
 // facets vary in color, edges run with actual asymmetrical source hull.
 const R=rim.map(p=>[p[0],floor,p[1]]),U=underside.map(p=>[p[0],bottomFloor,p[1]]);
 for(let i=0;i<R.length;i++){
  const j=(i+1)%R.length,w=[(R[i][0]+R[j][0])*.5-ctr[0],0,(R[i][2]+R[j][2])*.5-ctr[1]],r=.68+.10*hash(i,9);
  if(!face([[ctr[0],floor,ctr[1]],R[i],R[j]],[0,1,0],[r*1.035,r*.97,r*.84],'coping-top',i))return {ok:false,reason:'coping face'};
  if(!face([U[i],U[j],R[j],R[i]],w,[r*.92,r*.85,r*.72],'coping-bevel',i+71))return {ok:false,reason:'coping edge'};
  if(!face([[ctr[0],bottomFloor,ctr[1]],U[j],U[i]],[0,-1,0],[.50,.46,.38],'coping-underside',i+111))return {ok:false,reason:'coping underside'};
 }
 // Four separate load-bearing footings correspond to original authored posts.
 // A central rough footing supports the remaining floor on the actual terrain
 // crest. Each has a broader, irregular six-sided foot and a smaller top,
 // with a visible physical ledge between two masonry courses. Gaps remain
 // between footings (no continuous rectangle, skirt or dark straight curtain).
 const definitions=[[-1.40,-1.10,.62,.56],[-1.40,1.10,.63,.58],[1.40,1.10,.62,.57],[1.40,-1.10,.65,.55],[0,0,.70,.67]];
 let maxGap=-Infinity,maxHeight=0;
 for(const [i,def] of definitions.entries()){
  let [cx,cz,rx,rz]=def;
  // Donor-specific support fit: move each column only toward the existing
  // coping centroid until its full authored top ring is supported. Preserve
  // original bolt-like pier section and 5 separate footings; never enlarge footprint.
  if(fitDonor){rx*=i===4?.65:.8;rz*=i===4?.65:.8;const fit=(x,z)=>Array.from({length:6},(_,j)=>{const a=(Math.PI*2*j/6)+.13+.17*hash(i,j),s=.89+.10*hash(i+12,j);return [x+.69*rx*Math.cos(a)*s,z+.69*rz*Math.sin(a)*s]}).every(p=>inside(underside,p));let k=0;while(!fit(cx,cz)&&k++<10){cx=ctr[0]+(cx-ctr[0])*.94;cz=ctr[1]+(cz-ctr[1])*.94}if(!fit(cx,cz))return {ok:false,reason:'donor coping fit'};}
  const six=Array.from({length:6},(_,j)=>{const a=(Math.PI*2*j/6)+.13+.17*hash(i,j),s=.89+.10*hash(i+12,j);return [cx+rx*Math.cos(a)*s,cz+rz*Math.sin(a)*s]});
  if(six.some(p=>Math.abs(p[0])>S.halfX||Math.abs(p[1])>S.halfZ))return {ok:false,reason:'foot outside old envelope'};
  const midOut=six.map(p=>[cx+(p[0]-cx)*.94,cz+(p[1]-cz)*.94]),
   midIn=six.map(p=>[cx+(p[0]-cx)*.72,cz+(p[1]-cz)*.72]),
   top=six.map(p=>[cx+(p[0]-cx)*.69,cz+(p[1]-cz)*.69]);
  if(top.some(p=>!inside(underside,p)))return {ok:false,reason:'pier misses coping underside'};
  const bottom=six.map(p=>{const x=localLand(...p);return finite(x)?Math.min(x-.72/sy,bottomFloor-.06):NaN});
  if(bottom.some(x=>!finite(x)))return {ok:false,reason:'pier terrain unavailable'};
  // Correct edge/terrain deviations as in ART044, but independently per pier.
  const edgeSeg=(a,b)=>Math.max(1,Math.ceil(Math.hypot((a[0]-b[0])*sx,(a[1]-b[1])*sz)/2.5));
  let adjust=bottom.map(()=>0);
  for(let j=0;j<six.length;j++){
   const k=(j+1)%six.length,count=edgeSeg(six[j],six[k]);
   for(let a=0;a<=count;a++){const t=a/count,P=six[j].map((x,n)=>x+(six[k][n]-x)*t),land=localLand(...P);if(!finite(land))return {ok:false,reason:'pier edge unavailable'};
    const d=bottom[j]*(1-t)+bottom[k]*t-land+.72/sy;adjust[j]=Math.max(adjust[j],d);adjust[k]=Math.max(adjust[k],d)}
  }
  for(let j=0;j<six.length;j++)bottom[j]-=adjust[j];
  // One common course datum per pier: visually stacked level stones, not
  // polygon stretched to follow grass and not a giant outer retaining wall.
  const low=Math.min(...bottom),high=Math.max(...bottom),mid=Math.min(bottomFloor-.05,high+(bottomFloor-high)*.58);
  if(mid<=high||bottomFloor-mid<.04)return {ok:false,reason:'pier course clearance'};
  const B=six.map((p,j)=>[p[0],bottom[j],p[1]]),O=midOut.map(p=>[p[0],mid,p[1]]),I=midIn.map(p=>[p[0],mid,p[1]]),T=top.map(p=>[p[0],bottomFloor,p[1]]);
  const height=(bottomFloor-low)*sy;if(height>S.maxExposed+.72)return {ok:false,reason:'pier too tall'};
  maxHeight=Math.max(maxHeight,height);
  const samples=[];let thisGap=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let j=0;j<six.length;j++){
   const k=(j+1)%six.length,w=[(B[j][0]+B[k][0])*.5-cx,0,(B[j][2]+B[k][2])*.5-cz];
   const r=.66+.13*hash(i*8+j,35),warm=.86+.09*hash(i,j+30),shade=[r,r*warm,r*.78];
   const moss=(P,k)=>{const ground=k<2?.18+.18*hash(i*10+j,k):0;return shade.map((x,k)=>x*(1-ground)+[.34,.43,.23][k]*ground)};
   if(!face([B[j],B[k],O[k],O[j]],w,moss,'pier-'+i+'-lower',i*30+j)||!face([O[j],O[k],I[k],I[j]],[0,1,0],shade.map(x=>Math.min(1,x*1.08)),'pier-'+i+'-ledge',i*30+j+100)||!face([I[j],I[k],T[k],T[j]],w,shade.map(x=>x*.93),'pier-'+i+'-upper',i*30+j+200))return {ok:false,reason:'pier face'};
   const count=edgeSeg(six[j],six[k]);for(let a=0;a<=count;a++){const t=a/count,P=B[j].map((x,n)=>x+(B[k][n]-x)*t),[wx,wy,wz]=world(m,...P),terrainY=v.land(wx,wz),gap=wy-terrainY;
    if(!finite(gap))return {ok:false,reason:'pier witness unavailable'};
    thisGap=Math.max(thisGap,gap);minY=Math.min(minY,terrainY);maxY=Math.max(maxY,terrainY);samples.push({role:'masonry-bottom',pier:i,x:wx,z:wz,terrainY,surfaceY:wy,gap})}
  }
  if(thisGap>-.30)return {ok:false,reason:'pier ground contact'};
  maxGap=Math.max(maxGap,thisGap);edgeWitness.push(...samples);
  piers.push({id:i,center:[cx,cz],bottom:B,top:T,midY:mid,terrainMin:minY,terrainMax:maxY,maxGap:thisGap,edgeSamples:samples.length,maxHeight:height,footArea:area(six),topArea:area(top),tiers:2});
 }
 const footArea=piers.reduce((s,p)=>s+p.footArea,0);
 if(footArea/originalArea>.48)return {ok:false,reason:'continuous perimeter skirt'};
 const data={positions:Float32Array.from(positions),normals:Float32Array.from(normals),colors:Float32Array.from(colors),uvs:Float32Array.from(uvs),indices:Uint32Array.from(indices)};
 return {ok:true,data,report:{support:{'masonry-bottom':{maxGap,samples:edgeWitness.length,witnesses:edgeWitness}},rings:rim.length,maxHeight,piers,footArea,originalArea,copingArea,copingRatio:copingArea/originalArea,footAreaRatio:footArea/originalArea,retainedContactPoints:supports.length,allSupported:true,continuousSkirt:false,copingFloor:floor,copingBottom:bottomFloor,localFoot:piers.flatMap(q=>q.bottom),roles,tiers:2,cap:true}};
}
