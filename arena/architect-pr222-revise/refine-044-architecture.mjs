// PR222 modular adaptation for existing 044 only. No full prototype substitution,
// terrain/datum/scale/texture change or collision/nav mutation.
import {foundationMaterialUV} from '../architecture-foundation-material.mjs';
import {ARCH_GROUND_SITES_044} from '../architecture-ground-composition-044.mjs';
const SITES={
 shrine:{id:'static:shrine:1090:743',x:1090,z:743,maxTriangles:6668,kind:'temple',aabb:[[1052.8086,21.7149,706.2060],[1126.6516,116.0563,780.6396]]},
 'ruin-smart':{id:'static:ruin:1230:816',x:1230,z:816,maxTriangles:1354,kind:'ruin',aabb:[[1200.2280,23.9974,785.0668],[1256.2435,79.6935,842.6421]],cap:[998,1078],rafters:[1078,1126],debris:[1126,1310],floor:.24829092621803284,side:1},
 'ruin-architect':{id:'static:ruin:1322.2254839696195:914.641624241664',x:1322.2254839696195,z:914.641624241664,maxTriangles:1567,kind:'ruin',aabb:[[1276.4046,19.7700,870.3318],[1368.9053,84.7983,947.6470]],cap:[881,955],rafters:[1379,1421],debris:[1449,1569],floor:.42,side:-1},
};
export const NATIVE_044_PR222_SITES=Object.freeze(SITES);
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,t)=>a.map(x=>x*t),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function world(m,p){const [x,y,z]=p;return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]}
function localAABB(d){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let j=0;j<d.positions.length;j++){const k=j%3;lo[k]=Math.min(lo[k],d.positions[j]);hi[k]=Math.max(hi[k],d.positions[j])}return [lo,hi]}
function worldAABB(d,m){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let j=0;j<d.positions.length;j+=3){const p=world(m,Array.from(d.positions.slice(j,j+3)));for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i])}}return [lo,hi]}
function tri(d,i){const ids=Array.from(d.indices.slice(i*3,i*3+3)),r=(k,n)=>ids.map(j=>Array.from(d[k].slice(j*n,j*n+n)));return {P:r('positions',3),N:r('normals',3),C:r('colors',4),U:r('uvs',2)}}
function makeBuilder(m,bounds){
 const pos=[],norm=[],colors=[],uvs=[],indices=[],lookup=new Map(),sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]),sy=m[5];
 const allowed=p=>{const q=world(m,p);return q.every((x,i)=>x>=bounds[0][i]-1e-5&&x<=bounds[1][i]+1e-5)};
 function vertex(p,n,c,u){const k=[...p,...n,...c,...u].map(Math.fround).join('|');if(lookup.has(k))return lookup.get(k);const j=pos.length/3;lookup.set(k,j);pos.push(...p);norm.push(...n);colors.push(...c);uvs.push(...u);return j}
 function emit(P,N,C,U){for(let i=0;i<3;i++)indices.push(vertex(P[i],N[i],C[i],U[i]))}
 function copy(d,i,recolor=null){const {P,N,C,U}=tri(d,i);emit(P,N,recolor?C.map((q,k)=>recolor(q,U[k],P[k])):C,U)}
 function face(points,want,color,kind='wood',seed=0){if(points.some(p=>!allowed(p)))return false;let n=cross(sub(points[1],points[0]),sub(points[2],points[0]));if(len(n)<1e-8)return false;n=unit(dot(n,want)<0?mul(n,-1):n);
  let tex;
  if(kind==='tile'){const local=points.map(p=>[p[0]*sx,p[2]*sz]),lo=[0,1].map(k=>Math.min(...local.map(q=>q[k]))),span=[0,1].map(k=>Math.max(...local.map(q=>q[k]))-lo[k]);tex=local.flatMap(q=>[.015+.46*(.22+.70*(q[0]-lo[0])/Math.max(9,span[0])),.515+.46*(.19+.72*(q[1]-lo[1])/Math.max(9,span[1]))])}
  else tex=foundationMaterialUV(points,n,kind,{worldScaleX:sx,worldScaleY:sy,worldScaleZ:sz,seed,period:11});
  for(let i=1;i<points.length-1;i++){let order=[0,i,i+1],q=cross(sub(points[i],points[0]),sub(points[i+1],points[0]));if(len(q)<1e-8)continue;if(dot(q,want)<0){order=[0,i+1,i];q=mul(q,-1)}const N=unit(q);emit(order.map(j=>points[j]),order.map(()=>N),order.map(()=>[...color,1]),order.map(j=>tex.slice(j*2,j*2+2)))}return true
 }
 return {copy,face,allowed,finish:()=>({positions:Float32Array.from(pos),normals:Float32Array.from(norm),colors:Float32Array.from(colors),uvs:Float32Array.from(uvs),indices:Uint32Array.from(indices)})}
}
function floorBounds(site){const p=ARCH_GROUND_SITES_044[site.id].floor;return [Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]}
const inFloor=(p,f,eps=.015)=>p[0]>=f[0]+eps&&p[0]<=f[2]-eps&&p[2]>=f[1]+eps&&p[2]<=f[3]-eps;
function sourceBounds(source,start,end){const P=[];for(let i=start;i<end;i++)P.push(...tri(source,i).P);return [0,1,2].map(k=>[Math.min(...P.map(p=>p[k])),Math.max(...P.map(p=>p[k]))])}
function capEdges(source,site){
 const edges=[];for(let i=site.cap[0];i<site.cap[1];i+=2){const a=tri(source,i),b=tri(source,i+1),p=[...a.P,...b.P],groups=new Map();
 for(const q of p){const k=[q[0],q[2]].map(x=>x.toFixed(5)).join(',');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(q)}
 if(groups.size!==2)return null;const end=[...groups.values()].map(a=>a.sort((a,b)=>b[1]-a[1])),l=end[0][0],r=end[1][0],lb=end[0].at(-1),rb=end[1].at(-1),depth=((l[1]-lb[1])+(r[1]-rb[1]))*.5;
 if(depth<.03||depth>.08)return null;const n=unit([a.N[0][0]+b.N[0][0],0,a.N[0][2]+b.N[0][2]]);edges.push({sourceIndex:i,l,r,lb,rb,depth,n,length:len(sub(l,r)),center:mul(add(l,r),.5)});
 }return edges
}
function addTongue(b,e,seed,report){const {l,r,n,center}=e,sl=.016+.006*(seed%3),p=add(add(l,mul(sub(r,l),.33+.17*(seed%3))),[n[0]*sl,-.011,n[2]*sl]),a=add(l,mul(sub(r,l),.11)),z=add(l,mul(sub(r,l),.89)),down=[0,-.012,0];
 if([a,z,p,add(a,down),add(z,down),add(p,down)].some(q=>!b.allowed(q)))return;
 b.face([a,p,z],[0,1,0],[.34,.41,.48],'tile',seed);b.face([add(a,down),add(z,down),add(p,down)],[0,-1,0],[.48,.33,.22],'tile',seed+1);
 report.push({sourceEdge:e.sourceIndex,root:[a,z],tip:p,thickness:.012});
}
function timber(b,A,B,w,d,seed,report,{floor=null,rootEdge=null}={}){
 let axis=unit(sub(B,A)),side=unit(cross(axis,Math.abs(axis[1])>.96?[0,0,1]:[0,1,0])),depth=unit(cross(axis,side)),offset=Math.abs(side[1])*w/2+Math.abs(depth[1])*d/2;
 if(floor!==null){B=B.slice();B[1]=floor+offset-.001;axis=unit(sub(B,A));side=unit(cross(axis,Math.abs(axis[1])>.96?[0,0,1]:[0,1,0]));depth=unit(cross(axis,side));offset=Math.abs(side[1])*w/2+Math.abs(depth[1])*d/2;B[1]=floor+offset-.001;}
 const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>add(p,add(mul(side,x*w/2),mul(depth,z*d/2)))),a=ring(A),z=ring(B),tips=z.map((p,i)=>{const v=add(p,mul(axis,[-.012,.018,-.006,.025][i]));if(floor!==null)v[1]=Math.max(floor-.001,v[1]);return v});
 if([...a,...tips].some(p=>!b.allowed(p)))return false;
 b.face(a,mul(axis,-1),[.39,.26,.15],'wood',seed);
 for(let i=0;i<4;i++){const j=(i+1)%4,n=sub(add(a[i],a[j]),mul(A,2));b.face([a[i],a[j],tips[j],tips[i]],n,[.48,.33,.21],'wood',seed+i+1)}
 const c=mul(tips.reduce(add,[0,0,0]),.25);for(let i=0;i<4;i++)b.face([tips[i],tips[(i+1)%4],c],axis,[.62,.44,.27],'wood',seed+i+20);
 report.push({kind:'timber',root:A,end:B,rootEdge,base:(rootEdge==='floor'?[...a,...tips]:tips).filter(p=>p[1]-floor<.006),floor,footprint:(rootEdge==='floor'?[...a,...tips]:tips).map(p=>[p[0],p[2]])});return true
}
function shard(b,bounds,floor,floorRect,kind,seed,report){const [x,y,z]=bounds,x0=Math.max(x[0],floorRect[0]+.025),x1=Math.min(x[1],floorRect[2]-.025),z0=Math.max(z[0],floorRect[1]+.025),z1=Math.min(z[1],floorRect[3]-.025);if(x1-x0<.045||z1-z0<.045)return;
 const P=[[x0,floor-.001,z0],[x1,floor-.001,z0+(z1-z0)*.22],[x0+(x1-x0)*.37,floor-.001,z1]],h=kind==='tile'?.021+.006*(seed%3):.06+.025*(seed%3),T=P.map((p,i)=>[p[0],p[1]+h*(.77+.1*i),p[2]]),color=kind==='tile'?[.33,.4,.46]:[.55,.51,.42];
 if([...P,...T].some(p=>!b.allowed(p)||!inFloor(p,floorRect,.01)))return;
 b.face(T,[0,1,0],color,kind,seed);b.face(P,[0,-1,0],color.map(x=>x*.7),kind,seed+1);const center=mul(P.reduce(add,[0,0,0]),1/3);for(let i=0;i<3;i++){const j=(i+1)%3,n=sub(mul(add(P[i],P[j]),.5),center);b.face([P[i],P[j],T[j],T[i]],n,kind==='tile'?[.48,.34,.24]:color.map(x=>x*.8),kind,seed+i+3)}
 report.push({kind,base:P,top:T,floor,source:'existing-debris-footprint'});
}
function flatTimberFromBounds(b,box,floor,f,seed,report){const [x,,z]=box,xc=clamp((x[0]+x[1])/2,f[0]+.09,f[2]-.09),zc=clamp((z[0]+z[1])/2,f[1]+.09,f[3]-.09),w=Math.min(.065,Math.max(.045,Math.min(x[1]-x[0],z[1]-z[0])*.5)),d=.047;let a=[clamp(x[0]+.03,f[0]+.08,f[2]-.08),floor+d/2-.001,clamp(z[0]+.03,f[1]+.08,f[3]-.08)],z1=[clamp(x[1]-.03,f[0]+.08,f[2]-.08),floor+d/2-.001,clamp(z[1]-.03,f[1]+.08,f[3]-.08)];if(len(sub(a,z1))<.11){a=[xc-.045,floor+d/2-.001,zc];z1=[xc+.045,floor+d/2-.001,zc]}if(!inFloor(a,f,.045)||!inFloor(z1,f,.045))return;
 // Horizontal loose beam: both endpoints occupy the same preserved floor plane.
 const axis=unit(sub(z1,a)),side=unit(cross(axis,[0,1,0])),depth=unit(cross(axis,side)),off=Math.abs(side[1])*w/2+Math.abs(depth[1])*d/2;a[1]=z1[1]=floor+off-.001;timber(b,a,z1,w,d,seed,report,{floor,rootEdge:'floor'});
}
const withinRange=(i,p)=>i>=p[0]&&i<p[1];
function sourceMap(source,key){if(key==='ruin-smart'){if(source.indices.length/3!==1310)return null;return Array.from({length:1262},(_,i)=>i+48)}
 if(source.indices.length/3!==1569)return null;return Array.from({length:1569},(_,i)=>i).filter(i=>!Array.from(source.indices.slice(i*3,i*3+3)).every(j=>source.uvs[j*2]<.5&&source.uvs[j*2+1]<.5&&source.positions[j*3+1]<.421))}
export function fitCompatibility(model,{renderRadius,renderHeight,hero=48}){const i=model.accepted[0],b=localAABB(model.mesh),h=b[1][1]-b[0][1],k=Math.min(renderRadius/i.radius,renderHeight/h),door=(i.doorHeight??52)*k;return {ok:i.radius<=renderRadius+1e-6&&h<=renderHeight+1e-6&&door>=hero,reason:'full prototype requires exact envelope and hero doorway; no automatic scale',prototypeRadius:i.radius,prototypeHeight:h,requiredScale:k,doorIfScaled:door,hero}}
export function refine044Architecture(candidate,source,{kind,site,terrain=null}={}){
 const key=kind==='temple'?'shrine':kind==='west-ruin'?'ruin-smart':kind==='east-ruin'?'ruin-architect':kind,target=SITES[key],fail=reason=>({ok:false,reason});
 if(!candidate?.ok||!target||Math.hypot((site?.x??NaN)-target.x,(site?.z??site?.y??NaN)-target.z)>.001||!source?.positions)return fail('scope/source');
 const data=candidate.data,m=candidate.matrix,baseCount=data.indices.length/3,baseBounds=worldAABB(data,m);if(baseCount>target.maxTriangles)return fail('044 source geometry budget');
 if(baseBounds.some((p,i)=>p.some((x,k)=>Math.abs(x-target.aabb[i][k])>.12)))return fail('044 source AABB drift '+JSON.stringify(baseBounds));
 const b=makeBuilder(m,baseBounds),roofBreaks=[],debris=[],rafters=[],retained=candidate.report.retainedUpper;
 if(key==='shrine'){
  // No new upper geometry; visually distinguish load-bearing structural lintel
  // and aged ceramic seams, preserve original golden finials/lantern and entry.
  const skip=[60,132,512,584,3174,3246,3626,3698],map=Array.from({length:6676-48},(_,i)=>i+48).filter(i=>!skip.some(j=>i>=j&&i<j+12));
  if(retained!==map.length||source.indices.length/3!==6676)return fail('shrine identity');
  const trimRoof=i=>i>=1442&&i<2978||i>=4556&&i<6092;
  const bracket=i=>i>=156&&i<204||i>=608&&i<656||i>=3270&&i<3318||i>=3722&&i<3770;
  for(let j=0;j<baseCount;j++){if(j>=retained){b.copy(data,j);continue}const i=map[j];b.copy(data,j,(c,u)=>trimRoof(i)&&u[0]>.98&&u[1]<.02?[c[0]*.78,c[1]*.81,c[2]*.87,1]:bracket(i)?[clamp(c[0]*1.08+.035),clamp(c[1]*1.04+.015),clamp(c[2]*1.02),1]:c)}
 }else{
  const map=sourceMap(source,key),f=floorBounds(target),edge=capEdges(source,target);if(!map||map.length!==retained||!edge)return fail('ruin source range drift');
  const selected=edge.slice().sort((a,b)=>b.length-a.length),chosen=[];for(const e of selected){if(chosen.every(q=>len(sub(q.center,e.center))>.12)){chosen.push(e);if(chosen.length===9)break}}
  for(let j=0;j<baseCount;j++){if(j>=retained){b.copy(data,j);continue}const i=map[j];if(withinRange(i,target.rafters)||withinRange(i,target.debris))continue;
    if(withinRange(i,target.cap))b.copy(data,j,(c,u,p)=>{const e=edge[Math.floor((i-target.cap[0])/2)],t=clamp((p[1]-Math.min(e.lb[1],e.rb[1]))/Math.max(.03,e.depth));return [.40+.12*t,.27+.085*t,.17+.06*t,1]});else b.copy(data,j);
  }
  chosen.forEach((e,i)=>addTongue(b,e,i+13,roofBreaks));
  // Roof-edge-attached, floor-supported structural members; no invented
  // suspended leaning timber. Keep limbs inside existing floor and AABB.
  const roots=chosen.filter(e=>e.center[1]>1.45).sort((a,b)=>b.center[1]-a.center[1]),used=[];
  for(const e of roots){if(used.length>=3)break;if(used.some(q=>len(sub(q.center,e.center))<.22))continue;const j=used.length,A=add(e.center,[0,-Math.min(.024,e.depth*.5),0]),B=[key==='ruin-smart'?.45+j*.24:-1.05+j*.3,target.floor+.04,key==='ruin-smart'?.53+j*.14:.55+j*.16];if(!inFloor(B,f,.09))continue;if(timber(b,A,B,.062,.055,700+j,rafters,{floor:target.floor,rootEdge:e.sourceIndex}))used.push(e)}
  if(key==='ruin-smart'){
    for(let j=0;j<10;j++){const box=sourceBounds(source,1126+j*12,1138+j*12);if([0,2,3,4,6,8].includes(j))flatTimberFromBounds(b,box,target.floor,f,100+j,debris);}
    for(let j=0;j<4;j++)shard(b,sourceBounds(source,1246+j*16,1262+j*16),target.floor,f,j===2?'masonry':'tile',300+j,debris);
  }else{
    for(let j=0;j<5;j++)shard(b,sourceBounds(source,1449+j*16,1465+j*16),target.floor,f,'tile',400+j,debris);
    // Old two loose timber footprints conflict with the accepted 044 path/donor guard; omit, never relocate into another route.
    shard(b,sourceBounds(source,1557,1563),target.floor,f,'masonry',601,debris);
  }
 }
 const out=b.finish(),count=out.indices.length/3,after=worldAABB(out,m);if(count>baseCount||out.positions.length/3>data.positions.length/3||after.some((p,i)=>p.some((x,k)=>i===0?x<baseBounds[0][k]-1e-4:x>baseBounds[1][k]+1e-4)))return fail('modular geometry budget/bounds '+count+'/'+out.positions.length/3);
 if(key!=='shrine'&&(!roofBreaks.length||!debris.length||!rafters.length))return fail('missing structural recipe'); 
 // All source 044 terrain/foundation roles remain untouched. Debris witnesses
 // semantic floor contact separate from terrain; actual runtime may additionally sample terrain.
 const floorSupport=[...debris,...rafters].flatMap((d,i)=>(d.base||[]).map(p=>{const q=world(m,p),floorY=m[13]+target.floor*m[5];return {role:'debris-floor',id:i,x:q[0],z:q[2],surfaceY:q[1],floorY,terrainY:terrain?terrain(q[0],q[2]):null,gap:q[1]-floorY}}));
 return {...candidate,data:out,matrix:m,report:{...candidate.report,architecture222:{site:key,sourceId:target.id,baseTriangles:baseCount,triangles:count,baseVertices:data.positions.length/3,vertices:out.positions.length/3,baseBounds,afterBounds:after,unchangedMatrix:true,unchangedFoundation:true,roofBreaks,rafters,debris,floorSupport,visualOnly:true}}}
}
