// WORLD support contract for ART-ARCH-1811-222 modular adapter.
// Scope: three native 044 buildings, unchanged exact matrices, terrain,
// 83 already placed donor records, original paths, colliders and materials.
// This module never generates mesh, moves an item, or paints an overlay.
import {localToWorld,worldToLocal,pointInFootprint} from './architecture-terrain-placement.mjs';
const EPS=1e-7,D=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z),rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
export const ARCH_GROUND_SITES_044=Object.freeze({
 'static:shrine:1090:743':{key:'shrine',anchor:{x:1090,z:743},floor:rect(-1.90,-1.66,1.90,1.66),floorY:.44,full:rect(-2.2,-1.95,2.2,1.95),threshold:{x:1070.3106523738086,z:759.7336274721632},shoe:[rect(-2.49,2.21,-2.11,2.59),rect(2.11,2.21,2.49,2.59)]},
 'static:ruin:1230:816':{key:'ruin-smart',anchor:{x:1230,z:816},floor:rect(-1.59,-1.37,1.45,1.17),floorY:.24829092621803284,full:rect(-2.225,-1.975,2.225,1.975),threshold:{x:1223.3958944492217,z:840.928830265468}},
 'static:ruin:1322.2254839696195:914.641624241664':{key:'ruin-architect',anchor:{x:1322.2254839696195,z:914.641624241664},floor:rect(-1.57,-1.37,1.60,1.44),floorY:.42,full:rect(-2.225,-1.975,2.225,1.975),threshold:{x:1332.8,z:937.5},sillOnly:true},
});
const eq=(a,b)=>a?.length===16&&b?.length===16&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<=1e-5);
function inside(p,poly){return pointInFootprint(poly,p.x,p.z)}
function worldPoly(m,p){return p.map(([x,z])=>localToWorld(m,x,0,z))}
function worldInside(poly,x,z){return pointInFootprint(poly.map(q=>[q.x,q.z]),x,z)}
function bounds(p){return {minX:Math.min(...p.map(q=>q.x)),maxX:Math.max(...p.map(q=>q.x)),minZ:Math.min(...p.map(q=>q.z)),maxZ:Math.max(...p.map(q=>q.z))}}
function validPoly(p){return p?.length>=3&&p.every(q=>q?.length===2&&q.every(Number.isFinite))}
function sampleWorldPolygon(poly,height,{n=128,S=3000,step=3}={}){
 const b=bounds(poly),grid=S/n,samples=[],seen=new Set();let missing=0;
 function put(x,z,type){const k=x.toFixed(6)+','+z.toFixed(6);if(seen.has(k))return;seen.add(k);const y=height(x,z);if(!Number.isFinite(y)){missing++;return}samples.push({x,z,terrainY:y,type})}
 // Exact extrema for the rendered grid: all polygon vertices and crossings
 // with X/Z grid lines and x+z diagonal lines, plus internal grid vertices.
 // Dense supplementary lattice confirms support coverage between boundaries.
 for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],dx=c.x-a.x,dz=c.z-a.z,ts=[0],m=Math.max(1,Math.ceil(D(a,c)/step));for(let k=1;k<m;k++)ts.push(k/m);
  for(const [v,d] of [[a.x,dx],[a.z,dz],[a.x+a.z,dx+dz]])if(Math.abs(d)>EPS){const lo=Math.min(v,v+d),hi=Math.max(v,v+d);for(let k=Math.ceil(lo/grid);k<=Math.floor(hi/grid);k++){const t=(k*grid-v)/d;if(t>EPS&&t<1-EPS)ts.push(t)}}
  for(const t of ts)put(a.x+dx*t,a.z+dz*t,'edge');
 }
 for(let z=Math.ceil(b.minZ/grid)*grid;z<=b.maxZ+EPS;z+=grid)for(let x=Math.ceil(b.minX/grid)*grid;x<=b.maxX+EPS;x+=grid)if(worldInside(poly,x,z))put(x,z,'terrain-grid-vertex');
 for(let z=b.minZ;z<=b.maxZ+EPS;z+=step)for(let x=b.minX;x<=b.maxX+EPS;x+=step)if(worldInside(poly,x,z))put(x,z,'interior');
 const terrainMin=Math.min(...samples.map(a=>a.terrainY)),terrainMax=Math.max(...samples.map(a=>a.terrainY));return {worldPolygon:poly,samples,missing,terrainMin,terrainMax};
}
function compareWitnesses(height,list){const samples=list.map(a=>{const actual=height(a.x??a.worldX,a.z??a.worldZ),surface=a.surfaceY??a.supportY;return {...a,actualTerrainY:actual,gap:Number.isFinite(actual)?surface-actual:null,terrainDelta:Number.isFinite(actual)?actual-a.terrainY:null}});return {samples,missing:samples.filter(a=>!Number.isFinite(a.actualTerrainY)).length,maxGap:Math.max(...samples.filter(a=>Number.isFinite(a.gap)).map(a=>a.gap)),minGap:Math.min(...samples.filter(a=>Number.isFinite(a.gap)).map(a=>a.gap)),maxWitnessDelta:Math.max(0,...samples.filter(a=>Number.isFinite(a.terrainDelta)).map(a=>Math.abs(a.terrainDelta)))}}
function toeProfile(m,box,height,opts){const z=box.z1,x0=box.x0,x1=box.x1,y=box.top,a=localToWorld(m,x0,y,z),b=localToWorld(m,x1,y,z),n=Math.max(1,Math.ceil(D(a,b)/2)),samples=[],ts=Array.from({length:n+1},(_,i)=>i/n),grid=opts.S/opts.n,dir={x:m[8]/Math.hypot(m[8],m[10]),z:m[10]/Math.hypot(m[8],m[10])};
 for(const [u,d] of [[a.x,b.x-a.x],[a.z,b.z-a.z],[a.x+a.z,b.x+b.z-a.x-a.z]])if(Math.abs(d)>EPS){const lo=Math.min(u,u+d),hi=Math.max(u,u+d);for(let k=Math.ceil(lo/grid);k<=Math.floor(hi/grid);k++){const t=(k*grid-u)/d;if(t>EPS&&t<1-EPS)ts.push(t)}}
 for(const t of Array.from(new Set(ts)).sort((a,b)=>a-b)){const q={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},ground=height(q.x,q.z);samples.push({...q,t,terrainY:ground,topY:a.y,rise:Number.isFinite(ground)?a.y-ground:null});}
 const min=Math.min(...samples.filter(a=>Number.isFinite(a.rise)).map(a=>a.rise)),max=Math.max(...samples.filter(a=>Number.isFinite(a.rise)).map(a=>a.rise));
 const c=localToWorld(m,(x0+x1)*.5,y,z),approach=[];for(const dist of [0,1,2,4]){const x=c.x+dir.x*dist,z=c.z+dir.z*dist,terrainY=height(x,z);approach.push({x,z,terrainY,dist,rise:Number.isFinite(terrainY)?c.y-terrainY:null})}
 return {samples,approach,missing:samples.filter(a=>!Number.isFinite(a.terrainY)).length+approach.filter(a=>!Number.isFinite(a.terrainY)).length,minRise:min,maxRise:max,toeCentre:c,withinNaturalStep:max<=(opts.hero??48)*.13&&min>=-.4};
}
export function planArchitectureGroundSite044(placement,raw,support,height,{n=128,S=3000,step=3,hero=48}={}){
 const spec=ARCH_GROUND_SITES_044[placement?.id],matrix=Array.from(placement?.matrix||[]),out={version:'architecture-ground-composition-044-v1',id:placement?.id,matrix,ok:false,reasons:[],visualOnly:true,datumShift:0,extraDraws:0,extraTextures:0,extraDecor:0};
 if(!spec||!raw||!support||typeof height!=='function'||!eq(matrix,raw.actualMatrix)||Math.hypot(placement.x-spec.anchor.x,placement.z-spec.anchor.z)>1e-5){out.reasons.push('site/matrix identity mismatch');return out}
 const opts={n,S,step,hero},full=sampleWorldPolygon(worldPoly(matrix,spec.full),height,opts),floor=sampleWorldPolygon(worldPoly(matrix,spec.floor),height,opts),floorWorldY=matrix[13]+spec.floorY*matrix[5],f=raw.foundation;
 const fp=f.localFoot.map(a=>[a[0],a[2]]),foundation=sampleWorldPolygon(worldPoly(matrix,fp),height,opts),steps=(raw.stairs?.steps||[]).map((a,i)=>{const polygon=rect(a.x0,a.z0,a.x1,a.z1),coverage=sampleWorldPolygon(worldPoly(matrix,polygon),height,opts);return {...a,id:i,polygon,coverage,topWorldY:matrix[13]+a.top*matrix[5],minTreadClearance:matrix[13]+a.top*matrix[5]-coverage.terrainMax}});
 const shoes=(spec.shoe||[]).map(p=>sampleWorldPolygon(worldPoly(matrix,p),height,opts)),roles=(support.roles||[]).map(a=>({role:a.role,...compareWitnesses(height,a.samples)})),toe=steps.length?toeProfile(matrix,steps.at(-1),height,opts):null;
 const thresholdY=height(spec.threshold.x,spec.threshold.z),threshold={...spec.threshold,terrainY:thresholdY,floorWorldY,rise:Number.isFinite(thresholdY)?floorWorldY-thresholdY:null,decorativeSillOnly:Boolean(spec.sillOnly)};
 const missing=full.missing+floor.missing+foundation.missing+shoes.reduce((s,a)=>s+a.missing,0)+steps.reduce((s,a)=>s+a.coverage.missing,0)+roles.reduce((s,a)=>s+a.missing,0)+(toe?.missing||0)+Number(!Number.isFinite(thresholdY));
 const floorClearance=floorWorldY-floor.terrainMax,maxExposedSupport=(spec.sillOnly?matrix[13]+.339*matrix[5]:floorWorldY)-foundation.terrainMin;
 if(missing)out.reasons.push('missing exact terrain samples');
 if(floorClearance<-.001)out.reasons.push('floor penetrates actual native terrain');
 if(roles.some(a=>a.maxGap>.05||a.maxWitnessDelta>1e-4))out.reasons.push('existing contact witness mismatch');
 if(steps.some(a=>a.minTreadClearance<.08))out.reasons.push('tread terrain intrusion');
 if(maxExposedSupport>18.72)out.reasons.push('exposed support exceeds approved cap');
 // No new stair/landing: report raised east sill explicitly, not an invented
 // traversable route. Toe high/low is a visual review condition, not collision.
 const warnings=[];if(floorClearance>=-.001&&floorClearance<.35)warnings.push('existing floor positive clearance below .35 planned margin; do not lower datum or enlarge floor');if(toe&&!toe.withinNaturalStep)warnings.push('existing lowest tread uneven against full toe; review before changing geometry');if(spec.sillOnly&&threshold.rise>hero*.13)warnings.push('existing raised decorative ruin sill: not a walkable entrance, no new stairs or nav');
 const supportMissing=missing-full.missing,supportReady=supportMissing===0&&floorClearance>=-.001&&steps.every(a=>a.minTreadClearance>=.08)&&roles.every(a=>a.maxGap<=.05&&a.maxWitnessDelta<=1e-4)&&maxExposedSupport<=18.72;
 Object.assign(out,{ok:!out.reasons.length,supportReady,supportMissing,warnings,spec,full,floor,foundation,steps,shoes,roles,toe,threshold,missing,floorClearance,maxExposedSupport,protectedLocal:[spec.full,...steps.map(a=>a.polygon),...(spec.shoe||[])],sourceAnchor:{x:placement.x,z:placement.z},sourceRadius:placement.authoredRadius,sourceRenderRadius:placement.renderRadius,sourceRenderHeight:placement.renderHeight});
 return out;
}
// Rigid debris support: no new geometry or collision here. Architect passes
// proposed local footprint and semantic 'terrain' or existing 'floor'.
function nearestRoute(x,z,routes){let best=Infinity;for(const q of routes||[])for(let i=1;i<q.points.length;i++){const a=q.points[i-1],b=q.points[i],dx=b.x-a.x,dz=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.y)*dz)/(dx*dx+dz*dz||1))),w=(a.w||10)*(1-t)+(b.w||10)*t;best=Math.min(best,Math.hypot(x-a.x-dx*t,z-a.y-dz*t)-w)}return best}
export function settleArchitectureDebris044(plan,request,height,{garden,donors=[],n=128,S=3000}={}){
 const out={ok:false,id:request?.id,reason:null,datumDelta:0,visualOnly:true,extraDraws:0,extraTextures:0};
 if(!plan?.supportReady||plan.spec.key==='shrine'||!['terrain','floor'].includes(request?.support)||!['tile','timber','masonry'].includes(request?.kind)||!validPoly(request?.footprint)||!Number.isFinite(request?.bottomY)){out.reason='unsupported semantic debris request';return out}
 const p=request.footprint,world=worldPoly(plan.matrix,p);
 if(p.some(([x,z])=>!plan.protectedLocal.some(q=>pointInFootprint(q,x,z)))){out.reason='outside existing protected visual envelope';return out}
 const cov=sampleWorldPolygon(world,height,{n,S,step:1.5});if(cov.missing){out.reason='missing native support';return out}
 // Keep all visual approaches, stairs, and accepted 044 donors clear.
 if(cov.samples.some(q=>nearestRoute(q.x,q.z,garden?.routes)<2||donors.some(a=>Math.hypot(a.x-q.x,(a.y??a.z)-q.z)<(a.renderRadius??a.r??0)+.5))){out.reason='existing route or donor overlap';return out}
 let target,spread;
 if(request.support==='floor'){
  if(p.some(([x,z])=>!pointInFootprint(plan.spec.floor,x,z))){out.reason='floor support outside preserved floor';return out}
  target=plan.matrix[13]+plan.spec.floorY*plan.matrix[5]-.06;spread=0;
 }else{
  // For rigid rubble choose terrain high minus minimal embed. Reject steep
  // footprints rather than stretch an artificial pedestal or let pieces float.
  spread=cov.terrainMax-cov.terrainMin;const allowed={tile:.9,timber:1.3,masonry:2.2}[request.kind];if(spread>allowed){out.reason='rigid debris cannot follow slope';out.spread=spread;return out}target=cov.terrainMax-.12;
 }
 const originalBottom=plan.matrix[13]+request.bottomY*plan.matrix[5],delta=target-originalBottom;
 return {...out,ok:true,reason:null,support:request.support,coverage:cov,targetBottomWorldY:target,sourceBottomWorldY:originalBottom,datumDelta:delta/plan.matrix[5],spread,maxGap:request.support==='floor'?0:Math.max(0,target-cov.terrainMin),unchangedXZ:true,existingProtectedFootprint:true,requiresFullNativeAudit:!plan.ok};
}
