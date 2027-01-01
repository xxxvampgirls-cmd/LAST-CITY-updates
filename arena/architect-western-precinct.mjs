// TURBO Western architectural precinct. One isolated static visual package.
// Reuses ART042 shrine and G/F/Strong models; no source layout, nav, collisions or material additions.
import {createShrinePrecinct as create042} from './architect-west-shrine.mjs';
import {planTerrainFoundation} from './architecture-terrain-placement.mjs';
import {foundationMaterialUV} from './architecture-foundation-material.mjs';
import {RUIN_REFERENCE,ruinReferencePlan} from './architecture-terrain-reference.mjs';
export const WEST_ARCHITECTURE={shrine:{x:1090,y:743},ruinWest:{x:1230,y:816},ruinEast:{x:RUIN_REFERENCE.x,y:RUIN_REFERENCE.y}};
const rect=(x,z,u,w)=>[[x,z],[u,z],[u,w],[x,w]],clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const match=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.001;
const cross=(a,b,c)=>{const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);return [u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]};
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const scaleOf=m=>[Math.hypot(m[0],m[2]),m[5],Math.hypot(m[8],m[10])];
const xz=(m,x,z)=>[m[0]*x+m[8]*z+m[12],m[2]*x+m[10]*z+m[14]];
function siteSampler(v,m){const sy=m[5];return (x,z)=>(v.land(...xz(m,x,z))-m[13])/sy}
function hash(i,seed){let h=Math.imul(i+11,374761393)^Math.imul(seed,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function builder(m,seed){
 const [sx,sy,sz]=scaleOf(m),p=[],n=[],c=[],u=[],ix=[],faces=[],vertices=new Map();
 function vertex(P,N,C,U){const key=[...P,...N,...C,...U].map(Math.fround).join('|');if(vertices.has(key))return vertices.get(key);const j=p.length/3;vertices.set(key,j);p.push(...P);n.push(...N);c.push(...C);u.push(...U);return j}
 function tri(P,N,C,U,tag){for(let i=0;i<3;i++)ix.push(vertex(P[i],N[i],C[i],U[i]));faces.push(tag)}
 function face(P,want,col,tag,kind='stone',period=18){let normal=cross(P[0],P[1],P[2]),l=Math.hypot(...normal);if(l<1e-9)return;const sign=dot(normal,want)<0?-1:1;normal=normal.map(q=>q*sign/l);const uv=foundationMaterialUV(P,normal,kind,{worldScaleX:sx,worldScaleY:sy,worldScaleZ:sz,seed:seed+faces.length*13,period});for(let i=1;i<P.length-1;i++){let order=[0,i,i+1],normal=cross(...order.map(j=>P[j])),length=Math.hypot(...normal);if(length<1e-9)continue;if(dot(normal,want)<0){normal=normal.map(q=>-q);order=[0,i+1,i]}tri(order.map(j=>P[j]),order.map(()=>normal.map(q=>q/length)),order.map(j=>{const q=typeof col==='function'?col(P[j],j):col;return [...q,1]}),order.map(j=>uv.slice(j*2,j*2+2)),tag)}}
 function copy(data,first=0,last=data.indices.length/3,recolor=null){for(let i=first;i<last;i++){const t=Array.from(data.indices.slice(i*3,i*3+3)),read=(k,count)=>t.map(j=>Array.from(data[k].slice(j*count,j*count+count))),P=read('positions',3),N=read('normals',3),C=read('colors',4),U=read('uvs',2);tri(P,N,recolor?C.map((q,j)=>recolor(q,U[j],P[j])):C,U,'source')}}
 function finish(){return {data:{positions:Float32Array.from(p),normals:Float32Array.from(n),colors:Float32Array.from(c),uvs:Float32Array.from(u),indices:Uint32Array.from(ix)},faces}}
 return {face,copy,finish,tri};
}
// Explicit semantic terrain witnesses, unlike global lowest-band contact audits.
function probeEdges(edges,land,m,step=3){const [sx,sy,sz]=scaleOf(m),groups={};for(const e of edges){const [a,b]=e.points,n=Math.max(1,Math.ceil(Math.hypot((a[0]-b[0])*sx,(a[2]-b[2])*sz)/step));let r=groups[e.kind]??={samples:0,maxGap:-Infinity,minGap:Infinity,witnesses:[]};for(let i=0;i<=n;i++){const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t,g=(y-land(x,z))*sy;r.samples++;r.maxGap=Math.max(r.maxGap,g);r.minGap=Math.min(r.minGap,g);const [worldX,worldZ]=xz(m,x,z);r.witnesses.push({role:e.kind,worldX,worldZ,x:worldX,z:worldZ,terrainY:m[13]+land(x,z)*sy,supportY:m[13]+y*sy,surfaceY:m[13]+y*sy,gap:g})}}return groups}
function witnessesOK(groups){return Object.values(groups).every(v=>v.samples>0&&Number.isFinite(v.maxGap)&&v.maxGap<=-.30)}
// Masonry: physically receding courses and horizontal exposed ledge. Every wall
// panel ends at an irregular segment; varied stone pigment/real world UV and moss
// are not a stretched uniform wall. Foundations remain inside explicit envelope.
export function buildWesternMasonry(v,m,{footprint,floorY,seed,topScale=.92,cap=true,period=27,maxExposed=18,braces=[]}){
 const [sx,sy,sz]=scaleOf(m),land=siteSampler(v,m),center=[footprint.reduce((s,p)=>s+p[0],0)/footprint.length,footprint.reduce((s,p)=>s+p[1],0)/footprint.length],ring=[];
 const dist=(a,b)=>Math.hypot((a[0]-b[0])*sx,(a[1]-b[1])*sz);
 for(let i=0;i<footprint.length;i++){const a=footprint[i],b=footprint[(i+1)%footprint.length],count=Math.max(1,Math.ceil(dist(a,b)/period));for(let j=0;j<count;j++){const t=j===0?0:(j+.15*(hash(i*19+j,seed)-.5))/count;ring.push(a.map((x,k)=>x+(b[k]-x)*t))}}
 const sc=(q,s)=>q.map((x,i)=>center[i]+(x-center[i])*s),foot=ring.map((q,i)=>sc(q,.965+.025*hash(i,seed))),midOut=ring.map((q,i)=>sc(q,.955+.022*hash(i+100,seed))),midIn=ring.map((q,i)=>sc(q,.875+.032*hash(i+200,seed))),top=ring.map((q,i)=>sc(q,topScale+.006*hash(i+300,seed)));
 // Upper ring can be a little broader than the recessed joint, giving an
 // authentic stone coping rather than a pyramidal skirt.
 const lower=foot.map(q=>Math.min(land(...q)-.72/sy,floorY-.15/sy)),correction=lower.map(()=>0);
 for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,n=Math.max(1,Math.ceil(dist(foot[i],foot[j])/3));for(let k=0;k<=n;k++){const t=k/n,p=foot[i].map((x,a)=>x+(foot[j][a]-x)*t),g=land(...p),y=lower[i]+(lower[j]-lower[i])*t,d=y-g+.72/sy;if(!Number.isFinite(g))return {ok:false,reason:'terrain'};correction[i]=Math.max(correction[i],d);correction[j]=Math.max(correction[j],d)}}
 for(let i=0;i<lower.length;i++)lower[i]-=correction[i];const maxHeight=Math.max(...lower.map(y=>(floorY-y)*sy));if(!Number.isFinite(maxHeight)||maxHeight>maxExposed+.72)return {ok:false,reason:'exposure '+maxHeight};
 const mid=lower.map((y,i)=>Math.min(floorY-.12/sy,y+(floorY-y)*(.44+.13*hash(i+400,seed)))),B=foot.map((p,i)=>[p[0],lower[i],p[1]]),O=midOut.map((p,i)=>[p[0],mid[i],p[1]]),I=midIn.map((p,i)=>[p[0],mid[i],p[1]]),T=top.map(p=>[p[0],floorY,p[1]]);
 const b=builder(m,seed),edges=[];
 for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,w=[(B[i][0]+B[j][0])/2-center[0],0,(B[i][2]+B[j][2])/2-center[1]],tone=.55+.10*hash(i+501,seed),warm=hash(i+701,seed),base=[tone*(.97+.07*warm),tone*(.94+.04*warm),tone*(.79+.06*warm)];
  const lowerColor=(p,j)=>{const f=j===0||j===1?.5+.3*hash(i*7+j,seed):0,moss=f*.34;return base.map((v,k)=>v*(1-moss)+[.28,.36,.17][k]*moss)};
  b.face([B[i],B[j],O[j],O[i]],w,lowerColor,'stone-lower','stone',16);
  b.face([O[i],O[j],I[j],I[i]],[0,1,0],base.map(v=>v*1.10),'stone-ledge','stone',16);
  b.face([I[i],I[j],T[j],T[i]],w,base.map(v=>v*.91),'stone-upper','stone',16);
  if(cap)b.face([[center[0],floorY,center[1]],T[i],T[j]],[0,1,0],[.57,.54,.47],'stone-coping');
  edges.push({kind:'masonry-bottom',points:[B[i],B[j]]});
 }
 // Existing approved G underfloor braces retain their function, but their
 // wood now matches the weathered shrine sill. Never add external pillars.
 for(const {a,b:z,width=.07} of braces){const d=z.map((v,i)=>v-a[i]),u=[-d[2],0,d[0]],ul=Math.hypot(...u);if(ul<1e-8)continue;for(let i=0;i<3;i++)u[i]*=width/ul;const k=cross([0,0,0],d,u),kl=Math.hypot(...k);for(let i=0;i<3;i++)k[i]*=width/kl;const sq=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>p.map((q,i)=>q+x*u[i]+z*k[i])),A=sq(a),Z=sq(z);for(let i=0;i<4;i++){const j=(i+1)%4;b.face([A[i],A[j],Z[j],Z[i]],A[i].map((x,k)=>(x+A[j][k])/2-a[k]),[.42,.28,.17],'sill-brace','wood')}b.face(A,d.map(x=>-x),[.39,.24,.15],'brace-end','wood');b.face(Z,d,[.39,.24,.15],'brace-end','wood')}
 const mesh=b.finish(),support=probeEdges(edges,land,m);if(!witnessesOK(support))return {ok:false,reason:'masonry contact'};
 return {ok:true,...mesh,report:{triangles:mesh.data.indices.length/3,rings:ring.length,maxHeight,localFoot:B,support,tiers:2,continuousLedges:ring.length,cap}};
}
function recolor(age){return (q,uv,p)=>{const [u,v]=uv,roof=u<.5&&v>.5,stone=u<.5&&v<=.5,gold=u>.98&&v<.02,plaster=u>.5&&v<.5&&!gold,wood=u>.5&&v>.5,red=wood&&q[0]>q[1]*1.35;
 const add=roof?[.06,.075,.08]:gold?[.07,.055,.035]:plaster?[.09,.075,.055]:wood?red?[.12,.055,.035]:[.09,.065,.04]:stone?[.055,.065,.035]:[.035,.035,.035];
 const t=(age?.72:1)*(.86+.14*Math.sin(p[0]*3.2+p[2]*4.6+p[1]*1.1)),damp=age&&p[1]<.5?.035*Math.max(0,Math.sin(p[0]*7+p[2]*5)):0;
 return [clamp(q[0]+add[0]*t-damp),clamp(q[1]+add[1]*t+damp*.3),clamp(q[2]+add[2]*t-damp),1]}}
function floorWitnesses(v,m,box,y){const [sx,sy,sz]=scaleOf(m),[x0,z0,x1,z1]=box,nx=Math.max(1,Math.ceil((x1-x0)*sx/4*Math.SQRT2)),nz=Math.max(1,Math.ceil((z1-z0)*sz/4*Math.SQRT2)),witnesses=[];let minClearance=Infinity;for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz,[worldX,worldZ]=xz(m,x,z),terrainY=v.land(worldX,worldZ),supportY=m[13]+y*sy,gap=supportY-terrainY;minClearance=Math.min(minClearance,gap);witnesses.push({role:'floor',worldX,worldZ,x:worldX,z:worldZ,terrainY,supportY,surfaceY:supportY,gap})}return {samples:witnesses.length,minClearance,witnesses}}
function sampleRect(land,x0,z0,x1,z1){let min=Infinity,max=-Infinity;for(let i=0;i<=8;i++)for(let j=0;j<=6;j++){const q=land(x0+(x1-x0)*i/8,z0+(z1-z0)*j/6);min=Math.min(min,q);max=Math.max(max,q)}return {min,max}}
function buildStoneSteps(v,m,steps,seed){const sy=m[5],land=siteSampler(v,m),b=builder(m,seed),edges=[],reports=[];for(let i=0;i<steps.length;i++){const {x0,x1,z0,z1,top}=steps[i],g=sampleRect(land,x0,z0,x1,z1);if(!Number.isFinite(g.min)||top<g.max+.1/sy)return {ok:false,reason:'step floor '+i};const y=g.min-.7/sy,cz=Math.min(.042,(z1-z0)*.20),by=Math.min(.045,(top-y)*.16),bottom=[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],t=[[x0,top,z0],[x1,top,z0],[x1,top,z1-cz],[x0,top,z1-cz]],front=[[x0,top-by,z1],[x1,top-by,z1]],color=.55+.07*hash(i,seed);
 b.face(t,[0,1,0],[color*1.08,color*1.03,color*.91],'tread','stone',15);
 b.face([t[3],t[2],front[1],front[0]],[0,1,1],[color*1.20,color*1.14,color*.99],'nosing','stone',15);
 b.face([bottom[3],bottom[2],front[1],front[0]],[0,0,1],[color*.83,color*.84,color*.72],'riser','stone',15);
 // Side cheeks taper into the surrounding terrain; no hidden back face.
 b.face([bottom[0],bottom[3],front[0],t[3],t[0]],[-1,0,0],[color*.92,color*.92,color*.80],'side','stone',15);
 b.face([bottom[1],t[1],t[2],front[1],bottom[2]],[1,0,0],[color*.92,color*.92,color*.80],'side','stone',15);
 for(let j=0;j<4;j++)edges.push({kind:'stair-bottom',points:[bottom[j],bottom[(j+1)%4]]});reports.push({...steps[i],minGround:g.min,maxGround:g.max,bottom:y});
 }const support=probeEdges(edges,land,m),out=b.finish();if(!witnessesOK(support))return {ok:false,reason:'stair support'};return {ok:true,...out,report:{steps:reports,support,triangles:out.data.indices.length/3}}}
function oldMatrix(v,a,info){const scale=Math.min(a.height/info.h,a.r*2.08/info.span),sx=(a.sx||scale)*(a.gardenNarrowX||1),sy=(a.sy||Math.min(a.height/info.h,scale*1.34))*(a.integratedHeightScale||1),sz=(a.sz||scale)*(a.gardenNarrowZ||1),co=Math.cos(a.angle),si=Math.sin(a.angle),cx=info.cx*sx,cz=info.cz*sz,ground=(a.base??v.land(a.x,a.y))-(a.gardenSink||0);return [sx*co,0,-sx*si,0,0,sy,0,0,sz*si,0,sz*co,0,a.x-cx*co-cz*si,ground-info.minY*sy-(a.base==null?.45:0),a.y+cx*si-cz*co,1]}
function result(out,m,report,budget,vertBudget=Infinity){const {data}=out,triangles=data.indices.length/3,vertices=data.positions.length/3;if(triangles>budget||vertices>vertBudget)return {ok:false,reason:'geometry budget '+triangles+'/'+vertices};if(data.uvs.some(x=>!Number.isFinite(x)||x<0||x>1)||data.normals.some(x=>!Number.isFinite(x)))return {ok:false,reason:'geometry invalid'};return {ok:true,data,matrix:m,report:{...report,triangles,vertices,visualOnly:true}}}
// Shrine preserves exact 042 fitted upper and torii shoes; replace stone
// apron with masonry terraces and carved stone nosings on existing 5 steps.
export function createWesternShrine(v,a,info,source=info.data){if(!match(a,WEST_ARCHITECTURE.shrine))return {ok:false,reason:'scope'};const prev=create042(v,a,info,source);if(!prev.ok)return prev;const m=prev.matrix,land=siteSampler(v,m),report=prev.report,foundation=buildWesternMasonry(v,m,{footprint:rect(-2.2,-1.95,2.2,1.95),floorY:.44,topScale:.91,seed:1090743,cap:true});if(!foundation.ok)return foundation;
 const steps=buildStoneSteps(v,m,report.stairs.map(s=>({x0:-s.w,x1:s.w,z0:s.z0,z1:s.z1,top:s.top})),1090744);if(!steps.ok)return steps;
 const b=builder(m,1090745),bodyEnd=report.retained,shoeStart=bodyEnd+report.foundation.triangles+report.faceCounts.stairs;b.copy(prev.data,0,bodyEnd,recolor(false));b.copy(foundation.data);b.copy(steps.data);b.copy(prev.data,shoeStart);
 // Shoe support witnesses use actual bottom-only source of shoe construction,
 // not intentional raised shoe tops which generic global low band misclassifies.
 const shoeEdges=[];for(const x of [-2.3,2.3]){const z=2.4,r=.19,y=sampleRect(land,x-r,z-r,x+r,z+r).min-.08,pts=rect(x-r,z-r,x+r,z+r).map(p=>[p[0],y,p[1]]);for(let i=0;i<4;i++)shoeEdges.push({kind:'torii-shoe-bottom',points:[pts[i],pts[(i+1)%4]]})}
 // Baseline shoe sample used denser-equivalent explicit rect; exact lower Y
 // from actual appended buffers (avoid falsely claiming a different support).
 const shoeVertices=[];for(let i=shoeStart*3;i<prev.data.indices.length;i++){const j=prev.data.indices[i]*3;shoeVertices.push(Array.from(prev.data.positions.slice(j,j+3)))}
 for(const e of shoeEdges){for(const p of e.points){const found=shoeVertices.filter(q=>Math.abs(q[0]-p[0])<1e-5&&Math.abs(q[2]-p[2])<1e-5);if(!found.length)return {ok:false,reason:'shoe signature'};p[1]=Math.min(...found.map(q=>q[1]))}}
 const shoeSupport=probeEdges(shoeEdges,land,m),floorSupport=floorWitnesses(v,m,[-1.9,-1.66,1.9,1.66],.44);if(floorSupport.minClearance<.349)return {ok:false,reason:'shrine floor support'};if(!witnessesOK(shoeSupport))return {ok:false,reason:'shoe support'};
 return result(b.finish(),m,{site:'west-shrine',baselineTriangles:report.triangles,retainedUpper:report.retained,originalMatrix:report.originalMatrix,datumDrop:report.datumDrop,floorClearance:report.minFloorClearance,floorSamples:report.floorSamples,floorSupport,foundation:foundation.report,stairs:steps.report,shoeSupport,entryTopY:report.entryTopY,entryTerrainY:report.entryTerrainY,threshold:report.threshold},6676,13673);
}
const braces=[{a:[.72,.17,.22],b:[1.32,.335,1.05],width:.075},{a:[.29,.17,.63],b:[.81,.335,1.26],width:.07}];
export function createWesternRuin(v,a,info,source){if(!source?.uvs||!(match(a,WEST_ARCHITECTURE.ruinEast)||match(a,WEST_ARCHITECTURE.ruinWest)))return {ok:false,reason:'scope/source'};
 const east=match(a,WEST_ARCHITECTURE.ruinEast),m0=oldMatrix(v,a,info),floor=east?.42:Math.max(...Array.from(source.indices.slice(0,36),j=>source.positions[j*3+1])),fp=east?RUIN_REFERENCE.footprint:rect(-2.225,-1.975,2.225,1.975),floorP=east?RUIN_REFERENCE.floor:rect(-1.59,-1.37,1.45,1.17),plan=east?ruinReferencePlan(v,a,info):planTerrainFoundation(v,{id:'west-ruin',kind:'ruin',matrix:m0,footprint:fp,floorFootprint:floorP,floorY:floor,bottomY:0},{maxDatumDrop:10,maxExposedSupport:18,floorClearance:.35});if(!['placement-candidate','support-plan-required','support-redesign'].includes(plan.status)||plan.minFloorClearance<.349)return {ok:false,reason:'ruin plan '+plan.status};
 const m=plan.matrix,land=siteSampler(v,m),foundation=buildWesternMasonry(v,m,{footprint:east?RUIN_REFERENCE.terrace:rect(-1.834,-1.729,1.669,1.38),floorY:east?.339:floor,topScale:east?.88:.91,cap:!east,seed:east?1322914:1230816,braces:east?braces:[],period:east?28:27});if(!foundation.ok)return foundation;
 const b=builder(m,east?1322915:1230817),count=source.indices.length/3,keep=[],omit=[];if(east){if(count!==1569)return {ok:false,reason:'F source signature'};for(let i=0;i<count;i++){const t=Array.from(source.indices.slice(i*3,i*3+3)),remove=t.every(j=>source.uvs[j*2]<.5&&source.uvs[j*2+1]<.5&&source.positions[j*3+1]<.421);(remove?omit:keep).push(i)}if(keep.length!==1489)return {ok:false,reason:'F foundation signature'}}
 else{if(count!==1310||floor<.245||floor>.251)return {ok:false,reason:'Strong source signature'};for(let i=48;i<count;i++)keep.push(i);for(let i=0;i<48;i++)omit.push(i)}
 // Copy contiguous runs to preserve all original upper triangle positions.
 let first=keep[0],last=first;for(const i of keep.slice(1)){if(i!==last+1){b.copy(source,first,last+1,recolor(true));first=i}last=i}b.copy(source,first,last+1,recolor(true));b.copy(foundation.data);
 let stepReport=null;if(!east){const sy=m[5],landing=sampleRect(land,-.752,1.67,.587,1.9355).max+.22/sy,steps=[];if(landing>floor-.06)return {ok:false,reason:'ruin landing'};for(let i=0;i<3;i++){const z0=1.195+(1.9355-1.195)*i/3,z1=1.195+(1.9355-1.195)*(i+1)/3,x0=-.752+.035*i,x1=.587-.035*i,top=floor+(landing-floor)*i/2;steps.push({x0,x1,z0,z1,top})}const res=buildStoneSteps(v,m,steps,1230818);if(!res.ok)return res;b.copy(res.data);stepReport=res.report}
 const floorSupport={samples:plan.floorSamples.length,minClearance:plan.minFloorClearance,witnesses:plan.floorSamples.map(q=>({role:'floor',worldX:q.worldX,worldZ:q.worldZ,x:q.worldX,z:q.worldZ,terrainY:q.terrainY,supportY:m[13]+floor*m[5],surfaceY:m[13]+floor*m[5],gap:m[13]+floor*m[5]-q.terrainY}))};
 return result(b.finish(),m,{site:east?'east-ruin':'west-ruin',retainedUpper:keep.length,removedFoundation:omit.length,baselineTriangles:east?1567:1310,originalMatrix:plan.originalMatrix,matrix:m,datumDrop:plan.datumDrop,floorClearance:plan.minFloorClearance,floorSamples:plan.floorSamples.length,floorSupport,foundation:foundation.report,stairs:stepReport},1572);
}
