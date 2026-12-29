// TERRAIN INTEGRATION SYSTEM: static visual planning only; caller is responsible
// for approved one-location integration. Never changes terrain, navigation,
// collision, world arrays, strategic positions or model vertex data.
const EPS=1e-8,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function localToWorld(m,x,y,z){return {x:m[0]*x+m[4]*y+m[8]*z+m[12],y:m[1]*x+m[5]*y+m[9]*z+m[13],z:m[2]*x+m[6]*y+m[10]*z+m[14]}}
export function worldToLocal(m,x,y,z){const dx=x-m[12],dz=z-m[14],det=m[0]*m[10]-m[2]*m[8];return {x:(dx*m[10]-dz*m[8])/det,y:(y-m[13])/m[5],z:(dz*m[0]-dx*m[2])/det}}
const validMatrix=m=>m?.length===16&&Array.from(m).every(Number.isFinite)&&m[5]>0&&Math.abs(m[0]*m[10]-m[2]*m[8])>EPS&&Math.abs(m[1])+Math.abs(m[4])+Math.abs(m[6])+Math.abs(m[9])<EPS;
function polygon(input){
 if(Array.isArray(input))return input;
 if(Array.isArray(input?.points))return input.points;
 if(input?.kind==='circle'&&Number.isFinite(input.r)&&input.r>0){const x=input.x||0,z=input.z||0,n=Math.max(16,Math.ceil(input.segments||32));return Array.from({length:n},(_,i)=>[x+input.r*Math.cos(i*2*Math.PI/n),z+input.r*Math.sin(i*2*Math.PI/n)])}
 if(input?.kind==='rect'&&input.halfX>0&&input.halfZ>0){const x=input.x||0,z=input.z||0,a=input.halfX,b=input.halfZ;return [[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]]}
 return null
}
const validPolygon=p=>p?.length>=3&&p.every(q=>q?.length===2&&q.every(Number.isFinite));
function segDistance(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)}
export function pointInFootprint(p,x,z){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(segDistance([x,z],a,b)<EPS)return true;if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside}return inside}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function samplePolygon(v,m,p,step,worldSize,maxSamples=25000){
 const result=[],seen=new Set(),worldPolygon=p.map(([x,z])=>localToWorld(m,x,0,z)),xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 if(worldPolygon.some(q=>q.x<0||q.z<0||q.x>worldSize||q.z>worldSize))return {samples:[],worldPolygon,exterior:true};
 function add(x,z,type){const key=x.toFixed(6)+','+z.toFixed(6);if(seen.has(key))return;seen.add(key);const q=localToWorld(m,x,0,z),terrainY=v.land(q.x,q.z);result.push({localX:x,localZ:z,worldX:q.x,worldZ:q.z,terrainY,type})}
 // exact transformed boundary including every vertex; interior lattice dense
 // enough that the farthest unsampled point in a grid cell is <= step/2.
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],n=Math.max(1,Math.ceil(distance(worldPolygon[i],worldPolygon[(i+1)%p.length])/step));for(let j=0;j<n;j++){const t=j/n;add(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,'edge')}}
 const sx=Math.hypot(m[0],m[2]),sz=Math.hypot(m[8],m[10]),nx=Math.max(1,Math.ceil((maxX-minX)*sx/step*Math.SQRT2)),nz=Math.max(1,Math.ceil((maxZ-minZ)*sz/step*Math.SQRT2));
 if((nx+1)*(nz+1)+result.length>maxSamples)return {samples:[],worldPolygon,budgetExceeded:true};
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=minX+(maxX-minX)*i/nx,z=minZ+(maxZ-minZ)*j/nz;if(pointInFootprint(p,x,z))add(x,z,'interior')}
 const mx=(minX+maxX)/2,mz=(minZ+maxZ)/2;if(pointInFootprint(p,mx,mz))add(mx,mz,'center');
 return {samples:result,worldPolygon,exterior:false,invalid:result.some(a=>!Number.isFinite(a.terrainY))}
}
const extents=a=>({terrainMin:Math.min(...a.map(q=>q.terrainY)),terrainMax:Math.max(...a.map(q=>q.terrainY))});
const decorate=(samples,base,adjusted,sy,bottom=0)=>samples.map(q=>({...q,localGroundY:(q.terrainY-adjusted)/sy,gapBefore:base+bottom*sy-q.terrainY,gap:adjusted+bottom*sy-q.terrainY}));
const maxPositive=(a,key)=>Math.max(0,...a.map(q=>q[key]));
const criticalKinds=new Set(['tower','citadel','base','turret','boss','strategic']);
export function planTerrainFoundation(v,site,opts={}){
 const source=site?.matrix,originalMatrix=source?Array.from(source):[],matrix=originalMatrix.slice(),id=site?.id??null,kind=site?.kind??'unknown',critical=site?.critical===true||criticalKinds.has(kind),worldSize=opts.worldSize??3000;
 const out={id,kind,critical,originalMatrix,matrix,datumDrop:0,datumShift:0,samples:[],floorSamples:[],supports:[],stairs:[],worldPolygon:[],status:'invalid',reason:null,visualOnly:true};
 if(!v||typeof v.land!=='function'||!validMatrix(source)){out.reason='unsupported matrix or land sampler';return out}
 const p=polygon(site.footprint);if(!validPolygon(p)){out.reason='missing authored footprint';return out}
 const step=clamp(opts.step??4,1,4),budget=opts.maxSamples??25000;
 const full=samplePolygon(v,matrix,p,step,worldSize,budget);out.worldPolygon=full.worldPolygon;
 if(full.exterior||site.exterior){out.status='exterior';out.reason='outside playable map: retain as authored';return out}
 if(full.invalid||full.budgetExceeded||!full.samples.length){out.reason='terrain samples invalid or exceed bounded budget';return out}
 const floorP=polygon(site.floorFootprint)||p;if(!validPolygon(floorP)||floorP.some(q=>!pointInFootprint(p,...q))){out.reason='floor footprint outside authored full footprint';return out}
 const floor=samplePolygon(v,matrix,floorP,step,worldSize,budget);if(floor.invalid||floor.exterior||floor.budgetExceeded||!floor.samples.length){out.reason='floor terrain samples invalid';return out}
 const baseY=matrix[13],sy=matrix[5],bottomY=Number.isFinite(site.bottomY)?site.bottomY:0,hasFloor=Number.isFinite(site.floorY),clearance=opts.floorClearance??.35,maxDrop=clamp(opts.maxDatumDrop??10,0,18),maxExposed=opts.maxExposedSupport??16;
 const {terrainMin,terrainMax}=extents(full.samples),floorMax=extents(floor.samples).terrainMax;
 const floorClearanceBefore=hasFloor?baseY+site.floorY*sy-floorMax:null;
 // Do not lower weapon/strategic roots. Only a decorative building with a known
 // floor/sill plane can lower, and never below whole floor clearance.
 const locked=critical&&opts.allowCriticalDatumShift!==true||site.lockDatum===true||opts.allowDatumShift===false;
 const acceptable=hasFloor?Math.max(0,floorClearanceBefore-clearance):0;
 let drop=locked?0:Math.min(maxDrop,acceptable);
 // No pointless sinking if existing bottom is already at/below most ground.
 drop=Math.min(drop,Math.max(0,baseY+bottomY*sy-terrainMin));
 if(drop<(opts.minimumUsefulDrop??.75))drop=0;
 matrix[13]=baseY-drop;
 const samples=decorate(full.samples,baseY,matrix[13],sy,bottomY),floorSamples=decorate(floor.samples,baseY,matrix[13],sy,bottomY),minFloorClearance=hasFloor?matrix[13]+site.floorY*sy-floorMax:null;
 Object.assign(out,{step,terrainMin,terrainMax,floorTerrainMax:floorMax,datumDrop:drop,datumShift:-drop,baseY,adjustedBaseY:matrix[13],floorY:hasFloor?site.floorY:null,minFloorClearance,initialFloorClearance:floorClearanceBefore,maxGapBefore:maxPositive(samples,'gapBefore'),maxGapAfter:maxPositive(samples,'gap'),samples,floorSamples});
 let supportsInvalid=false;
 for(const a of site.supports||[]){
  const q=polygon(a.footprint||a.points);if(!validPolygon(q)||q.some(b=>!pointInFootprint(p,...b))||!Number.isFinite(a.topY)){supportsInvalid=true;out.supports.push({id:a.id,status:'invalid-support-footprint',requiresRedesign:true,samples:[]});continue}
  const support=samplePolygon(v,matrix,q,step,worldSize,budget);if(support.exterior||support.invalid||support.budgetExceeded||!support.samples.length){supportsInvalid=true;out.supports.push({id:a.id,status:'invalid-support-samples',requiresRedesign:true,samples:[]});continue}
  const {terrainMin,terrainMax}=extents(support.samples),topWorldY=matrix[13]+a.topY*sy,maxExposed=Math.max(0,topWorldY-terrainMin),minExposed=Math.max(0,topWorldY-terrainMax),bottom=Number.isFinite(a.bottomY)?a.bottomY:bottomY,s=decorate(support.samples,baseY,matrix[13],sy,bottom),topBuried=terrainMax>topWorldY+.35;
  out.supports.push({id:a.id,points:q.map(t=>t.slice()),worldPolygon:support.worldPolygon,topY:a.topY,topWorldY,terrainMin,terrainMax,maxExposed,minExposed,topBuried,maxBottomGap:maxPositive(s,'gap'),maxRequiredExtension:maxPositive(s,'gap'),samples:s,requiresRedesign:maxExposed>maxExposedThreshold()||topBuried,status:maxExposed>maxExposedThreshold()||topBuried?'support-redesign':'support-ok'})
 }
 function maxExposedThreshold(){return maxExposed}
 // Stairs only where architect supplies an explicit already-blocked/protected
 // polygon; no new walkable routes, geometry or pathing is authored here.
 const protectedP=polygon(site.protectedFootprint);
 for(const a of site.stairs||[]){const q=polygon(a.points);if(!validPolygon(q)||!validPolygon(protectedP)||q.some(t=>!pointInFootprint(protectedP,...t))||q.some(t=>!pointInFootprint(p,...t))){out.stairs.push({id:a.id,status:'rejected-outside-protected',visualOnly:true});continue}
  const s=samplePolygon(v,matrix,q,step,worldSize,budget);out.stairs.push({id:a.id,status:s.exterior||s.invalid||s.budgetExceeded?'rejected-terrain':'visual-only-candidate',visualOnly:true,worldPolygon:s.worldPolygon,samples:decorate(s.samples,baseY,matrix[13],sy,bottomY)})
 }
 if(locked){out.status='datum-locked';out.reason=critical?'strategic root kept exact':'datum shift not authorized'}
 else if(!hasFloor){out.status='floor-unknown';out.reason='floor clearance cannot be proven; no datum shift'}
 else if(minFloorClearance<clearance-EPS){out.status='floor-conflict';out.reason='existing terrain protrudes into architectural floor; do not lower'}
 else if(supportsInvalid||out.supports.some(q=>q.requiresRedesign)){out.status='support-redesign';out.reason='support footprint, exposed height or top clearance requires structural redesign, not a stretched skirt'}
 else if(!out.supports.length&&out.maxGapAfter>(opts.maxUnsupportedGap??2)){out.status='support-plan-required';out.reason='no supplied support polygons; cannot claim contact'}
 else {out.status='placement-candidate';out.reason='bounded visual datum and existing support envelope can be inspected natively'}
 return out
}
export function auditTerrainFoundations(v,sites,opts={}){
 const plans=sites.map(s=>planTerrainFoundation(v,s,opts)),byStatus={};for(const p of plans)byStatus[p.status]=(byStatus[p.status]||0)+1;
 return {count:plans.length,byStatus,plans,exterior:plans.filter(p=>p.status==='exterior'),critical:plans.filter(p=>p.critical),requiresRedesign:plans.filter(p=>['support-redesign','floor-conflict','floor-unknown','support-plan-required','invalid'].includes(p.status)),visualOnly:true}
}
